-- ApexMotion 2DOF · 9 · Garage: check-in persistente, sesión de garage y modos de carrera
-- Cambios respecto a la optativa:
-- 1. cabinas: nombre, si es el simulador físico y su prefijo MQTT. El prefijo NO se puede leer
--    con select: solo lo entrega garage_sesion a quien hizo check-in.
-- 2. checkins: el QR válido deja registro. Sin check-in no hay garage.
-- 3. checkin_cabina pasa de stable a volatile porque ahora escribe el check-in.
-- 4. garage_sesion(cabina): la usa la Edge Function credencial-mqtt para decidir si entrega la credencial.
-- 5. modos_carrera: catálogo. Solo F4 está disponible; el resto se muestra como "próximamente".

alter table public.cabinas
  add column nombre text check (char_length(nombre) <= 60),
  add column fisica boolean not null default false,
  add column mqtt_prefijo text check (mqtt_prefijo ~ '^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+){0,5}$' and char_length(mqtt_prefijo) <= 80);

grant select (nombre, fisica) on public.cabinas to authenticated;

create table public.checkins (
  reserva_id uuid primary key references public.reservas (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  cabina_id  text not null references public.cabinas (id),
  hecho_en   timestamptz not null default now()
);

alter table public.checkins enable row level security;
revoke all on public.checkins from anon, authenticated;
-- Solo lectura desde el cliente. El único que inserta es checkin_cabina (security definer).
grant select on public.checkins to authenticated;

create policy "checkins: leer los propios" on public.checkins
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "checkins: admin lee todos" on public.checkins
  for select to authenticated
  using ((select public.es_admin()));

create or replace function public.checkin_cabina(p_payload text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c_patron             constant text := '^apexmotion://cabina\?v=1&id=(CAB-[0-9]{2})&k=([A-Za-z0-9]{22})$';
  c_largo_maximo       constant int := 120;
  c_tolerancia_entrada constant interval := interval '10 minutes';
  c_ventana_expirado   constant interval := interval '2 hours';
  v_uid     uuid := auth.uid();
  v_ahora   timestamptz := now();
  v_partes  text[];
  v_cabina  public.cabinas%rowtype;
  v_reserva public.reservas%rowtype;
begin
  if v_uid is null or p_payload is null or char_length(p_payload) > c_largo_maximo then
    return jsonb_build_object('estado', 'invalido');
  end if;

  v_partes := regexp_match(p_payload, c_patron);
  if v_partes is null then
    return jsonb_build_object('estado', 'invalido');
  end if;

  -- Misma respuesta para "cabina no existe" y "firma no coincide": no se filtra qué cabinas existen.
  select * into v_cabina from public.cabinas c where c.id = v_partes[1];
  if not found or v_cabina.qr_key <> encode(sha256(convert_to(v_partes[2], 'UTF8')), 'hex') then
    return jsonb_build_object('estado', 'invalido');
  end if;

  if v_cabina.estado = 'mantenimiento' then
    return jsonb_build_object('estado', 'mantenimiento', 'cabina_id', v_cabina.id);
  end if;

  -- 1. ¿Tengo una reserva activa ahora? (se acepta llegar hasta 10 min antes)
  select * into v_reserva
  from public.reservas r
  where r.cabina_id = v_cabina.id and r.user_id = v_uid and r.tipo = 'usuario' and r.estado = 'activa'
    and v_ahora >= r.inicia - c_tolerancia_entrada and v_ahora < r.termina
  order by r.inicia
  limit 1;

  if found then
    -- NUEVO: el check-in queda registrado; es lo que abre el garage (garage_sesion).
    insert into public.checkins (reserva_id, user_id, cabina_id)
    values (v_reserva.id, v_uid, v_cabina.id)
    on conflict (reserva_id) do nothing;

    return jsonb_build_object(
      'estado', 'valido',
      'cabina_id', v_cabina.id,
      'reserva', jsonb_build_object('id', v_reserva.id, 'inicia', v_reserva.inicia, 'termina', v_reserva.termina),
      'pista', (select to_jsonb(p) from public.pistas p where p.id = v_reserva.pista_id)
    );
  end if;

  -- 2. ¿Mi reserva en esta cabina terminó hace menos de 2 h?
  if exists (
    select 1 from public.reservas r
    where r.cabina_id = v_cabina.id and r.user_id = v_uid and r.tipo = 'usuario' and r.estado = 'activa'
      and r.termina <= v_ahora and r.termina > v_ahora - c_ventana_expirado
  ) then
    return jsonb_build_object('estado', 'expirado', 'cabina_id', v_cabina.id);
  end if;

  -- 3. ¿Alguien más (u otro bloqueo) la tiene ahora?
  if exists (
    select 1 from public.reservas r
    where r.cabina_id = v_cabina.id and r.estado = 'activa'
      and v_ahora >= r.inicia and v_ahora < r.termina
  ) then
    return jsonb_build_object('estado', 'ajena', 'cabina_id', v_cabina.id);
  end if;

  -- 4. No hay nada ahora. Si tengo una reserva FUTURA en esta cabina, se informa cuándo es
  --    (solo mis propias reservas: nunca datos de otras personas).
  select * into v_reserva
  from public.reservas r
  where r.cabina_id = v_cabina.id and r.user_id = v_uid and r.tipo = 'usuario' and r.estado = 'activa'
    and r.inicia - c_tolerancia_entrada > v_ahora
  order by r.inicia
  limit 1;

  return jsonb_build_object(
    'estado', 'sin_reserva',
    'cabina_id', v_cabina.id,
    'proxima', case when found
      then jsonb_build_object('inicia', v_reserva.inicia, 'termina', v_reserva.termina, 'abre_checkin', v_reserva.inicia - c_tolerancia_entrada)
      else null end
  );
end;
$$;

revoke all on function public.checkin_cabina(text) from public, anon;
grant execute on function public.checkin_cabina(text) to authenticated;

-- Sesión de garage: ¿este usuario hizo check-in en una reserva vigente de esta cabina?
-- Devuelve el prefijo MQTT solo en ese caso. Un admin NO tiene garage sin su propia reserva.
create function public.garage_sesion(p_cabina text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c_tolerancia_entrada constant interval := interval '10 minutes';
  v_uid uuid := auth.uid();
  v_r   record;
begin
  if v_uid is null or p_cabina is null or p_cabina !~ '^CAB-[0-9]{2}$' then
    return jsonb_build_object('permitido', false);
  end if;

  select r.id, r.termina, c.mqtt_prefijo, c.nombre, c.fisica
    into v_r
  from public.reservas r
  join public.checkins k on k.reserva_id = r.id
  join public.cabinas c on c.id = r.cabina_id
  where r.cabina_id = p_cabina
    and r.user_id = v_uid
    and r.tipo = 'usuario'
    and r.estado = 'activa'
    and now() >= r.inicia - c_tolerancia_entrada
    and now() < r.termina
    and c.estado = 'disponible'
    and c.mqtt_prefijo is not null
  order by r.inicia
  limit 1;

  if not found then
    return jsonb_build_object('permitido', false);
  end if;

  return jsonb_build_object(
    'permitido', true,
    'cabina_id', p_cabina,
    'reserva_id', v_r.id,
    'termina', v_r.termina,
    'prefijo', v_r.mqtt_prefijo,
    'nombre', v_r.nombre,
    'fisica', v_r.fisica
  );
end;
$$;

revoke all on function public.garage_sesion(text) from public, anon;
grant execute on function public.garage_sesion(text) to authenticated;

-- Catálogo de modos de carrera. La app manda solo el id; las ganancias PID viven en el firmware.
create table public.modos_carrera (
  id          text primary key check (id ~ '^[A-Z0-9_]{2,12}$'),
  nombre      text not null check (char_length(nombre) <= 40),
  descripcion text check (char_length(descripcion) <= 160),
  disponible  boolean not null default false,
  orden       smallint not null
);

alter table public.modos_carrera enable row level security;
revoke all on public.modos_carrera from anon, authenticated;
grant select on public.modos_carrera to authenticated;

create policy "modos: catálogo" on public.modos_carrera
  for select to authenticated
  using (true);
