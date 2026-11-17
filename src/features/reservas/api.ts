import { z } from 'zod';

import type { Ocupado } from '@/features/reservas/disponibilidad';
import { traducirErrorReserva } from '@/features/reservas/erroresReserva';
import { supabase } from '@/lib/supabase';

// Todo lo que llega de la red se valida con zod antes de usarse.

const FechaIso = z.iso.datetime({ offset: true });

const EsquemaCabina = z.object({ id: z.string().regex(/^CAB-\d{2}$/), estado: z.enum(['disponible', 'mantenimiento']) });
export type Cabina = z.infer<typeof EsquemaCabina>;

const OcupadoEsquema = z.object({ cabina_id: z.string(), inicia: FechaIso, termina: FechaIso });

const EsquemaReserva = z.object({
  id: z.uuid(),
  cabina_id: z.string(),
  pista_id: z.string().nullable(),
  inicia: FechaIso,
  termina: FechaIso,
  estado: z.enum(['activa', 'cancelada']),
});
export type Reserva = z.infer<typeof EsquemaReserva>;

export type Resultado<T> = { ok: true; datos: T } | { ok: false; mensaje: string };

const COLUMNAS_RESERVA = 'id, cabina_id, pista_id, inicia, termina, estado';
const MAX_RESERVAS_LISTA = 30;

function validar<T>(esquema: z.ZodType<T>, datos: unknown, contexto: string): Resultado<T> {
  const r = esquema.safeParse(datos);
  if (r.success) return { ok: true, datos: r.data };
  console.warn(`[reservas] respuesta inesperada en ${contexto}`, r.error.issues[0]?.path);
  return { ok: false, mensaje: 'El servidor respondió algo inesperado. Inténtalo de nuevo.' };
}

export async function obtenerCabinas(): Promise<Resultado<Cabina[]>> {
  // Columnas explícitas: `select *` fallaría porque qr_key no es legible para el cliente.
  const { data, error } = await supabase.from('cabinas').select('id, estado').order('id');
  if (error) return { ok: false, mensaje: traducirErrorReserva(error) };
  return validar(z.array(EsquemaCabina), data, 'cabinas');
}

export async function obtenerOcupados(desde: Date, hasta: Date): Promise<Resultado<Ocupado[]>> {
  const { data, error } = await supabase.rpc('horarios_ocupados', { p_desde: desde.toISOString(), p_hasta: hasta.toISOString() });
  if (error) return { ok: false, mensaje: traducirErrorReserva(error) };
  return validar(z.array(OcupadoEsquema), data, 'horarios_ocupados');
}

export async function obtenerMisReservas(): Promise<Resultado<Reserva[]>> {
  // RLS ya filtra: solo regresan las reservas del usuario de la sesión.
  const { data, error } = await supabase
    .from('reservas')
    .select(COLUMNAS_RESERVA)
    .eq('tipo', 'usuario')
    .order('inicia', { ascending: false })
    .limit(MAX_RESERVAS_LISTA);
  if (error) return { ok: false, mensaje: traducirErrorReserva(error) };
  return validar(z.array(EsquemaReserva), data, 'mis reservas');
}

type NuevaReserva = { cabinaId: string; pistaId: string; inicia: Date; termina: Date };

export async function crearReserva(n: NuevaReserva): Promise<Resultado<Reserva>> {
  const { data, error } = await supabase
    .from('reservas')
    .insert({ cabina_id: n.cabinaId, pista_id: n.pistaId, inicia: n.inicia.toISOString(), termina: n.termina.toISOString() })
    .select(COLUMNAS_RESERVA)
    .single();
  if (error) return { ok: false, mensaje: traducirErrorReserva(error) };
  return validar(EsquemaReserva, data, 'crear reserva');
}

export async function cancelarReserva(id: string): Promise<Resultado<null>> {
  const { error, count } = await supabase.from('reservas').update({ estado: 'cancelada' }, { count: 'exact' }).eq('id', id);
  if (error) return { ok: false, mensaje: traducirErrorReserva(error) };
  if (count === 0) return { ok: false, mensaje: 'Esa reserva ya no se puede cancelar.' };
  return { ok: true, datos: null };
}
