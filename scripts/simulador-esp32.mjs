// Simulador del ESP32 del 2DOF: se comporta como el firmware v3 + los cambios propuestos en docs/cambios-firmware.md
// (modo de carrera, efecto/velocidad de LEDs, latido con estado seguro y ack). Sirve para probar la app sin hardware.
//
// Uso:
//   node scripts/simulador-esp32.mjs                         → cabina simulada CAB-02 en el broker de la Ibero (tópico público)
//   node scripts/simulador-esp32.mjs --prefijo public/apexmotion2dof/CAB-03
//   node scripts/simulador-esp32.mjs --url ws://localhost:8888 (broker local)
//   MQTT_USUARIO=... MQTT_CONTRASENA=... node scripts/simulador-esp32.mjs --prefijo proyectos/delta   (solo si se lo piden)
// Opciones: --sin-latido (no aplica el estado seguro), --timeout-latido 3000, --paro-fisico (simula la seta presionada)
import mqtt from 'mqtt';
import { parseArgs } from 'node:util';

const { values: op } = parseArgs({
  options: {
    url: { type: 'string', default: 'wss://mqtt.mecatronica-ibero.mx/' },
    prefijo: { type: 'string', default: 'public/apexmotion2dof/CAB-02' },
    'timeout-latido': { type: 'string', default: '3000' },
    'sin-latido': { type: 'boolean', default: false },
    'paro-fisico': { type: 'boolean', default: false },
    hz: { type: 'string', default: '10' },
  },
});

if (!/^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+){0,5}$/.test(op.prefijo)) throw new Error('prefijo inválido');
const T = Object.fromEntries(['telemetry', 'status', 'cmd', 'led', 'mode', 'hb', 'ack'].map((s) => [s, `${op.prefijo}/${s}`]));
const TIMEOUT_LATIDO = Number(op['timeout-latido']);
const PERIODO = Math.round(1000 / Number(op.hz));

// Tabla de modos como la tendría el firmware (valores de ejemplo: los reales los afina Sebas).
const MODOS = { F4: { kp: 4.5, ki: 0.08, kd: 0.3, deadband: 0.2 } };

const s = {
  sw: false, // habilitado por software
  stopS: false, // paro remoto
  stopF: op['paro-fisico'], // seta física
  modo: null,
  pid: { kp: 4.0, ki: 0.05, kd: 0.25, deadband: 0.4 },
  led: { mode: 'color', r: 212, g: 0, b: 0, brightness: 140, effect: 'fijo', speed: 5 },
  s1: 180, s2: 180, t1: 26, t2: 27, rpm: 850, seq: 0,
  ultimoLatido: null,
};

const cliente = mqtt.connect(op.url, {
  clientId: `apx-sim-${Math.random().toString(16).slice(2, 8)}`,
  username: process.env.MQTT_USUARIO || undefined,
  password: process.env.MQTT_CONTRASENA || undefined,
  will: { topic: T.status, payload: 'offline', qos: 1, retain: true },
  keepalive: 15,
  reconnectPeriod: 2000,
});

const log = (...a) => console.log(new Date().toISOString().slice(11, 23), ...a);
const ack = (seq, ok, reason) => seq !== undefined && cliente.publish(T.ack, JSON.stringify(reason ? { seq, ok, reason } : { seq, ok }), { qos: 1 });

cliente.on('connect', () => {
  log(`conectado a ${op.url} con prefijo ${op.prefijo}`);
  cliente.publish(T.status, 'online', { qos: 1, retain: true });
  cliente.subscribe([T.cmd, T.led, T.mode, T.hb], { qos: 1 });
});
cliente.on('error', (e) => log('error MQTT:', e.message));

cliente.on('message', (topico, carga) => {
  let d;
  try {
    d = JSON.parse(carga.toString());
  } catch {
    return log('descartado: no es JSON', topico);
  }
  if (topico === T.hb) {
    s.ultimoLatido = Date.now();
    return;
  }
  if (topico === T.cmd) {
    if ('stop' in d) s.stopS = d.stop === 1;
    if ('sw' in d) s.sw = d.sw === 1;
    log('CMD', JSON.stringify(d));
    return ack(d.seq, true);
  }
  if (topico === T.led) {
    const { mode, r, g, b, brightness, effect, speed } = d;
    const okRango = [r, g, b, brightness].every((x) => x === undefined || (Number.isInteger(x) && x >= 0 && x <= 255)) && (speed === undefined || (speed >= 1 && speed <= 10));
    if (!okRango) return ack(d.seq, false, 'rango');
    Object.assign(s.led, Object.fromEntries(Object.entries({ mode, r, g, b, brightness, effect, speed }).filter(([, v]) => v !== undefined)));
    log('LED', JSON.stringify(s.led));
    return ack(d.seq, true);
  }
  if (topico === T.mode) {
    const tabla = MODOS[d.mode];
    if (!tabla) return ack(d.seq, false, 'modo_desconocido');
    if (s.sw && !s.stopS) return ack(d.seq, false, 'no_standby'); // las ganancias solo cambian en Standby
    s.modo = d.mode;
    s.pid = { ...tabla };
    log('MODO', d.mode, JSON.stringify(s.pid));
    return ack(d.seq, true);
  }
});

let t = 0;
setInterval(() => {
  t += PERIODO / 1000;
  // Estado seguro por falta de latido (propuesta de firmware): solo actúa si el simulador estaba activo.
  if (!op['sin-latido'] && s.sw && !s.stopS && s.ultimoLatido !== null && Date.now() - s.ultimoLatido > TIMEOUT_LATIDO) {
    s.stopS = true;
    log(`ESTADO SEGURO: sin latido por más de ${TIMEOUT_LATIDO} ms → paro`);
  }
  const paro = s.stopS || s.stopF;
  const activo = s.sw && !paro;
  // "Física del vehículo" de mentira: frenadas y curvas como senoidales.
  const tgt1 = activo ? 180 + 12 * Math.sin(t * 0.8) : 180;
  const tgt2 = activo ? 180 + 15 * Math.sin(t * 0.5 + 1) : 180;
  s.s1 += (tgt1 - s.s1) * 0.25;
  s.s2 += (tgt2 - s.s2) * 0.25;
  const pwm = (e) => Math.min(255, Math.round(Math.abs(e) * 18));
  const e1 = tgt1 - s.s1;
  const e2 = tgt2 - s.s2;
  s.rpm = activo ? 800 + (7700 * (1 + Math.sin(t * 1.3))) / 2 : 850;
  s.t1 += activo ? 0.02 : (24 - s.t1) * 0.002;
  s.t2 += activo ? 0.025 : (24 - s.t2) * 0.002;
  s.seq += 1;
  const r1 = (x) => Math.round(x * 10) / 10;
  const trama = {
    v: 1, seq: s.seq,
    active: activo, sw: s.sw ? 1 : 0, stop: paro ? 1 : 0, stop_f: s.stopF ? 1 : 0, stop_s: s.stopS ? 1 : 0,
    vmot: 1, fan: activo ? 1 : 0, en: activo ? 1 : 0, led: activo ? 1 : 0,
    s1: r1(s.s1), s2: r1(s.s2), t1: r1(s.t1), t2: r1(s.t2),
    pwm: { m1r: e1 > 0 && activo ? pwm(e1) : 0, m1l: e1 < 0 && activo ? pwm(e1) : 0, m2r: e2 > 0 && activo ? pwm(e2) : 0, m2l: e2 < 0 && activo ? pwm(e2) : 0 },
    rpm: Math.round(s.rpm), tgt: { t1: r1(tgt1), t2: r1(tgt2) },
    pid: { kp: s.pid.kp, ki: s.pid.ki, kd: s.pid.kd }, mode: s.modo ?? undefined,
  };
  if (cliente.connected) cliente.publish(T.telemetry, JSON.stringify(trama), { qos: 0 });
}, PERIODO);

const salir = () => {
  log('cerrando: offline');
  cliente.publish(T.status, 'offline', { qos: 1, retain: true }, () => cliente.end(false, () => process.exit(0)));
};
process.on('SIGINT', salir);
process.on('SIGTERM', salir);
