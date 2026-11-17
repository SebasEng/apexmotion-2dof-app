import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { z } from 'zod';

import { clasificarError, exito, fallo, type ResultadoAuth } from '@/features/auth/errores';
import { crearRedirectUri } from '@/features/auth/redireccion';
import { supabase } from '@/lib/supabase';

// Parámetros que Supabase agrega a la URL de regreso. Se validan antes de usarlos.
const EsquemaRetorno = z.object({
  code: z.string().regex(/^[A-Za-z0-9._-]{8,256}$/).optional(),
  error: z.string().max(100).optional(),
  error_description: z.string().max(500).optional(),
});
export type ParametrosRetorno = z.infer<typeof EsquemaRetorno>;

// Intercambio IDEMPOTENTE: el mismo code puede llegar dos veces (resultado del navegador y
// deep link a /auth/callback). Ambos reciben la misma promesa y solo se canjea una vez.
const canjes = new Map<string, Promise<ResultadoAuth>>();
let canjeEnCurso: Promise<ResultadoAuth> | null = null;

export function canjearCodigo(code: string): Promise<ResultadoAuth> {
  const previo = canjes.get(code);
  if (previo) return previo;

  const promesa = (async (): Promise<ResultadoAuth> => {
    const { data: actual } = await supabase.auth.getSession();
    if (actual.session) return exito; // Ya hay sesión: solo hay que navegar.
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return error ? fallo(clasificarError(error)) : exito;
  })().catch((e: unknown) => fallo(clasificarError(e)));

  canjes.set(code, promesa);
  canjeEnCurso = promesa;
  return promesa;
}

/** Procesa los parámetros de regreso (del navegador o de la ruta /auth/callback). */
export function procesarRetorno(crudos: unknown): Promise<ResultadoAuth> {
  const p = EsquemaRetorno.safeParse(crudos);
  if (!p.success) return Promise.resolve(fallo('redireccion'));
  if (p.data.error) return Promise.resolve(fallo(p.data.error === 'access_denied' ? 'cancelado' : 'proveedor'));
  if (p.data.code) return canjearCodigo(p.data.code);
  return Promise.resolve(fallo('redireccion'));
}

const MS_ESPERA_DEEP_LINK = 2500;
const MS_SONDEO = 250;
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Red de seguridad de Android: openAuthSessionAsync a veces devuelve "dismiss" aunque el login
 * terminó y el deep link ya abrió /auth/callback. Esperamos un momento a que aparezca la sesión.
 */
async function esperarSesionTrasCierre(): Promise<ResultadoAuth> {
  for (let t = 0; t < MS_ESPERA_DEEP_LINK; t += MS_SONDEO) {
    if (canjeEnCurso) return canjeEnCurso;
    const { data } = await supabase.auth.getSession();
    if (data.session) return exito;
    await pausa(MS_SONDEO);
  }
  return fallo('cancelado');
}

export async function iniciarConGoogle(): Promise<ResultadoAuth> {
  try {
    canjeEnCurso = null;
    const redirectTo = crearRedirectUri();
    if (__DEV__) console.log('[auth] redirectTo =', redirectTo);

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
    });
    if (error || !data.url) return fallo(error ? clasificarError(error) : 'desconocido');

    const resultado = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (resultado.type === 'success') return procesarRetorno(Linking.parse(resultado.url).queryParams ?? {});
    return esperarSesionTrasCierre();
  } catch (e: unknown) {
    return fallo(clasificarError(e));
  }
}
