import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  habilitar,
  hexARgb,
  interpretarAck,
  interpretarEstadoEnlace,
  interpretarTelemetria,
  latido,
  led,
  modoCarrera,
  paro,
  reanudar,
  standby,
  topicosDe,
} from '../src/features/garage/contrato.ts';

// Trama real del firmware v3 (2DOF_SIMULATOR_v3_interfaz.ino, publicación de telemetría).
const TRAMA_FIRMWARE_V3 = JSON.stringify({
  active: true, sw: 1, stop: 0, vmot: 1, fan: 1, en: 1, led: 1,
  s1: 182.4, s2: 179.1, t1: 31.5, t2: null,
  pwm: { m1r: 40, m1l: 0, m2r: 0, m2l: 12 },
  rpm: 3450, tgt: { t1: 185, t2: 178 }, pid: { kp: 4, ki: 0.05, kd: 0.25 },
});

const meta = { seq: 7, ts: 1_700_000_000_000 };

describe('tópicos', () => {
  it('arma los tópicos del firmware v3 con el prefijo de la cabina física', () => {
    const t = topicosDe('proyectos/delta');
    assert.equal(t.telemetria, 'proyectos/delta/telemetry');
    assert.equal(t.comando, 'proyectos/delta/cmd');
    assert.equal(t.estado, 'proyectos/delta/status');
  });
  for (const malo of ['proyectos/#', 'proyectos/+/x', '', '/delta', 'delta/', 'a b', 'x'.repeat(81)]) {
    it(`rechaza el prefijo ${JSON.stringify(malo.slice(0, 20))}`, () => assert.throws(() => topicosDe(malo)));
  }
});

describe('telemetría', () => {
  it('interpreta la trama del firmware v3', () => {
    const t = interpretarTelemetria(TRAMA_FIRMWARE_V3);
    assert.ok(t);
    assert.equal(t.activo, true);
    assert.equal(t.paro, false);
    assert.deepEqual(t.angulo, { m1: 182.4, m2: 179.1 });
    assert.deepEqual(t.consigna, { m1: 185, m2: 178 });
    assert.deepEqual(t.temperatura, { m1: 31.5, m2: null });
    assert.deepEqual(t.pwm, { m1Avance: 40, m1Retroceso: 0, m2Avance: 0, m2Retroceso: 12 });
    assert.equal(t.rpm, 3450);
    assert.equal(t.paroFisico, null);
    assert.equal(t.seta, null);
    assert.equal(t.llave, null);
  });

  it('lee la seta y la llave por separado (2026-11-28)', () => {
    const t = interpretarTelemetria(JSON.stringify({ sw: 1, stop: 1, stop_f: 1, seta: 1, llave: 1 }));
    assert.ok(t);
    assert.equal(t.seta, true);
    assert.equal(t.llave, true);
    const u = interpretarTelemetria(JSON.stringify({ sw: 1, stop: 1, seta: 0, llave: 0 }));
    assert.ok(u);
    assert.equal(u.seta, false);
    assert.equal(u.llave, false);
    assert.equal(interpretarTelemetria(JSON.stringify({ seta: 2 })), null);   // fuera de 0/1: se descarta
  });

  it('acepta el PWM plano de la E1', () => {
    const t = interpretarTelemetria(JSON.stringify({ sw: 1, stop: 1, m1r: 5, m1l: 6, m2r: 7, m2l: 8 }));
    assert.ok(t);
    assert.equal(t.paro, true);
    assert.equal(t.activo, false);
    assert.deepEqual(t.pwm, { m1Avance: 5, m1Retroceso: 6, m2Avance: 7, m2Retroceso: 8 });
  });

  for (const [nombre, texto] of [
    ['vacío', ''],
    ['no es JSON', 'hola'],
    ['un arreglo', '[]'],
    ['PWM fuera de rango', JSON.stringify({ pwm: { m1r: 999 } })],
    ['ángulo como texto', JSON.stringify({ s1: '180' })],
    ['versión futura', JSON.stringify({ v: 99, sw: 1 })],
    ['demasiado largo', 'x'.repeat(5000)],
  ] as const) {
    it(`descarta ${nombre} sin lanzar error`, () => assert.equal(interpretarTelemetria(texto), null));
  }
});

describe('estado y ack', () => {
  it('reconoce online/offline', () => {
    assert.equal(interpretarEstadoEnlace('online'), 'online');
    assert.equal(interpretarEstadoEnlace(' OFFLINE '), 'offline');
    assert.equal(interpretarEstadoEnlace('quizá'), null);
  });
  it('lee un ack y descarta basura', () => {
    assert.deepEqual(interpretarAck('{"seq":3,"ok":false,"reason":"rango"}'), { seq: 3, ok: false, reason: 'rango' });
    assert.equal(interpretarAck('{"ok":true}'), null);
    assert.equal(interpretarAck('{'), null);
  });
});

describe('comandos', () => {
  it('el paro usa el campo que ya entiende el firmware v3', () => {
    const m = paro(meta);
    assert.equal(m.sufijo, 'comando');
    assert.equal(m.cuerpo.stop, 1);
    assert.equal(m.qos, 1);
    assert.equal(m.retener, false);
  });
  it('reanudar, habilitar y standby nunca se retienen', () => {
    for (const m of [reanudar(meta), habilitar(meta), standby(meta)]) assert.equal(m.retener, false);
    assert.equal(reanudar(meta).cuerpo.stop, 0);
    assert.equal(habilitar(meta).cuerpo.sw, 1);
    assert.equal(standby(meta).cuerpo.sw, 0);
  });
  it('LED: color en r, g, b + brightness como el firmware v3, más effect y speed nuevos', () => {
    const m = led({ modo: 'color', color: '#00FF78', brillo: 140, efecto: 'respirar', velocidad: 6 }, meta);
    assert.deepEqual(
      { mode: m.cuerpo.mode, r: m.cuerpo.r, g: m.cuerpo.g, b: m.cuerpo.b, brightness: m.cuerpo.brightness, effect: m.cuerpo.effect, speed: m.cuerpo.speed },
      { mode: 'color', r: 0, g: 255, b: 120, brightness: 140, effect: 'respirar', speed: 6 },
    );
    assert.equal(m.retener, true);
  });
  it('LED: tacómetro se manda como "rpm"', () => {
    assert.equal(led({ modo: 'tacometro', color: '#FFFFFF', brillo: 10, efecto: 'fijo', velocidad: 1 }, meta).cuerpo.mode, 'rpm');
  });
  for (const malo of [
    { brillo: 256 },
    { brillo: -1 },
    { velocidad: 0 },
    { velocidad: 11 },
    { color: 'rojo' },
    { efecto: 'disco' },
  ]) {
    it(`LED rechaza ${JSON.stringify(malo)}`, () => {
      const base = { modo: 'color', color: '#FF0000', brillo: 100, efecto: 'fijo', velocidad: 5 };
      assert.throws(() => led({ ...base, ...malo } as never, meta));
    });
  }
  it('modo de carrera: solo los disponibles', () => {
    assert.equal(modoCarrera('F4', ['F4'], meta).cuerpo.mode, 'F4');
    assert.throws(() => modoCarrera('GT3', ['F4'], meta));
    assert.throws(() => modoCarrera('f4; drop', ['F4'], meta));
  });
  it('el latido es QoS 0 y no se retiene', () => {
    const m = latido(meta);
    assert.equal(m.qos, 0);
    assert.equal(m.retener, false);
    assert.equal(m.cuerpo.seq, 7);
  });
  it('hexARgb', () => assert.deepEqual(hexARgb('#D40000'), { r: 212, g: 0, b: 0 }));
});
