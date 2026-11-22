// Mide la latencia del PARO REMOTO: desde que se publica `stop: 1` hasta que la telemetría (o el ack) lo confirma.
// Es la medición del RNF-01 que hay que hacer en el laboratorio ANTES de fijar el objetivo y el tiempo límite del latido.
//
// SEGURIDAD: corre solo con el simulador en STANDBY (sw = 0) y sin nadie en la butaca. El script se niega a correr
// si la telemetría dice que está habilitado. Mantén la mano en la seta física.
//
// Uso:
//   node scripts/medir-latencia.mjs --prefijo public/apexmotion2dof/CAB-02            (contra el simulador)
//   MQTT_USUARIO=... MQTT_CONTRASENA=... node scripts/medir-latencia.mjs --prefijo proyectos/delta --corridas 30
//   --por-ack  mide hasta el ack (si el firmware ya lo publica); sin él mide hasta la telemetría,
//              que agrega hasta 100 ms porque el firmware publica a 10 Hz.
import mqtt from 'mqtt';
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { interpretarAck, interpretarTelemetria, paro, reanudar, topicosDe } from '../src/features/garage/contrato.ts';

const { values: op } = parseArgs({
  options: {
    url: { type: 'string', default: 'wss://mqtt.mecatronica-ibero.mx/' },
    prefijo: { type: 'string', default: 'public/apexmotion2dof/CAB-02' },
    corridas: { type: 'string', default: '30' },
    'por-ack': { type: 'boolean', default: false },
    salida: { type: 'string', default: 'latencia-paro.csv' },
    'tiempo-max': { type: 'string', default: '5000' },
  },
});

const T = topicosDe(op.prefijo);
const N = Number(op.corridas);
const MAX = Number(op['tiempo-max']);
const cliente = mqtt.connect(op.url, {
  clientId: `apx-lat-${Math.random().toString(16).slice(2, 8)}`,
  username: process.env.MQTT_USUARIO || undefined,
  password: process.env.MQTT_CONTRASENA || undefined,
});

let ultima = null;
const esperas = [];
cliente.on('message', (topico, carga) => {
  const texto = carga.toString();
  const ahora = performance.now();
  if (topico === T.telemetria) {
    const t = interpretarTelemetria(texto);
    if (t) ultima = t;
    for (const e of [...esperas]) if (!e.porAck && t && e.cumple(t)) e.resolver(ahora);
  } else if (topico === T.ack) {
    const a = interpretarAck(texto);
    for (const e of [...esperas]) if (e.porAck && a && a.seq === e.seq) e.resolver(ahora);
  }
});

function esperar({ cumple, porAck = false, seq }) {
  return new Promise((ok, falla) => {
    const e = { cumple, porAck, seq, resolver: (t) => { clearTimeout(id); esperas.splice(esperas.indexOf(e), 1); ok(t); } };
    const id = setTimeout(() => { esperas.splice(esperas.indexOf(e), 1); falla(new Error('sin confirmación a tiempo')); }, MAX);
    esperas.push(e);
  });
}

const publicar = (m) => cliente.publish(T[m.sufijo], JSON.stringify(m.cuerpo), { qos: m.qos, retain: m.retener });
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const percentil = (xs, p) => xs[Math.min(xs.length - 1, Math.ceil((p / 100) * xs.length) - 1)];

cliente.on('connect', async () => {
  cliente.subscribe([T.telemetria, T.ack], { qos: 1 });
  await pausa(1500);
  if (!ultima) return fin('No llega telemetría en ese prefijo. ¿Está encendido el simulador?');
  if (ultima.habilitadoSoftware) return fin('El simulador está HABILITADO. Ponlo en Standby (sw = 0) antes de medir.');

  const datos = [];
  let seq = 1000;
  for (let i = 1; i <= N; i++) {
    // Partir sin paro.
    if (ultima.paro) {
      publicar(reanudar({ seq: ++seq, ts: Date.now() }));
      await esperar({ cumple: (t) => !t.paro }).catch(() => null);
    }
    await pausa(300 + Math.random() * 400);
    const s = ++seq;
    const t0 = performance.now();
    publicar(paro({ seq: s, ts: Date.now() }));
    try {
      const t1 = await esperar(op['por-ack'] ? { porAck: true, seq: s } : { cumple: (t) => t.paro });
      datos.push(t1 - t0);
      console.log(`corrida ${i}/${N}: ${(t1 - t0).toFixed(1)} ms`);
    } catch {
      console.log(`corrida ${i}/${N}: SIN CONFIRMAR en ${MAX} ms`);
      datos.push(Number.NaN);
    }
  }
  // Se deja en paro al terminar, por seguridad.
  const validos = datos.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  writeFileSync(op.salida, 'corrida,ms\n' + datos.map((x, i) => `${i + 1},${Number.isFinite(x) ? x.toFixed(1) : ''}`).join('\n') + '\n');
  if (validos.length === 0) return fin('Ninguna corrida se confirmó.');
  const resumen = {
    corridas: N,
    confirmadas: validos.length,
    min: validos[0],
    mediana: percentil(validos, 50),
    p95: percentil(validos, 95),
    max: validos[validos.length - 1],
    metodo: op['por-ack'] ? 'hasta ack' : 'hasta telemetría (incluye hasta 100 ms del periodo de 10 Hz)',
  };
  console.log('\nRESUMEN (ms):', JSON.stringify(resumen, (k, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v), 2));
  console.log(`CSV: ${op.salida}. El simulador quedó en PARO; reanúdalo a mano cuando sea seguro.`);
  fin();
});

function fin(mensaje) {
  if (mensaje) console.error(mensaje);
  cliente.end(false, () => process.exit(mensaje ? 1 : 0));
}
