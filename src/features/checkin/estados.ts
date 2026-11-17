// Estados que devuelve la RPC `checkin_cabina` (fase 2) y su presentación en el escáner.
import type { RespuestaCheckin } from '@/features/checkin/protocolo';
import { diaCorto, hora, mesCorto, rangoHoras } from '@/lib/fechas';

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

const MS_DIA = 24 * 60 * 60 * 1000;

/** "hoy", "mañana" o "el mié 18 nov" para una fecha futura. */
function cuandoEs(iso: string, ahora: Date): string {
  const fecha = new Date(iso);
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()).getTime();
  const dia = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime();
  if (dia === hoy) return 'hoy';
  if (dia === hoy + MS_DIA) return 'mañana';
  return `el ${diaCorto(fecha).toLowerCase()} ${fecha.getDate()} ${mesCorto(fecha)}`;
}

/** Presentación completa de una respuesta; agrega el detalle de la reserva cuando lo hay. */
export function presentarRespuesta(r: RespuestaCheckin, ahora = new Date()): PresentacionEstado {
  const cabina = r.estado === 'invalido' ? '' : r.cabina_id;
  const base = presentarEstado(r.estado, cabina);
  if (r.estado === 'valido') {
    return { ...base, texto: `Tu sesión: ${rangoHoras(r.reserva.inicia, r.reserva.termina)} · ${r.pista.nombre_corto}. Tu entorno ya se está cargando.` };
  }
  if (r.estado === 'sin_reserva' && r.proxima) {
    return {
      etiqueta: 'Aún no es tu horario',
      titulo: `Tu reserva en ${cabina} es ${cuandoEs(r.proxima.inicia, ahora)}`,
      texto: `Horario: ${rangoHoras(r.proxima.inicia, r.proxima.termina)}. El check-in se abre a las ${hora(r.proxima.abre_checkin)}, ${minutosAntes(r.proxima.inicia, r.proxima.abre_checkin)} min antes.`,
      tono: 'aviso',
    };
  }
  return base;
}

/** Minutos de tolerancia que define el servidor (inicio − apertura del check-in). */
function minutosAntes(iniciaIso: string, abreIso: string): number {
  return Math.round((new Date(iniciaIso).getTime() - new Date(abreIso).getTime()) / 60_000);
}
