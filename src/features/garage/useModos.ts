import { useEffect, useState } from 'react';

import { leerModos, type ModoCarrera } from '@/features/garage/api';

export function useModos(): { modos: ModoCarrera[]; error: boolean } {
  const [modos, setModos] = useState<ModoCarrera[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    let vivo = true;
    leerModos()
      .then((m) => vivo && setModos(m))
      .catch((e: unknown) => {
        console.warn('[modos]', e instanceof Error ? e.message : e);
        if (vivo) setError(true);
      });
    return () => {
      vivo = false;
    };
  }, []);
  return { modos, error };
}
