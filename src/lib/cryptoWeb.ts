import * as Crypto from 'expo-crypto';

/**
 * Hermes (el motor JS de React Native) no trae WebCrypto. Sin él, supabase-js:
 *   - genera el code_verifier de PKCE con Math.random() (no es criptográficamente seguro), y
 *   - manda code_challenge_method=plain en vez de S256 (el verificador viaja tal cual en la URL).
 * Aquí se completa SOLO lo que supabase-js usa, respaldado por expo-crypto (incluido en Expo Go):
 *   - crypto.getRandomValues  → Crypto.getRandomValues (aleatorio del sistema)
 *   - crypto.subtle.digest('SHA-256') → Crypto.digest(SHA256)
 * Es un polyfill: modificar el global es intencional y solo agrega lo que falta, nunca reemplaza.
 */

type Algoritmo = string | { name?: string };

function digestSha256(algoritmo: Algoritmo, datos: BufferSource): Promise<ArrayBuffer> {
  const nombre = typeof algoritmo === 'string' ? algoritmo : algoritmo.name;
  if (nombre?.toUpperCase() !== 'SHA-256') {
    return Promise.reject(new Error(`cryptoWeb: solo se admite SHA-256 (se pidió ${String(nombre)})`));
  }
  return Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, datos);
}

type CryptoParcial = { getRandomValues?: unknown; subtle?: { digest?: unknown } };

export function instalarCryptoWeb(): void {
  const global = globalThis as { crypto?: CryptoParcial };
  const actual: CryptoParcial = global.crypto ?? {};

  const completo = {
    ...actual,
    getRandomValues: typeof actual.getRandomValues === 'function' ? actual.getRandomValues : Crypto.getRandomValues,
    subtle: typeof actual.subtle?.digest === 'function' ? actual.subtle : { ...actual.subtle, digest: digestSha256 },
  };

  try {
    Object.defineProperty(globalThis, 'crypto', { value: completo, configurable: true, writable: true });
  } catch (e: unknown) {
    console.warn('[crypto] no se pudo instalar WebCrypto; PKCE quedaría en modo plain', e instanceof Error ? e.message : e);
    return;
  }

  if (__DEV__) {
    const listo = typeof TextEncoder !== 'undefined' && typeof btoa === 'function';
    console.log(`[crypto] WebCrypto listo para PKCE S256: ${listo ? 'sí' : 'NO (falta TextEncoder o btoa)'}`);
  }
}

instalarCryptoWeb();
