import { useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

/**
 * ¿La cuenta actual es administradora? Lo decide la base de datos (`es_admin()`), no la app:
 * aunque alguien altere este valor en su teléfono, RLS sigue sin dejarle ver datos ajenos.
 */
export function useEsAdmin(): boolean | null {
  const [esAdmin, setEsAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    let vivo = true;
    supabase.rpc('es_admin').then(({ data, error }) => {
      if (!vivo) return;
      if (error) console.warn('[rol] es_admin falló', error.code);
      setEsAdmin(data === true);
    });
    return () => {
      vivo = false;
    };
  }, []);
  return esAdmin;
}
