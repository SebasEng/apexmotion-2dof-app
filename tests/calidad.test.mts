import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ESTADO_INICIAL, fpsValido, registrarLectura, type EstadoCalidad } from '../src/components/escena3d/calidad.ts';

const lecturas = (inicial: EstadoCalidad, valores: number[]) => valores.reduce(registrarLectura, inicial);

describe('calidad adaptativa', () => {
  it('se queda en alta si llega a 30 fps o más', () => {
    // Arrange / Act
    const e = lecturas(ESTADO_INICIAL, [12, 45, 31, 30, 58]);
    // Assert
    assert.equal(e.calidad, 'alta');
  });

  it('ignora la primera lectura (carga del modelo y shaders)', () => {
    assert.equal(lecturas(ESTADO_INICIAL, [5, 40]).calidad, 'alta');
  });

  it('baja a media tras dos lecturas seguidas bajo 30', () => {
    assert.equal(lecturas(ESTADO_INICIAL, [50, 25, 24]).calidad, 'media');
  });

  it('una lectura buena reinicia la cuenta', () => {
    assert.equal(lecturas(ESTADO_INICIAL, [50, 25, 40, 25]).calidad, 'alta');
  });

  it('baja de media a baja y ahí se queda; nunca sube', () => {
    const e = lecturas(ESTADO_INICIAL, [50, 20, 20, 50, 20, 20, 50, 20, 20, 60, 60, 60]);
    assert.equal(e.calidad, 'baja');
  });

  it('fpsValido rechaza lo que no es un número creíble', () => {
    for (const malo of [NaN, Infinity, -1, 241, '60', null, undefined, { fps: 60 }]) assert.equal(fpsValido(malo), false);
    for (const bueno of [0, 29.5, 60, 240]) assert.equal(fpsValido(bueno), true);
  });
});
