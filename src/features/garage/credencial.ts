// Respuesta de la Edge Function credencial-mqtt. Módulo PURO: se prueba con `npm test`.
import { z } from 'zod';

const EsquemaCredencial = z.object({
  url: z.string().regex(/^wss:\/\/[A-Za-z0-9.-]+(:\d{2,5})?\/[A-Za-z0-9._/-]*$/, 'solo se acepta wss://'),
  prefijo: z.string().regex(/^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+){0,5}$/).max(80),
  expira: z.iso.datetime({ offset: true }),
  nombre: z.string().max(60),
  fisica: z.boolean(),
  usuario: z.string().min(1).max(100).nullable(),
  contrasena: z.string().min(1).max(200).nullable(),
});
export type Credencial = z.infer<typeof EsquemaCredencial>;

/** Valida lo que llega de la red. Se rechaza cualquier URL que no sea WebSocket seguro (RNF-03). */
export function interpretarCredencial(datos: unknown): Credencial | null {
  const r = EsquemaCredencial.safeParse(datos);
  if (!r.success) return null;
  // Usuario y contraseña van juntos o no van.
  if ((r.data.usuario === null) !== (r.data.contrasena === null)) return null;
  return r.data;
}

export type MotivoSinGarage = 'sin_acceso' | 'no_configurada' | 'sin_sesion' | 'error';

/** Traduce el código HTTP de la función a un motivo que la pantalla sabe explicar. */
export function motivoPorEstadoHttp(estado: number | null): MotivoSinGarage {
  if (estado === 401) return 'sin_sesion';
  if (estado === 403) return 'sin_acceso';
  if (estado === 503) return 'no_configurada';
  return 'error';
}

export const TEXTOS_MOTIVO: Record<MotivoSinGarage, { titulo: string; texto: string }> = {
  sin_acceso: { titulo: 'Garage cerrado', texto: 'No hay un check-in vigente tuyo en esta cabina. Escanea su QR dentro de tu horario.' },
  no_configurada: { titulo: 'Cabina sin credencial', texto: 'Esta cabina todavía no tiene usuario de broker para la app. Avisa al administrador.' },
  sin_sesion: { titulo: 'Sesión vencida', texto: 'Vuelve a iniciar sesión.' },
  error: { titulo: 'No se pudo abrir el garage', texto: 'Revisa tu conexión e inténtalo de nuevo.' },
};
