import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

// Fase 1: sesión SIMULADA en memoria para poder navegar y probar la protección de rutas.
// En la fase 3 este proveedor se conecta a Supabase Auth (Google + PKCE) sin cambiar su API.

type Sesion = {
  haySesion: boolean;
  iniciarSesion: () => Promise<void>;
  cerrarSesion: () => Promise<void>;
};

const SesionCtx = createContext<Sesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [haySesion, setHaySesion] = useState(false);

  const valor = useMemo<Sesion>(
    () => ({
      haySesion,
      iniciarSesion: async () => setHaySesion(true),
      cerrarSesion: async () => setHaySesion(false),
    }),
    [haySesion],
  );

  return <SesionCtx.Provider value={valor}>{children}</SesionCtx.Provider>;
}

export function useSesion(): Sesion {
  const ctx = useContext(SesionCtx);
  if (!ctx) throw new Error('useSesion debe usarse dentro de <SesionProvider>');
  return ctx;
}
