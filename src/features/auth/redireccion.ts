import { isRunningInExpoGo } from 'expo';
import { makeRedirectUri } from 'expo-auth-session';
import Constants from 'expo-constants';

export const RUTA_CALLBACK = 'auth/callback';

/**
 * URL a la que Supabase devuelve al usuario después de Google.
 * - Expo Go:     exp://<IP>:8081/--/auth/callback   (o exp://…exp.direct/--/auth/callback con --tunnel)
 * - Build propia: apexpaddock://auth/callback
 *
 * Corrección para Expo Go en el A51: Constants.executionEnvironment reporta "bare" en lugar de
 * "storeClient", y entonces makeRedirectUri arma apexpaddock://, que Expo Go no puede recibir.
 * Si detectamos Expo Go (módulo nativo ExpoGo) y la URL no es exp://, la armamos con el hostUri
 * del servidor de desarrollo, que es exactamente lo que haría makeRedirectUri en storeClient.
 */
export function crearRedirectUri(): string {
  const base = makeRedirectUri({ path: RUTA_CALLBACK });
  if (!isRunningInExpoGo() || /^exps?:\/\//.test(base)) return base;

  const host = Constants.expoConfig?.hostUri;
  if (host) return `exp://${host}/--/${RUTA_CALLBACK}`;
  if (__DEV__) console.warn('[auth] Expo Go sin hostUri: el redirect', base, 'no llegará a la app');
  return base;
}
