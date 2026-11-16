-- ApexMotion Paddock · 1/5 · Esquema base
-- Tablas: profiles, pistas, cabinas, reservas.
-- El traslape de reservas lo impide la base de datos con una restricción de exclusión.

create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;

-- Perfil público de cada cuenta. Lo crea el trigger de la migración 2.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nombre      text check (char_length(nombre) <= 120),
  avatar_url  text check (char_length(avatar_url) <= 500),
  creado      timestamptz not null default now()
);

-- Catálogo de circuitos. Longitud y vueltas verificadas en formula1.com (ver README).
create table public.pistas (
  id            text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  nombre        text not null,
  nombre_corto  text not null,
  ciudad        text not null,
  pais          text not null,
  codigo_pais   char(2) not null,
  region        text not null check (region in ('america', 'europa', 'asia')),
  longitud_km   numeric(5, 3) not null check (longitud_km > 0),
  vueltas       smallint not null check (vueltas > 0),
  curvas        smallint not null check (curvas > 0)
);

-- Cabinas físicas. qr_key guarda el SHA-256 (hex) de la clave impresa en el QR,
-- nunca la clave en claro. Además, el cliente no tiene permiso para leer esta columna.
create table public.cabinas (
  id      text primary key check (id ~ '^CAB-[0-9]{2}$'),
  estado  text not null default 'disponible' check (estado in ('disponible', 'mantenimiento')),
  qr_key  text not null check (qr_key ~ '^[0-9a-f]{64}$')
);

create table public.reservas (
  id         uuid primary key default gen_random_uuid(),
  -- El cliente no puede escribir user_id: siempre toma la sesión actual.
  user_id    uuid default auth.uid() references auth.users (id) on delete cascade,
  cabina_id  text not null references public.cabinas (id),
  pista_id   text references public.pistas (id),
  inicia     timestamptz not null,
  termina    timestamptz not null,
  estado     text not null default 'activa' check (estado in ('activa', 'cancelada')),
  tipo       text not null default 'usuario' check (tipo in ('usuario', 'bloqueo')),
  origen     text not null default 'app' check (origen in ('app', 'demo')),
  creada     timestamptz not null default now(),

  constraint reservas_rango_valido check (termina > inicia),
  -- Una reserva de usuario siempre tiene dueño; un bloqueo (mantenimiento, evento) nunca.
  constraint reservas_dueno_segun_tipo check ((tipo = 'usuario') = (user_id is not null)),
  constraint reservas_usuario_con_pista check (tipo = 'bloqueo' or pista_id is not null),
  constraint reservas_duracion_usuario check (
    tipo = 'bloqueo' or (termina - inicia) in (interval '30 minutes', interval '60 minutes')
  ),
  -- Dos reservas activas de la misma cabina no pueden encimarse.
  -- '[)' = rango semiabierto: 18:00-18:30 y 18:30-19:00 sí pueden ir seguidas.
  constraint reservas_sin_traslape exclude using gist (
    cabina_id with =,
    tstzrange(inicia, termina, '[)') with &&
  ) where (estado = 'activa')
);

create index reservas_por_usuario on public.reservas (user_id, inicia desc);
