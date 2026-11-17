import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { traducirErrorReserva } from '../src/features/reservas/erroresReserva.ts';

describe('traducirErrorReserva', () => {
  it('traduce el traslape (23P01) al español', () => {
    const mensaje = traducirErrorReserva({ code: '23P01', message: 'conflicting key value violates exclusion constraint' });
    assert.match(mensaje, /ya está ocupada/);
  });

  it('traduce los límites por usuario', () => {
    assert.match(traducirErrorReserva({ code: 'AX001' }), /3 reservas activas/);
    assert.match(traducirErrorReserva({ code: 'AX002' }), /otra reserva en ese horario/);
  });

  it('traduce el rechazo de RLS', () => {
    assert.match(traducirErrorReserva({ code: '42501' }), /ya pasó o la cabina está en mantenimiento/);
  });

  it('detecta falta de red', () => {
    assert.match(traducirErrorReserva({ message: 'TypeError: Network request failed' }), /Sin conexión/);
  });

  it('nunca muestra el mensaje técnico de la base de datos', () => {
    const mensaje = traducirErrorReserva({ code: 'XX000', message: 'internal error at line 42' });
    assert.doesNotMatch(mensaje, /line 42/);
    assert.equal(traducirErrorReserva(null), traducirErrorReserva(undefined));
  });
});
