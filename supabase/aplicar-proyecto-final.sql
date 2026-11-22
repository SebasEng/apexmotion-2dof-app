-- ApexMotion 2DOF · Aplicar el proyecto final sobre la base de la optativa (un solo paso)
-- Supabase → SQL Editor → pega todo → Run. Si algo falla, no se aplica nada (transacción).
-- Contiene las migraciones 20261121* y el seed (idempotente).

begin;

-- ===== migrations/20261121100000_rol_admin.sql =====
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

-- ===== migrations/20261121100100_garage.sql =====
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

-- ===== migrations/20261121100200_bitacora_comandos.sql =====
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

-- ===== migrations/20261121100300_demo_solo_admin.sql =====
-- ApexMotion 2DOF · 11 · Modo demo solo para administradores
-- En la optativa cualquier cuenta podía preparar una demo. En el proyecto final CAB-01 es el simulador
-- físico, así que:
--   1. Solo un administrador (Hernán o Sebas) puede preparar la demo.
--   2. La demo 'valido' ya NO bloquea CAB-01: solo crea tu reserva en CAB-02 (cabina simulada).

create or replace function public.demo_preparar_escenarios(p_modo text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_pista_demo constant text := 'hermanos-rodriguez';
  v_uid   uuid := auth.uid();
  v_ahora timestamptz := date_trunc('minute', now());
begin
  if v_uid is null then
    raise exception 'Necesitas iniciar sesión' using errcode = '42501';
  end if;
  if not public.es_admin() then
    raise exception 'El modo demo es solo para administradores' using errcode = '42501';
  end if;
  if p_modo is null or p_modo not in ('valido', 'expirado') then
    raise exception 'Modo de demo no válido: usa valido o expirado' using errcode = '22023';
  end if;

  delete from public.reservas r where r.origen = 'demo';

  if p_modo = 'valido' then
    insert into public.reservas (user_id, cabina_id, pista_id, inicia, termina, tipo, origen)
    values (v_uid, 'CAB-02', c_pista_demo, v_ahora - interval '5 minutes', v_ahora + interval '25 minutes', 'usuario', 'demo');
  else
    insert into public.reservas (user_id, cabina_id, pista_id, inicia, termina, tipo, origen)
    values (v_uid, 'CAB-02', c_pista_demo, v_ahora - interval '50 minutes', v_ahora - interval '20 minutes', 'usuario', 'demo');
  end if;

  return jsonb_build_object('modo', p_modo, 'listo', true);
exception
  when exclusion_violation then
    raise exception 'CAB-02 ya tiene una reserva de la app en este horario; la demo no la modifica.'
      using errcode = 'P0001';
end;
$$;

revoke all on function public.demo_preparar_escenarios(text) from public, anon;
grant execute on function public.demo_preparar_escenarios(text) to authenticated;

-- ===== migrations/20261121100400_reservas_sin_pista.sql =====
-- ApexMotion 2DOF · 12 · Reservas sin pista
-- El proyecto final ya no tiene catálogo de pistas: se reserva una cabina y un horario, nada más.
-- La tabla `pistas` y la columna `reservas.pista_id` se quedan (no estorban y conservan el historial
-- de la optativa), pero una reserva de usuario ya no necesita pista y la demo no la usa.

alter table public.reservas drop constraint reservas_usuario_con_pista;

create or replace function public.demo_preparar_escenarios(p_modo text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_ahora timestamptz := date_trunc('minute', now());
begin
  if v_uid is null then
    raise exception 'Necesitas iniciar sesión' using errcode = '42501';
  end if;
  if not public.es_admin() then
    raise exception 'El modo demo es solo para administradores' using errcode = '42501';
  end if;
  if p_modo is null or p_modo not in ('valido', 'expirado') then
    raise exception 'Modo de demo no válido: usa valido o expirado' using errcode = '22023';
  end if;

  delete from public.reservas r where r.origen = 'demo';

  if p_modo = 'valido' then
    insert into public.reservas (user_id, cabina_id, inicia, termina, tipo, origen)
    values (v_uid, 'CAB-02', v_ahora - interval '5 minutes', v_ahora + interval '25 minutes', 'usuario', 'demo');
  else
    insert into public.reservas (user_id, cabina_id, inicia, termina, tipo, origen)
    values (v_uid, 'CAB-02', v_ahora - interval '50 minutes', v_ahora - interval '20 minutes', 'usuario', 'demo');
  end if;

  return jsonb_build_object('modo', p_modo, 'listo', true);
exception
  when exclusion_violation then
    raise exception 'CAB-02 ya tiene una reserva de la app en este horario; la demo no la modifica.'
      using errcode = 'P0001';
end;
$$;

revoke all on function public.demo_preparar_escenarios(text) from public, anon;
grant execute on function public.demo_preparar_escenarios(text) to authenticated;

-- ===== seed.sql =====
-- ApexMotion Paddock · Datos iniciales (idempotente: se puede correr varias veces)

-- Longitud y vueltas: formula1.com, páginas de carrera 2026 (consultadas el 16-nov-2026).
-- Curvas: guía de circuito de formula1.com (Monza) y guías públicas de circuitos para el resto.
insert into public.pistas (id, nombre, nombre_corto, ciudad, pais, codigo_pais, region, longitud_km, vueltas, curvas) values
  ('hermanos-rodriguez', 'Autódromo Hermanos Rodríguez', 'Hnos. Rodríguez', 'Ciudad de México', 'México', 'MX', 'america', 4.304, 71, 17),
  ('monza', 'Monza', 'Monza', 'Monza', 'Italia', 'IT', 'europa', 5.793, 53, 11),
  ('silverstone', 'Silverstone', 'Silverstone', 'Silverstone', 'Reino Unido', 'GB', 'europa', 5.891, 52, 18),
  ('suzuka', 'Suzuka', 'Suzuka', 'Suzuka', 'Japón', 'JP', 'asia', 5.807, 53, 18),
  ('interlagos', 'Interlagos', 'Interlagos', 'São Paulo', 'Brasil', 'BR', 'america', 4.309, 71, 15),
  ('monaco', 'Circuito de Mónaco', 'Mónaco', 'Montecarlo', 'Mónaco', 'MC', 'europa', 3.337, 78, 19)
on conflict (id) do update set
  nombre = excluded.nombre, nombre_corto = excluded.nombre_corto, ciudad = excluded.ciudad,
  pais = excluded.pais, codigo_pais = excluded.codigo_pais, region = excluded.region,
  longitud_km = excluded.longitud_km, vueltas = excluded.vueltas, curvas = excluded.curvas;

-- Claves de DEMOSTRACIÓN (las mismas de docs/qrs-prueba). Se guarda solo su SHA-256.
insert into public.cabinas (id, estado, qr_key) values
  ('CAB-01', 'disponible',    encode(sha256(convert_to('r7Qm2xV9pLk4TzW8nB3sHd', 'UTF8')), 'hex')),
  ('CAB-02', 'disponible',    encode(sha256(convert_to('F5yUc8JqN1eXa6RtG0wMvP', 'UTF8')), 'hex')),
  ('CAB-03', 'mantenimiento', encode(sha256(convert_to('Lb9Ze4Ks7Dh2Wq5Yj8Cn3T', 'UTF8')), 'hex'))
on conflict (id) do update set estado = excluded.estado, qr_key = excluded.qr_key;

-- ApexMotion 2DOF: CAB-01 es el simulador físico y usa los tópicos del firmware v3 (proyectos/delta/*).
-- CAB-02 y CAB-03 son cabinas simuladas (scripts/simulador-esp32.mjs) en tópicos públicos del broker.
update public.cabinas set nombre = 'Simulador 2DOF', fisica = true, mqtt_prefijo = 'proyectos/delta' where id = 'CAB-01';
update public.cabinas set nombre = 'Cabina simulada 02', fisica = false, mqtt_prefijo = 'public/apexmotion2dof/CAB-02' where id = 'CAB-02';
update public.cabinas set nombre = 'Cabina simulada 03', fisica = false, mqtt_prefijo = 'public/apexmotion2dof/CAB-03' where id = 'CAB-03';

-- Modos de carrera. Solo F4 está disponible; los demás se ven como "próximamente".
insert into public.modos_carrera (id, nombre, descripcion, disponible, orden) values
  ('F4',    'Fórmula 4', 'Monoplaza de formación: suspensión rígida y respuesta rápida.', true,  1),
  ('F3',    'Fórmula 3', 'Próximamente.', false, 2),
  ('GT3',   'GT3',       'Próximamente.', false, 3),
  ('RALLY', 'Rally',     'Próximamente.', false, 4),
  ('KART',  'Karting',   'Próximamente.', false, 5)
on conflict (id) do update set
  nombre = excluded.nombre, descripcion = excluded.descripcion, disponible = excluded.disponible, orden = excluded.orden;

commit;
