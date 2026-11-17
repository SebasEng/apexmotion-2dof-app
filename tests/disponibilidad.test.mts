import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { aHorario, estadoDeHorario, inicioAhora, proximaReserva, rangoDeHorario, seTraslapan } from '../src/features/reservas/disponibilidad.ts';

const DIA = new Date(2026, 10, 17); // 17-nov-2026, hora local
const ANTES_DEL_DIA = new Date(2026, 10, 16, 12, 0);

function ocupado(cabina: string, hIni: number, mIni: number, minutos: number) {
  const inicia = new Date(2026, 10, 17, hIni, mIni);
  return { cabina_id: cabina, inicia: inicia.toISOString(), termina: new Date(inicia.getTime() + minutos * 60_000).toISOString() };
}

describe('rangoDeHorario', () => {
  it('crea un rango de 30 o 60 minutos sin mutar el día', () => {
    const copia = new Date(DIA);
    const r = rangoDeHorario(DIA, '18:30', 60);
    assert.equal(r.inicia.getHours(), 18);
    assert.equal(r.inicia.getMinutes(), 30);
    assert.equal(r.termina.getTime() - r.inicia.getTime(), 60 * 60_000);
    assert.equal(DIA.getTime(), copia.getTime());
  });
});

describe('seTraslapan (semiabierto, igual que SQL)', () => {
  it('reservas pegadas no se traslapan', () => {
    const a = rangoDeHorario(DIA, '18:00', 30);
    const b = rangoDeHorario(DIA, '18:30', 30);
    assert.equal(seTraslapan(a, b), false);
  });
  it('reservas que se enciman sí', () => {
    assert.equal(seTraslapan(rangoDeHorario(DIA, '18:00', 60), rangoDeHorario(DIA, '18:30', 30)), true);
  });
});

describe('estadoDeHorario', () => {
  const base = { dia: DIA, cabinaId: 'CAB-01', ahora: ANTES_DEL_DIA };

  it('libre si no hay nada en esa cabina', () => {
    const r = estadoDeHorario({ ...base, hora: '17:00', minutos: 30, ocupados: [ocupado('CAB-02', 17, 0, 30)] });
    assert.equal(r, 'libre');
  });

  it('ocupado si se encima con otra reserva de la misma cabina', () => {
    const r = estadoDeHorario({ ...base, hora: '17:00', minutos: 30, ocupados: [ocupado('CAB-01', 17, 0, 30)] });
    assert.equal(r, 'ocupado');
  });

  it('con 60 min choca con la reserva de la media hora siguiente', () => {
    const ocupados = [ocupado('CAB-01', 18, 30, 30)];
    assert.equal(estadoDeHorario({ ...base, hora: '18:00', minutos: 30, ocupados }), 'libre');
    assert.equal(estadoDeHorario({ ...base, hora: '18:00', minutos: 60, ocupados }), 'ocupado');
  });

  it('pasado si ya empezó', () => {
    const r = estadoDeHorario({ ...base, ahora: new Date(2026, 10, 17, 18, 1), hora: '18:00', minutos: 30, ocupados: [] });
    assert.equal(r, 'pasado');
  });
});

describe('proximaReserva', () => {
  const r = (id: string, estado: string, hIni: number, hFin: number) => ({
    id,
    estado,
    inicia: new Date(2026, 10, 17, hIni).toISOString(),
    termina: new Date(2026, 10, 17, hFin).toISOString(),
  });

  it('elige la activa más cercana que no ha terminado, ignorando canceladas y terminadas', () => {
    // Arrange
    const lista = [r('tarde', 'activa', 20, 21), r('cancelada', 'cancelada', 17, 18), r('terminada', 'activa', 10, 11), r('pronto', 'activa', 18, 19)];
    const ahora = new Date(2026, 10, 17, 12, 0);
    // Act
    const proxima = proximaReserva(lista, ahora);
    // Assert
    assert.equal(proxima?.id, 'pronto');
  });

  it('una reserva en curso cuenta como próxima', () => {
    assert.equal(proximaReserva([r('en-curso', 'activa', 12, 13)], new Date(2026, 10, 17, 12, 30))?.id, 'en-curso');
  });

  it('null si no hay ninguna vigente, y no reordena la lista original', () => {
    const lista = [r('b', 'activa', 9, 10), r('a', 'activa', 8, 9)];
    assert.equal(proximaReserva(lista, new Date(2026, 10, 17, 12, 0)), null);
    assert.deepEqual(lista.map((x) => x.id), ['b', 'a']);
  });
});

describe('inicioAhora', () => {
  it('redondea hacia arriba al siguiente múltiplo de 5 min', () => {
    // Arrange
    const ahora = new Date(2026, 10, 17, 18, 2, 30);
    // Act
    const inicio = inicioAhora(ahora);
    // Assert
    assert.equal(inicio, '18:05');
  });

  it('si ya es múltiplo exacto (sin segundos) no se mueve', () => {
    assert.equal(inicioAhora(new Date(2026, 10, 17, 18, 5, 0)), '18:05');
  });

  it('cruza de hora correctamente', () => {
    assert.equal(inicioAhora(new Date(2026, 10, 17, 18, 58, 10)), '19:00');
  });

  it('null si el redondeo cae en el día siguiente', () => {
    assert.equal(inicioAhora(new Date(2026, 10, 17, 23, 57)), null);
  });

  it('aHorario rellena con ceros', () => {
    assert.equal(aHorario(7, 0), '07:00');
  });
});

describe('inicioAhora con milisegundos', () => {
  it('18:05:00.400 ya pasó el 18:05: redondea a 18:10', () => {
    assert.equal(inicioAhora(new Date(2026, 10, 17, 18, 5, 0, 400)), '18:10');
  });
});
