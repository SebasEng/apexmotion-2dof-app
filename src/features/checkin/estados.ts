// Estados que devuelve la RPC `checkin_cabina` (fase 2) y su presentación en el escáner.

export const ESTADOS_CHECKIN = ['valido', 'expirado', 'ajena', 'sin_reserva', 'mantenimiento', 'invalido'] as const;
export type EstadoCheckin = (typeof ESTADOS_CHECKIN)[number];

type Tono = 'exito' | 'aviso' | 'error';

export type PresentacionEstado = { etiqueta: string; titulo: string; texto: string; tono: Tono };

export function presentarEstado(estado: EstadoCheckin, cabinaId: string): PresentacionEstado {
  switch (estado) {
    case 'valido':
      return { etiqueta: 'QR verificado', titulo: `Cabina ${cabinaId} lista`, texto: 'Tu sesión está activa. Tu entorno ya se está cargando.', tono: 'exito' };
    case 'expirado':
      return { etiqueta: 'Reserva vencida', titulo: 'Tu sesión ya terminó', texto: 'Tu reserva en esta cabina terminó hace poco. Reserva un nuevo horario para volver a entrar.', tono: 'aviso' };
    case 'ajena':
      return { etiqueta: 'Cabina ocupada', titulo: `${cabinaId} no es tuya ahora`, texto: 'Esta cabina tiene otra reserva o un bloqueo en este horario.', tono: 'aviso' };
    case 'sin_reserva':
      return { etiqueta: 'Sin reserva', titulo: 'No tienes reserva aquí', texto: 'No encontramos una reserva tuya activa en esta cabina. Reserva un horario primero.', tono: 'aviso' };
    case 'mantenimiento':
      return { etiqueta: 'Fuera de servicio', titulo: `${cabinaId} en mantenimiento`, texto: 'Esta cabina no está disponible por ahora. Pide ayuda en recepción.', tono: 'error' };
    case 'invalido':
      return { etiqueta: 'QR no válido', titulo: 'Este QR no es de ApexMotion', texto: 'El código está dañado, es falso o no pertenece a una cabina. Escanea el QR pegado en la cabina.', tono: 'error' };
  }
}
