-- ApexMotion 2DOF · 10 · Bitácora de comandos críticos (RF-22: quién, qué y cuándo)
-- La app registra cada comando DESPUÉS de publicarlo por MQTT (nunca retrasa el paro).
-- Solo puede escribir quien tiene sesión de garage en esa cabina; cada quien lee lo suyo y el admin todo.

create table public.bitacora_comandos (
  id        bigint generated always as identity primary key,
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cabina_id text not null references public.cabinas (id),
  tipo      text not null check (tipo in ('paro', 'reanudar', 'habilitar', 'standby', 'led', 'modo')),
  detalle   jsonb check (detalle is null or (jsonb_typeof(detalle) = 'object' and pg_column_size(detalle) <= 512)),
  creado    timestamptz not null default now()
);

create index bitacora_por_cabina on public.bitacora_comandos (cabina_id, creado desc);

alter table public.bitacora_comandos enable row level security;
revoke all on public.bitacora_comandos from anon, authenticated;
grant select on public.bitacora_comandos to authenticated;
-- user_id y creado no se pueden escribir: siempre salen de la sesión y del reloj del servidor.
grant insert (cabina_id, tipo, detalle) on public.bitacora_comandos to authenticated;

create policy "bitacora: registrar con sesión de garage" on public.bitacora_comandos
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (public.garage_sesion(cabina_id) ->> 'permitido')::boolean
  );

create policy "bitacora: leer la propia" on public.bitacora_comandos
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "bitacora: admin lee todo" on public.bitacora_comandos
  for select to authenticated
  using ((select public.es_admin()));
