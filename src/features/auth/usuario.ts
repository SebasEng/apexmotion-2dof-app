import type { User } from '@supabase/supabase-js';
import { z } from 'zod';

export type Usuario = {
  id: string;
  nombre: string;
  primerNombre: string;
  iniciales: string;
  correo: string;
  avatarUrl: string | null;
};

// Metadatos que Google entrega a Supabase. Vienen de fuera: se validan.
const MetaGoogle = z.object({
  full_name: z.string().max(120).optional(),
  name: z.string().max(120).optional(),
  avatar_url: z.string().max(500).optional(),
  picture: z.string().max(500).optional(),
});

const NOMBRE_RESPALDO = 'Piloto';

function iniciales(nombre: string): string {
  const letras = nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '');
  return letras.join('') || 'AP';
}

/** Solo se aceptan fotos por https (las de Google lo son). */
const urlSegura = (u: string | undefined) => (u && /^https:\/\//.test(u) ? u : null);

export function usuarioDesde(user: User): Usuario {
  const meta = MetaGoogle.safeParse(user.user_metadata ?? {});
  const datos = meta.success ? meta.data : {};
  const nombre = (datos.full_name ?? datos.name ?? '').trim() || NOMBRE_RESPALDO;
  return {
    id: user.id,
    nombre,
    primerNombre: nombre.split(/\s+/)[0] ?? nombre,
    iniciales: iniciales(nombre),
    correo: user.email ?? '',
    avatarUrl: urlSegura(datos.avatar_url ?? datos.picture),
  };
}
