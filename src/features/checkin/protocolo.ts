// Protocolo del check-in por QR. Módulo PURO (solo zod): se prueba con `npm test`.
import { z } from 'zod';

/** Mismo formato que valida `checkin_cabina` en SQL: apexmotion://cabina?v=1&id=CAB-NN&k=<22 base62>. */
const PATRON_QR = /^apexmotion:\/\/cabina\?v=1&id=(CAB-\d{2})&k=([A-Za-z0-9]{22})$/;
const LARGO_MAXIMO = 120;

export type QrValidado = { ok: true; payload: string; cabinaId: string } | { ok: false };

/** Validación en el cliente ANTES de la red: lo malformado no se consulta. */
export function validarPayloadQr(texto: unknown): QrValidado {
  if (typeof texto !== 'string' || texto.length > LARGO_MAXIMO) return { ok: false };
  const partes = PATRON_QR.exec(texto);
  return partes ? { ok: true, payload: texto, cabinaId: partes[1] } : { ok: false };
}

const PistaRespuesta = z.object({
  id: z.string().max(40),
  nombre: z.string().max(120),
  nombre_corto: z.string().max(60),
  codigo_pais: z.string().length(2),
});

const ReservaRespuesta = z.object({
  id: z.uuid(),
  inicia: z.iso.datetime({ offset: true }),
  termina: z.iso.datetime({ offset: true }),
});

const CabinaId = z.string().regex(/^CAB-\d{2}$/);

// Reserva futura propia en esa cabina (solo llega con sin_reserva).
const ProximaRespuesta = z.object({
  inicia: z.iso.datetime({ offset: true }),
  termina: z.iso.datetime({ offset: true }),
  abre_checkin: z.iso.datetime({ offset: true }),
});

/** Respuesta de la RPC validada DESPUÉS de la red. Cualquier forma inesperada se trata como inválida. */
export const EsquemaRespuestaCheckin = z.discriminatedUnion('estado', [
  // Proyecto final: las reservas ya no tienen pista (migración 12); se acepta null por compatibilidad.
  z.object({ estado: z.literal('valido'), cabina_id: CabinaId, reserva: ReservaRespuesta, pista: PistaRespuesta.nullish() }),
  z.object({ estado: z.literal('expirado'), cabina_id: CabinaId }),
  z.object({ estado: z.literal('ajena'), cabina_id: CabinaId }),
  z.object({ estado: z.literal('sin_reserva'), cabina_id: CabinaId, proxima: ProximaRespuesta.nullish() }),
  z.object({ estado: z.literal('mantenimiento'), cabina_id: CabinaId }),
  z.object({ estado: z.literal('invalido') }),
]);
export type RespuestaCheckin = z.infer<typeof EsquemaRespuestaCheckin>;

export function interpretarRespuesta(datos: unknown): RespuestaCheckin {
  const r = EsquemaRespuestaCheckin.safeParse(datos);
  return r.success ? r.data : { estado: 'invalido' };
}
