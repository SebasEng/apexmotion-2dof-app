import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { interpretarCredencial, motivoPorEstadoHttp } from '../src/features/garage/credencial.ts';

const valida = {
  url: 'wss://mqtt.mecatronica-ibero.mx/',
  prefijo: 'proyectos/delta',
  expira: '2026-11-22T18:30:00+00:00',
  nombre: 'Simulador 2DOF',
  fisica: true,
  usuario: 'app_usuario',
  contrasena: 'x',
};

describe('credencial MQTT', () => {
  it('acepta una credencial bien formada', () => assert.deepEqual(interpretarCredencial(valida), valida));
  it('acepta cabinas simuladas sin usuario', () => assert.ok(interpretarCredencial({ ...valida, prefijo: 'public/apexmotion2dof/CAB-02', usuario: null, contrasena: null })));
  for (const [nombre, cambio] of [
    ['ws:// sin cifrar (RNF-03)', { url: 'ws://mqtt.mecatronica-ibero.mx:9001/' }],
    ['mqtt:// TCP', { url: 'mqtt://mqtt.mecatronica-ibero.mx:1883' }],
    ['prefijo con comodín', { prefijo: 'proyectos/#' }],
    ['usuario sin contraseña', { contrasena: null }],
    ['fecha inválida', { expira: 'mañana' }],
  ] as const) {
    it(`rechaza ${nombre}`, () => assert.equal(interpretarCredencial({ ...valida, ...cambio }), null));
  }
  it('traduce los códigos HTTP de la función', () => {
    assert.equal(motivoPorEstadoHttp(403), 'sin_acceso');
    assert.equal(motivoPorEstadoHttp(503), 'no_configurada');
    assert.equal(motivoPorEstadoHttp(401), 'sin_sesion');
    assert.equal(motivoPorEstadoHttp(null), 'error');
  });
});
