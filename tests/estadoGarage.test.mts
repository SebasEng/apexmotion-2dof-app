import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { interpretarTelemetria, type Telemetria } from '../src/features/garage/contrato.ts';
import {
  ESPERA_CONFIRMACION_PARO_MS,
  esfuerzo,
  esperaReconexion,
  estadoParo,
  fasePanel,
  inclinacion,
  mensajesPorSegundo,
  nivelTemperatura,
  RECONEXION_MAX_MS,
} from '../src/features/garage/estadoGarage.ts';

const base = (extra: Record<string, unknown> = {}): Telemetria =>
  interpretarTelemetria(JSON.stringify({ sw: 1, stop: 0, s1: 180, s2: 180, t1: 30, t2: 30, ...extra })) as Telemetria;

describe('fase del panel', () => {
  it('sin enlace manda sobre todo', () => assert.equal(fasePanel(base(), 0, 'reconectando'), 'sin_enlace'));
  it('datos viejos (más de 2 s) no se presentan como actuales', () => assert.equal(fasePanel(base(), 2500, 'conectado'), 'sin_datos'));
  it('sin telemetría todavía', () => assert.equal(fasePanel(null, 0, 'conectado'), 'sin_datos'));
  it('paro', () => assert.equal(fasePanel(base({ stop: 1 }), 100, 'conectado'), 'paro'));
  it('falla por temperatura crítica', () => assert.equal(fasePanel(base({ t2: 71 }), 100, 'conectado'), 'falla'));
  it('falla por encoder caído (s1 null)', () => assert.equal(fasePanel(base({ s1: null }), 100, 'conectado'), 'falla'));
  it('activo y standby', () => {
    assert.equal(fasePanel(base(), 100, 'conectado'), 'activo');
    assert.equal(fasePanel(base({ sw: 0 }), 100, 'conectado'), 'standby');
  });
  // 2026-11-28: seta y llave por separado
  it('llave apagada bloquea el garage, por encima de seta y paro', () => {
    assert.equal(fasePanel(base({ llave: 0 }), 100, 'conectado'), 'llave_apagada');
    assert.equal(fasePanel(base({ llave: 0, seta: 1, stop: 1 }), 100, 'conectado'), 'llave_apagada');
  });
  it('seta presionada manda sobre el paro normal', () => {
    assert.equal(fasePanel(base({ llave: 1, seta: 1, stop: 1 }), 100, 'conectado'), 'seta');
    assert.equal(fasePanel(base({ llave: 1, seta: 0, stop: 1 }), 100, 'conectado'), 'paro');
  });
  it('firmware sin seta ni llave: igual que antes, no bloquea', () => {
    const t = base();
    assert.equal(t.seta, null);
    assert.equal(t.llave, null);
    assert.equal(fasePanel(t, 100, 'conectado'), 'activo');
  });
  it('sin datos o sin enlace siguen mandando sobre la llave', () => {
    assert.equal(fasePanel(base({ llave: 0 }), 2500, 'conectado'), 'sin_datos');
    assert.equal(fasePanel(base({ llave: 0 }), 100, 'reconectando'), 'sin_enlace');
  });
});

describe('temperatura (RF-11)', () => {
  it('cambia en 46 °C y 71 °C', () => {
    assert.equal(nivelTemperatura(44.9), 'normal');
    assert.equal(nivelTemperatura(46), 'alerta');
    assert.equal(nivelTemperatura(71), 'critico');
    assert.equal(nivelTemperatura(null), 'sin_dato');
  });
});

describe('paro remoto: confirmación', () => {
  it('libre → enviando → confirmado', () => {
    assert.equal(estadoParo(null, false, 0), 'libre');
    assert.equal(estadoParo(1000, false, 1500), 'enviando');
    assert.equal(estadoParo(1000, true, 1500), 'confirmado');
  });
  it('si la telemetría no lo confirma a tiempo, se avisa', () => {
    assert.equal(estadoParo(0, false, ESPERA_CONFIRMACION_PARO_MS + 1), 'sin_confirmar');
  });
  it('un paro físico se ve confirmado aunque la app no lo haya mandado', () => assert.equal(estadoParo(null, true, 0), 'confirmado'));
});

describe('reconexión (RF-21)', () => {
  it('crece exponencialmente con techo', () => {
    assert.equal(esperaReconexion(0), 1000);
    assert.equal(esperaReconexion(1), 2000);
    assert.equal(esperaReconexion(3), 8000);
    assert.equal(esperaReconexion(20), RECONEXION_MAX_MS);
  });
  it('la variación nunca pasa de 20%', () => assert.ok(esperaReconexion(0, 0.9999) <= 1200));
  it('intentos negativos o raros cuentan como 0', () => assert.equal(esperaReconexion(-3), 1000));
});

describe('utilidades', () => {
  it('inclinación respecto a 180°', () => {
    assert.equal(inclinacion(195.04), 15);
    assert.equal(inclinacion(null), null);
  });
  it('esfuerzo con signo', () => {
    assert.equal(esfuerzo(255, 0), 100);
    assert.equal(esfuerzo(0, 128), -50);
  });
  it('mensajes por segundo en la ventana', () => {
    const ahora = 10_000;
    const marcas = Array.from({ length: 20 }, (_, i) => ahora - i * 100);
    assert.equal(mensajesPorSegundo(marcas, ahora), 10);
  });
});

import { LIMITE_ALABEO, LIMITE_CABECEO, poseChasis } from '../src/features/garage/estadoGarage.ts';
import { sesionActual } from '../src/features/garage/sesionActual.ts';

describe('pose del chasis 3D', () => {
  it('sin telemetría el chasis queda nivelado', () => assert.deepEqual(poseChasis(null), { cabeceo: 0, alabeo: 0 }));
  it('M1 → cabeceo, M2 → alabeo, redondeado a 0.5°', () => {
    assert.deepEqual(poseChasis(base({ s1: 186.2, s2: 175.9 })), { cabeceo: 6, alabeo: -4 });
  });
  it('se acota al rango mecánico de la E3', () => {
    assert.deepEqual(poseChasis(base({ s1: 260, s2: 90 })), { cabeceo: LIMITE_CABECEO, alabeo: -LIMITE_ALABEO });
  });
  it('encoder caído → ese eje nivelado', () => assert.equal(poseChasis(base({ s1: null })).cabeceo, 0));
});

describe('sesión actual del garage', () => {
  const ahora = Date.parse('2026-11-22T18:00:00Z');
  const r = (id: string, inicia: string, termina: string, estado = 'activa') => ({ id, cabina_id: 'CAB-02', inicia, termina, estado });
  const enCurso = r('a', '2026-11-22T17:45:00Z', '2026-11-22T18:15:00Z');
  it('con check-in → abierta', () => assert.equal(sesionActual([enCurso], new Set(['a']), ahora).tipo, 'abierta'));
  it('en horario sin check-in → falta QR', () => assert.equal(sesionActual([enCurso], new Set(), ahora).tipo, 'falta_qr'));
  it('10 min antes ya cuenta; 11 min antes no', () => {
    assert.equal(sesionActual([r('b', '2026-11-22T18:10:00Z', '2026-11-22T18:40:00Z')], new Set(), ahora).tipo, 'falta_qr');
    assert.equal(sesionActual([r('c', '2026-11-22T18:11:00Z', '2026-11-22T18:41:00Z')], new Set(), ahora).tipo, 'ninguna');
  });
  it('cancelada o terminada → ninguna', () => {
    assert.equal(sesionActual([r('d', '2026-11-22T17:45:00Z', '2026-11-22T18:15:00Z', 'cancelada')], new Set(['d']), ahora).tipo, 'ninguna');
    assert.equal(sesionActual([r('e', '2026-11-22T17:00:00Z', '2026-11-22T18:00:00Z')], new Set(['e']), ahora).tipo, 'ninguna');
  });
});
