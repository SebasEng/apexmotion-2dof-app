-- ApexMotion 2DOF · 8 · Rol de administrador (auditoría de privacidad)
-- Hernán y Sebas son administradores: pueden LEER todo para revisar que cada usuario solo vea lo suyo.
-- Un administrador no puede editar datos ajenos ni entrar a un garage sin su propia reserva.
-- El rol solo se asigna desde el SQL Editor de Supabase (ver docs/seguridad-configuracion.md):
-- el cliente no tiene permiso de escribir la columna `rol` (el grant de update solo cubre `nombre`).

alter table public.profiles
  add column rol text not null default 'piloto' check (rol in ('piloto', 'admin'));

-- security definer: lee profiles sin pasar por RLS, así las políticas que la usan no se llaman a sí mismas.
create function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.rol = 'admin'
  );
$$;

revoke all on function public.es_admin() from public, anon;
grant execute on function public.es_admin() to authenticated;

-- Las políticas permisivas se suman con OR: un piloto sigue viendo solo lo suyo; un admin ve además todo lo demás.
create policy "profiles: admin lee todos" on public.profiles
  for select to authenticated
  using ((select public.es_admin()));

create policy "reservas: admin lee todas" on public.reservas
  for select to authenticated
  using ((select public.es_admin()));
