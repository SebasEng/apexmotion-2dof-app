-- ApexMotion Paddock · 3/5 · Row Level Security y permisos
-- Dos capas: GRANT decide qué tablas y columnas puede tocar cada rol;
-- RLS decide qué filas. anon (sin sesión) no tiene acceso a nada.

alter table public.profiles enable row level security;
alter table public.pistas   enable row level security;
alter table public.cabinas  enable row level security;
alter table public.reservas enable row level security;

-- Supabase concede todo por defecto a anon y authenticated; partimos de cero.
revoke all on public.profiles, public.pistas, public.cabinas, public.reservas from anon, authenticated;

-- profiles: cada quien ve y renombra solo el suyo.
grant select on public.profiles to authenticated;
grant update (nombre) on public.profiles to authenticated;

create policy "profiles: leer el propio" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: editar el propio" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- pistas: catálogo de solo lectura.
grant select on public.pistas to authenticated;

create policy "pistas: catálogo" on public.pistas
  for select to authenticated
  using (true);

-- cabinas: se puede leer id y estado; qr_key no tiene privilegio de columna,
-- así que `select qr_key` (o `select *`) falla con "permission denied".
grant select (id, estado) on public.cabinas to authenticated;

create policy "cabinas: ver estado" on public.cabinas
  for select to authenticated
  using (true);

-- reservas: solo las propias. user_id, tipo, estado y origen no se pueden escribir al crear
-- (toman su valor por defecto), así que el cliente no puede crear bloqueos ni reservar por otro.
grant select on public.reservas to authenticated;
grant insert (cabina_id, pista_id, inicia, termina) on public.reservas to authenticated;
grant update (estado) on public.reservas to authenticated;

create policy "reservas: leer las propias" on public.reservas
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "reservas: crear las propias" on public.reservas
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and tipo = 'usuario'
    and estado = 'activa'
    and origen = 'app'
    -- Ni en el pasado (5 min de tolerancia) ni a más de 14 días.
    and inicia >= now() - interval '5 minutes'
    and inicia <= now() + interval '14 days'
    and exists (
      select 1 from public.cabinas c
      where c.id = cabina_id and c.estado = 'disponible'
    )
  );

-- Única edición permitida: cancelar una reserva propia activa que no ha terminado.
create policy "reservas: cancelar las propias" on public.reservas
  for update to authenticated
  using (user_id = (select auth.uid()) and tipo = 'usuario' and estado = 'activa' and termina > now())
  with check (user_id = (select auth.uid()) and estado = 'cancelada');
