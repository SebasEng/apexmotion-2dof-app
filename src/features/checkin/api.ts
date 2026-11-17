import { interpretarRespuesta, type RespuestaCheckin } from '@/features/checkin/protocolo';
import { supabase } from '@/lib/supabase';

export type ResultadoCheckin = { ok: true; respuesta: RespuestaCheckin } | { ok: false; mensaje: string };

/** Llama a la RPC con un payload YA validado en el cliente, y valida la respuesta. */
export async function checkinCabina(payload: string): Promise<ResultadoCheckin> {
  const { data, error } = await supabase.rpc('checkin_cabina', { p_payload: payload });
  if (error) {
    console.warn('[checkin] la RPC falló:', error.code);
    const sinRed = /network|fetch/i.test(error.message ?? '');
    return { ok: false, mensaje: sinRed ? 'Sin conexión. Revisa tu internet e inténtalo de nuevo.' : 'No se pudo verificar el QR. Inténtalo de nuevo.' };
  }
  return { ok: true, respuesta: interpretarRespuesta(data) };
}

export type ModoDemo = 'valido' | 'expirado';

export async function prepararDemo(modo: ModoDemo): Promise<{ ok: boolean; mensaje: string }> {
  const { error } = await supabase.rpc('demo_preparar_escenarios', { p_modo: modo });
  if (error) {
    console.warn('[demo] falló:', error.code);
    return { ok: false, mensaje: error.code === 'P0001' ? 'CAB-01 o CAB-02 ya tienen una reserva real en este horario.' : 'No se pudo preparar la demo.' };
  }
  return { ok: true, mensaje: modo === 'valido' ? 'Listo: reserva tuya activa en CAB-02 y bloqueo en CAB-01.' : 'Listo: tu reserva en CAB-02 terminó hace 20 min.' };
}
