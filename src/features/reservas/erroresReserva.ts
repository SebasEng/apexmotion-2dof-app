// Traducción de errores de la base de datos a mensajes en español. Módulo PURO: se prueba con `npm test`.

const MENSAJES: Record<string, string> = {
  '23P01': 'Esa cabina ya está ocupada en ese horario. Elige otra hora u otra cabina.',
  AX001: 'Ya tienes 3 reservas activas. Cancela una para reservar otra.',
  AX002: 'Ya tienes otra reserva en ese horario.',
  '42501': 'No se puede reservar ese horario: ya pasó o la cabina está en mantenimiento.',
  '23514': 'La duración debe ser de 30 o 60 minutos.',
  '23503': 'La cabina o la pista no existen.',
};

const RED = 'Sin conexión. Revisa tu internet e inténtalo de nuevo.';
const GENERICO = 'No se pudo guardar la reserva. Inténtalo de nuevo.';

type ErrorPostgrest = { code?: string; message?: string } | null | undefined;

export function traducirErrorReserva(error: ErrorPostgrest): string {
  if (!error) return GENERICO;
  if (error.code && MENSAJES[error.code]) return MENSAJES[error.code];
  if (/network|fetch/i.test(error.message ?? '')) return RED;
  return GENERICO;
}
