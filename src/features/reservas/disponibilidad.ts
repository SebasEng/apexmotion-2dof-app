// Cálculo de horarios libres/ocupados. Módulo PURO: se prueba con `npm test`.
// La base de datos es quien IMPIDE el traslape; esto solo deshabilita lo que ya se sabe ocupado.

export type Rango = { inicia: Date; termina: Date };
export type Ocupado = { cabina_id: string; inicia: string; termina: string };
export type EstadoSlot = 'libre' | 'ocupado' | 'pasado';

const MS_POR_MINUTO = 60_000;

/** Rango [inicia, termina) de un horario "HH:MM" en el día dado (hora local). No muta `dia`. */
export function rangoDeHorario(dia: Date, hora: string, minutos: number): Rango {
  const [h, m] = hora.split(':').map(Number);
  const inicia = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), h, m, 0, 0);
  return { inicia, termina: new Date(inicia.getTime() + minutos * MS_POR_MINUTO) };
}

/** Rangos semiabiertos, igual que '[)' en SQL: 18:00-18:30 y 18:30-19:00 NO se traslapan. */
export function seTraslapan(a: Rango, b: Rango): boolean {
  return a.inicia < b.termina && b.inicia < a.termina;
}

type Consulta = { dia: Date; hora: string; minutos: number; cabinaId: string; ocupados: readonly Ocupado[]; ahora: Date };

export function estadoDeHorario({ dia, hora, minutos, cabinaId, ocupados, ahora }: Consulta): EstadoSlot {
  const rango = rangoDeHorario(dia, hora, minutos);
  if (rango.inicia < ahora) return 'pasado';
  const choca = ocupados.some(
    (o) => o.cabina_id === cabinaId && seTraslapan(rango, { inicia: new Date(o.inicia), termina: new Date(o.termina) }),
  );
  return choca ? 'ocupado' : 'libre';
}

type ReservaBasica = { estado: string; inicia: string; termina: string };

/** La próxima reserva activa que todavía no termina (la más cercana). No muta la lista. */
export function proximaReserva<T extends ReservaBasica>(reservas: readonly T[], ahora: Date): T | null {
  const vigentes = reservas.filter((r) => r.estado === 'activa' && new Date(r.termina) > ahora);
  return [...vigentes].sort((a, b) => new Date(a.inicia).getTime() - new Date(b.inicia).getTime())[0] ?? null;
}

const dos = (n: number) => String(n).padStart(2, '0');

/**
 * Hora de inicio "Ahora": el minuto actual redondeado hacia arriba al siguiente múltiplo de `paso`.
 * Devuelve null si el redondeo cae en el día siguiente (después de 23:55 ya no hay "Ahora" para hoy).
 */
export function inicioAhora(ahora: Date, paso = 5): string | null {
  const minutos = ahora.getHours() * 60 + ahora.getMinutes() + (ahora.getSeconds() > 0 || ahora.getMilliseconds() > 0 ? 1 : 0);
  const redondeado = Math.ceil(minutos / paso) * paso;
  if (redondeado >= 24 * 60) return null;
  return `${dos(Math.floor(redondeado / 60))}:${dos(redondeado % 60)}`;
}

/** "HH:MM" para una hora y un minuto. */
export const aHorario = (hora: number, minuto: number) => `${dos(hora)}:${dos(minuto)}`;
