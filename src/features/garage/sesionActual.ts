// ¿Qué garage puede abrir el usuario ahora? Módulo PURO: se prueba con `npm test`.
// Misma ventana que el servidor (checkin_cabina y garage_sesion): desde 10 min antes hasta el fin.

export const TOLERANCIA_ENTRADA_MS = 10 * 60 * 1000;

type ReservaMinima = { id: string; cabina_id: string; inicia: string; termina: string; estado: string };

export type SesionActual =
  | { tipo: 'abierta'; reserva: ReservaMinima } // con check-in: se puede entrar al garage
  | { tipo: 'falta_qr'; reserva: ReservaMinima } // en horario pero sin escanear
  | { tipo: 'ninguna' };

export function sesionActual(reservas: readonly ReservaMinima[], conCheckin: ReadonlySet<string>, ahora: number): SesionActual {
  const vigente = reservas
    .filter((r) => r.estado === 'activa' && new Date(r.inicia).getTime() - TOLERANCIA_ENTRADA_MS <= ahora && ahora < new Date(r.termina).getTime())
    .sort((a, b) => new Date(a.inicia).getTime() - new Date(b.inicia).getTime())[0];
  if (!vigente) return { tipo: 'ninguna' };
  return conCheckin.has(vigente.id) ? { tipo: 'abierta', reserva: vigente } : { tipo: 'falta_qr', reserva: vigente };
}
