import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import type { ResultadoAuth } from '@/features/auth/errores';
import { iniciarConGoogle } from '@/features/auth/oauth';
import { usuarioDesde, type Usuario } from '@/features/auth/usuario';
import { borrarDatosDeSesion } from '@/lib/almacenamientoSeguro';
import { supabase } from '@/lib/supabase';

type Sesion = {
  cargando: boolean;
  haySesion: boolean;
  usuario: Usuario | null;
  iniciarSesion: () => Promise<ResultadoAuth>;
  cerrarSesion: () => Promise<void>;
};

const SesionCtx = createContext<Sesion | null>(null);

async function cerrarYLimpiar(): Promise<void> {
  // scope 'local': revoca solo la sesión de este dispositivo en el servidor.
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) console.warn('[auth] signOut con error (se limpia igual):', error.name);
  await borrarDatosDeSesion();
}

export function SesionProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;
    supabase.auth
      .getSession()
      .then(({ data }) => vigente && setSesion(data.session))
      .catch((e: unknown) => console.warn('[auth] no se pudo leer la sesión guardada', e instanceof Error ? e.name : e))
      .finally(() => vigente && setCargando(false));

    // Solo actualiza estado: la guía de Supabase pide no llamar a supabase dentro de este callback.
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => setSesion(nueva));

    // En móvil el refresco del token se pausa en segundo plano y se reanuda al volver.
    const appState = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });

    return () => {
      vigente = false;
      data.subscription.unsubscribe();
      appState.remove();
    };
  }, []);

  const valor = useMemo<Sesion>(
    () => ({
      cargando,
      haySesion: sesion !== null,
      usuario: sesion ? usuarioDesde(sesion.user) : null,
      iniciarSesion: iniciarConGoogle,
      cerrarSesion: async () => {
        await cerrarYLimpiar();
        setSesion(null);
      },
    }),
    [cargando, sesion],
  );

  return <SesionCtx.Provider value={valor}>{children}</SesionCtx.Provider>;
}

export function useSesion(): Sesion {
  const ctx = useContext(SesionCtx);
  if (!ctx) throw new Error('useSesion debe usarse dentro de <SesionProvider>');
  return ctx;
}

/** Para pantallas protegidas: ahí siempre hay sesión (lo garantiza Stack.Protected). */
export function useUsuario(): Usuario {
  const { usuario } = useSesion();
  if (!usuario) throw new Error('useUsuario se usó en una pantalla sin sesión');
  return usuario;
}
