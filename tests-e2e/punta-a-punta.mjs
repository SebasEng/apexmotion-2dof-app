// Prueba de punta a punta SIN hardware ni internet: broker MQTT local (aedes, WebSocket) + simulador del ESP32
// + los mismos mensajes que manda la app (src/features/garage/contrato.ts).
// Uso: npm run test:e2e
import aedesFactory from 'aedes';
import { createServer } from 'aedes-server-factory';
import mqtt from 'mqtt';
import { spawn } from 'node:child_process';

import * as C from '../src/features/garage/contrato.ts';

const PUERTO = 18883;
const URL_BROKER = `ws://localhost:${PUERTO}`;
const aedes = typeof aedesFactory.createBroker === 'function' ? await aedesFactory.createBroker() : aedesFactory();
const servidor = createServer(aedes, { ws: true });
await new Promise((r) => servidor.listen(PUERTO, r));

const sim = spawn(process.execPath, ['scripts/simulador-esp32.mjs', '--url', URL_BROKER, '--timeout-latido', '1500'], { stdio: 'ignore' });
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
await pausa(1200);

const T = C.topicosDe('public/apexmotion2dof/CAB-02');
const c = mqtt.connect(URL_BROKER);
let ultima = null;
let estado = null;
const acks = [];
c.on('message', (t, p) => {
  const s = p.toString();
  if (t === T.telemetria) ultima = C.interpretarTelemetria(s);
  if (t === T.ack) acks.push(C.interpretarAck(s));
  if (t === T.estado) estado = C.interpretarEstadoEnlace(s);
});
let seq = 0;
const meta = () => ({ seq: ++seq, ts: Date.now() });
const pub = (m) => c.publish(T[m.sufijo], JSON.stringify(m.cuerpo), { qos: m.qos, retain: m.retener });
let fallas = 0;
const ok = (cond, msg) => {
  console.log(cond ? 'OK   ' : 'FALLÓ', msg);
  if (!cond) fallas += 1;
};

await new Promise((r) => c.on('connect', r));
c.subscribe([T.telemetria, T.ack, T.estado], { qos: 1 });
await pausa(800);
ok(estado === 'online', 'el ESP32 simulado publica "online" retenido');
ok(ultima?.paro === false && ultima?.habilitadoSoftware === false, 'llega telemetría y arranca en Standby');
pub(C.modoCarrera('F4', ['F4'], meta()));
await pausa(400);
ok(acks.at(-1)?.ok === true && ultima?.modo === 'F4', 'modo F4 en Standby: ack y telemetría lo confirman');
pub(C.habilitar(meta()));
await pausa(400);
ok(ultima?.activo === true, 'habilitar → activo');
pub(C.modoCarrera('F4', ['F4'], meta()));
await pausa(400);
ok(acks.at(-1)?.ok === false && acks.at(-1)?.reason === 'no_standby', 'cambiar el modo en movimiento se rechaza');
pub(C.led({ modo: 'color', color: '#00C2FF', brillo: 200, efecto: 'barrido', velocidad: 8 }, meta()));
await pausa(300);
ok(acks.at(-1)?.ok === true, 'LED con efecto y velocidad confirmado');
const t0 = performance.now();
pub(C.paro(meta()));
while (!ultima?.paro && performance.now() - t0 < 3000) await pausa(5);
ok(ultima?.paro === true, `paro confirmado por la telemetría en ${(performance.now() - t0).toFixed(0)} ms (broker local)`);
pub(C.reanudar(meta()));
await pausa(300);
ok(ultima?.paro === false && ultima?.activo === true, 'reanudar quita el paro remoto');
const id = setInterval(() => pub(C.latido(meta())), 300);
await pausa(1200);
ok(ultima?.activo === true, 'con latido sigue activo');
clearInterval(id);
await pausa(2200);
ok(ultima?.paro === true, 'sin latido el ESP32 simulado entra a estado seguro (paro)');

sim.kill('SIGTERM');
c.end(true);
servidor.close();
aedes.close?.();
console.log(fallas === 0 ? '\nE2E: TODAS LAS PRUEBAS PASARON' : `\nE2E: ${fallas} FALLARON`);
process.exit(fallas === 0 ? 0 : 1);
