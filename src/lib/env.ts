import { z } from 'zod';

// Variables públicas de Expo. Se leen con nombre literal porque Metro las incrusta al empaquetar.
const crudo = {
  url: process.env.EXPO_PUBLIC_SUPABASE_URL,
  clavePublica: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
};

const PREFIJO_CLAVE_SECRETA = 'sb_secret_';

/** true si la clave es un JWT con rol service_role (clave secreta antigua de Supabase). */
function esJwtDeServicio(clave: string): boolean {
  const partes = clave.split('.');
  if (partes.length !== 3) return false;
  try {
    const carga = JSON.parse(atob(partes[1].replace(/-/g, '+').replace(/_/g, '/'))) as { role?: unknown };
    return carga.role === 'service_role';
  } catch {
    return false; // No es un JWT legible: no puede ser la service_role.
  }
}

const Esquema = z.object({
  url: z
    .string({ error: 'Falta EXPO_PUBLIC_SUPABASE_URL' })
    .regex(/^https:\/\/[A-Za-z0-9.-]+$/, 'EXPO_PUBLIC_SUPABASE_URL debe ser https://<ref>.supabase.co, sin "/" al final'),
  clavePublica: z
    .string({ error: 'Falta EXPO_PUBLIC_SUPABASE_ANON_KEY' })
    .min(20, 'EXPO_PUBLIC_SUPABASE_ANON_KEY está incompleta')
    .refine((k) => !k.startsWith(PREFIJO_CLAVE_SECRETA) && !esJwtDeServicio(k), {
      error: 'Pusiste una clave SECRETA en la app. Usa la clave publishable (sb_publishable_…) o anon.',
    }),
});

function leerEntorno() {
  const resultado = Esquema.safeParse(crudo);
  if (!resultado.success) {
    const detalle = resultado.error.issues.map((i) => i.message).join('; ');
    throw new Error(`Configuración de Supabase inválida: ${detalle}. Copia .env.example como .env y reinicia "npx expo start".`);
  }
  return resultado.data;
}

/** Se valida al arrancar: si falta algo, la app falla con un mensaje claro en vez de fallar después. */
export const entorno = leerEntorno();
