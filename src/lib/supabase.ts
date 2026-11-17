// Debe ir antes que supabase-js: le da WebCrypto para que PKCE use S256 y aleatorio seguro.
import '@/lib/cryptoWeb';

import { createClient } from '@supabase/supabase-js';

import { almacenamientoSeguro } from '@/lib/almacenamientoSeguro';
import { entorno } from '@/lib/env';

/**
 * Cliente único de Supabase.
 * - flowType 'pkce': Supabase devuelve un `code` de un solo uso, nunca tokens en la URL.
 * - detectSessionInUrl false: en React Native no hay URL de página que revisar.
 * - storage cifrado: la sesión y el code_verifier sobreviven al viaje al navegador y a reinicios.
 */
export const supabase = createClient(entorno.url, entorno.clavePublica, {
  auth: {
    flowType: 'pkce',
    detectSessionInUrl: false,
    persistSession: true,
    autoRefreshToken: true,
    storage: almacenamientoSeguro,
  },
});
