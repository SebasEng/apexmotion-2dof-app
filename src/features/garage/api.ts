import { FunctionsHttpError } from '@supabase/supabase-js';

import { interpretarCredencial, motivoPorEstadoHttp, type Credencial, type MotivoSinGarage } from '@/features/garage/credencial';
import { supabase } from '@/lib/supabase';

export type ResultadoCredencial = { ok: true; credencial: Credencial } | { ok: false; motivo: MotivoSinGarage };

/** Pide a la Edge Function la credencial MQTT de una cabina. Solo funciona con check-in vigente. */
export async function pedirCredencial(cabinaId: string): Promise<ResultadoCredencial> {
  const { data, error } = await supabase.functions.invoke('credencial-mqtt', { body: { cabina: cabinaId } });
  if (error) {
    const estado = error instanceof FunctionsHttpError ? ((error.context as Response | undefined)?.status ?? null) : null;
    return { ok: false, motivo: motivoPorEstadoHttp(estado) };
  }
  const credencial = interpretarCredencial(data);
  return credencial ? { ok: true, credencial } : { ok: false, motivo: 'error' };
}

export type ModoCarrera = { id: string; nombre: string; descripcion: string | null; disponible: boolean };

export async function leerModos(): Promise<ModoCarrera[]> {
  const { data, error } = await supabase.from('modos_carrera').select('id, nombre, descripcion, disponible').order('orden');
  if (error) throw new Error(`modos: ${error.code}`);
  return data as ModoCarrera[];
}

export type TipoComando = 'paro' | 'reanudar' | 'habilitar' | 'standby' | 'led' | 'modo';

/**
 * Bitácora de comandos (RF-22). Se llama DESPUÉS de publicar por MQTT y sin esperar:
 * si falla, el comando ya salió y solo se pierde el registro.
 */
export function registrarComando(cabinaId: string, tipo: TipoComando, detalle?: Record<string, unknown>): void {
  void supabase
    .from('bitacora_comandos')
    .insert({ cabina_id: cabinaId, tipo, detalle: detalle ?? null })
    .then(({ error }) => {
      if (error) console.warn('[bitacora] no se registró el comando', tipo, error.code);
    });
}
