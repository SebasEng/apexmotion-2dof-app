import { isAuthApiError, isAuthPKCECodeVerifierMissingError, isAuthRetryableFetchError } from '@supabase/supabase-js';

export type ErrorAuth = 'cancelado' | 'sin_red' | 'redireccion' | 'codigo_vencido' | 'proveedor' | 'desconocido';

export type ResultadoAuth = { ok: true } | { ok: false; error: ErrorAuth };

export const exito: ResultadoAuth = { ok: true };
export const fallo = (error: ErrorAuth): ResultadoAuth => ({ ok: false, error });

const MENSAJES: Record<ErrorAuth, string> = {
  cancelado: 'Inicio cancelado.',
  sin_red: 'Sin conexión. Revisa tu internet e inténtalo de nuevo.',
  redireccion: 'Google respondió, pero la app no recibió el código de acceso. Revisa que la URL de redirección esté permitida en Supabase.',
  codigo_vencido: 'El código de acceso venció o ya se usó. Vuelve a intentarlo.',
  proveedor: 'Google rechazó el inicio de sesión. Vuelve a intentarlo.',
  desconocido: 'No se pudo iniciar sesión. Vuelve a intentarlo.',
};

// Si Supabase no acepta el redirectTo, manda al Site URL y la app nunca recibe el code:
// para la app eso se ve igual que cerrar el navegador. En desarrollo se da la pista.
const PISTA_DESARROLLO = ' Si no lo cancelaste, revisa que exp://** esté en Supabase → Authentication → URL Configuration → Redirect URLs.';

export const mensajeError = (error: ErrorAuth) => (__DEV__ && error === 'cancelado' ? MENSAJES.cancelado + PISTA_DESARROLLO : MENSAJES[error]);

const CODIGOS_VENCIDO = new Set(['flow_state_expired', 'flow_state_not_found', 'bad_code_verifier', 'bad_oauth_state', 'bad_oauth_callback']);

/** Traduce un error de Supabase Auth a uno de nuestros casos. Nunca registra tokens ni el code. */
export function clasificarError(error: unknown): ErrorAuth {
  if (isAuthRetryableFetchError(error)) return 'sin_red';
  if (isAuthPKCECodeVerifierMissingError(error)) return 'codigo_vencido';
  if (isAuthApiError(error) && error.code && CODIGOS_VENCIDO.has(error.code)) return 'codigo_vencido';
  if (error instanceof TypeError && /network/i.test(error.message)) return 'sin_red';
  console.warn('[auth] error no clasificado:', error instanceof Error ? error.name : typeof error);
  return 'desconocido';
}
