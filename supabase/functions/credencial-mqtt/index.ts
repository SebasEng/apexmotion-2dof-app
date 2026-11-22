// Edge Function: credencial-mqtt
// Entrega a la app la credencial del broker SOLO si el usuario hizo check-in en una reserva vigente
// de esa cabina (lo decide la RPC garage_sesion con el JWT del propio usuario, así aplica RLS).
// La contraseña del broker vive en los secretos de la función, nunca en el paquete de la app.
//
// Secretos (Supabase → Edge Functions → Secrets, o `supabase secrets set`):
//   MQTT_WSS_URL          wss://mqtt.mecatronica-ibero.mx/   (opcional, este es el valor por defecto)
//   MQTT_APP_USUARIO      usuario del broker para la APP (distinto al del ESP32)
//   MQTT_APP_CONTRASENA   su contraseña
// Cabinas con prefijo public/... (simuladas) no necesitan usuario: el broker las acepta anónimas.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ENCABEZADOS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const responder = (cuerpo: unknown, estado = 200) => new Response(JSON.stringify(cuerpo), { status: estado, headers: ENCABEZADOS });

function clavePublica(): string | undefined {
  const legado = Deno.env.get('SUPABASE_ANON_KEY');
  if (legado) return legado;
  try {
    const nuevas = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}') as Record<string, string>;
    return nuevas.default;
  } catch {
    return undefined;
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return responder({ error: 'metodo_no_permitido' }, 405);

  const autorizacion = req.headers.get('Authorization');
  if (!autorizacion?.startsWith('Bearer ')) return responder({ error: 'sin_sesion' }, 401);

  let cabina: unknown;
  try {
    ({ cabina } = (await req.json()) as { cabina?: unknown });
  } catch {
    return responder({ error: 'cuerpo_invalido' }, 400);
  }
  if (typeof cabina !== 'string' || !/^CAB-\d{2}$/.test(cabina)) return responder({ error: 'cabina_invalida' }, 400);

  const url = Deno.env.get('SUPABASE_URL');
  const clave = clavePublica();
  if (!url || !clave) return responder({ error: 'configuracion_incompleta' }, 500);

  // Cliente con el JWT del usuario: la RPC corre con SU identidad, no con privilegios de servicio.
  const supabase = createClient(url, clave, {
    global: { headers: { Authorization: autorizacion } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.rpc('garage_sesion', { p_cabina: cabina });
  if (error) {
    console.error('[credencial-mqtt] garage_sesion falló', error.code);
    return responder({ error: 'error_interno' }, 500);
  }
  const sesion = data as { permitido?: boolean; prefijo?: string; termina?: string; nombre?: string; fisica?: boolean } | null;
  if (!sesion?.permitido || typeof sesion.prefijo !== 'string') return responder({ error: 'sin_acceso' }, 403);

  const urlBroker = Deno.env.get('MQTT_WSS_URL') ?? 'wss://mqtt.mecatronica-ibero.mx/';
  const base = { url: urlBroker, prefijo: sesion.prefijo, expira: sesion.termina, nombre: sesion.nombre ?? cabina, fisica: !!sesion.fisica };

  if (sesion.prefijo.startsWith('public/')) return responder({ ...base, usuario: null, contrasena: null });

  const usuario = Deno.env.get('MQTT_APP_USUARIO');
  const contrasena = Deno.env.get('MQTT_APP_CONTRASENA');
  if (!usuario || !contrasena) return responder({ error: 'credencial_no_configurada' }, 503);

  return responder({ ...base, usuario, contrasena });
});
