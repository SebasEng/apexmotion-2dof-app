-- ApexMotion Paddock · Pruebas de la base de datos (fase 2)
-- Cómo correrlas: Supabase → SQL Editor → pega todo el archivo → Run.
-- Todo ocurre dentro de una transacción que termina en ROLLBACK: no deja datos.
-- Cada prueba usa el rol `authenticated` (o `anon`) con el JWT de un usuario ficticio,
-- igual que una petición real de la app; nunca la service_role.
-- Si algo falla, el script se detiene con "FALLÓ: ...". Si todo pasa, la última consulta
-- devuelve 'TODAS LAS PRUEBAS PASARON'.

begin;

-- Usuarios ficticios A y B (el trigger debe crearles perfil).
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'a@prueba.test', '{"full_name": "Usuario A", "picture": "https://ejemplo.test/a.png"}'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'b@prueba.test', '{"name": "Usuario B"}');

do $$ begin
  if (select count(*) from public.profiles where nombre in ('Usuario A', 'Usuario B')) <> 2 then
    raise exception 'FALLÓ: el trigger no creó los 2 perfiles';
  end if;
  if (select avatar_url from public.profiles where nombre = 'Usuario A') <> 'https://ejemplo.test/a.png' then
    raise exception 'FALLÓ: el trigger no copió la foto de Google';
  end if;
  raise notice 'OK 1: perfiles creados por trigger';
end $$;

-- ===================== Usuario A =====================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "aaaaaaaa-0000-4000-8000-000000000001", "role": "authenticated"}', true);

-- Reserva válida de A: mañana, CAB-01, 30 min.
insert into public.reservas (cabina_id, pista_id, inicia, termina)
values ('CAB-01', 'monza', date_trunc('hour', now()) + interval '1 day', date_trunc('hour', now()) + interval '1 day 30 minutes');

do $$ begin
  if (select count(*) from public.reservas) <> 1 then raise exception 'FALLÓ: A no ve su reserva'; end if;
  if (select user_id from public.reservas limit 1) <> 'aaaaaaaa-0000-4000-8000-000000000001' then
    raise exception 'FALLÓ: user_id no se tomó de la sesión';
  end if;
  raise notice 'OK 2: A crea y ve su reserva (user_id sale del JWT)';
end $$;

-- (La prueba 3, traslape entre dos personas, está en la sección del usuario B.)

-- Reserva pegada (empieza justo cuando termina la otra): sí se permite.
insert into public.reservas (cabina_id, pista_id, inicia, termina)
values ('CAB-01', 'monza', date_trunc('hour', now()) + interval '1 day 30 minutes', date_trunc('hour', now()) + interval '1 day 60 minutes');

do $$ begin
  begin
    insert into public.reservas (cabina_id, pista_id, inicia, termina)
    values ('CAB-02', 'monza', date_trunc('hour', now()) + interval '2 days', date_trunc('hour', now()) + interval '2 days 45 minutes');
    raise exception 'FALLÓ: se aceptó una duración de 45 min';
  exception when check_violation then
    raise notice 'OK 4: reservas pegadas permitidas; duración distinta de 30/60 rechazada';
  end;
end $$;

do $$ begin
  begin
    insert into public.reservas (cabina_id, pista_id, inicia, termina)
    values ('CAB-03', 'monza', date_trunc('hour', now()) + interval '5 days', date_trunc('hour', now()) + interval '5 days 30 minutes');
    raise exception 'FALLÓ: se reservó una cabina en mantenimiento';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.reservas (cabina_id, pista_id, inicia, termina)
    values ('CAB-02', 'monza', now() - interval '1 day', now() - interval '1 day' + interval '30 minutes');
    raise exception 'FALLÓ: se reservó en el pasado';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 5: no se puede reservar CAB-03 (mantenimiento) ni en el pasado';
end $$;

-- qr_key nunca es legible desde el cliente.
do $$ begin
  begin
    perform c.qr_key from public.cabinas c;
    raise exception 'FALLÓ: qr_key es legible';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.cabinas;
    raise exception 'FALLÓ: select * de cabinas expone qr_key';
  exception when insufficient_privilege then null;
  end;
  if (select count(*) from (select id, estado from public.cabinas) t) <> 3 then
    raise exception 'FALLÓ: no se puede leer id y estado';
  end if;
  raise notice 'OK 6: qr_key ilegible; id y estado sí';
end $$;

-- Límites por usuario (A ya tiene 2 reservas activas).
do $$ begin
  begin
    insert into public.reservas (cabina_id, pista_id, inicia, termina)
    values ('CAB-02', 'monza', date_trunc('hour', now()) + interval '1 day', date_trunc('hour', now()) + interval '1 day 30 minutes');
    raise exception 'FALLÓ: A reservó dos cabinas a la misma hora';
  exception when sqlstate 'AX002' then null;
  end;
  insert into public.reservas (cabina_id, pista_id, inicia, termina)
  values ('CAB-02', 'monza', date_trunc('hour', now()) + interval '3 days', date_trunc('hour', now()) + interval '3 days 30 minutes');
  begin
    insert into public.reservas (cabina_id, pista_id, inicia, termina)
    values ('CAB-02', 'monza', date_trunc('hour', now()) + interval '4 days', date_trunc('hour', now()) + interval '4 days 30 minutes');
    raise exception 'FALLÓ: A pasó el límite de 3 reservas activas';
  exception when sqlstate 'AX001' then null;
  end;
  raise notice 'OK 6b: máximo 3 reservas activas y nunca dos cabinas a la vez';
end $$;

-- A tiene reserva MAÑANA en CAB-01 y escanea hoy: sin_reserva, pero informando cuándo es.
do $$ declare v_r jsonb; begin
  v_r := public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-01&k=r7Qm2xV9pLk4TzW8nB3sHd');
  if v_r ->> 'estado' <> 'sin_reserva' then raise exception 'FALLÓ: esperaba sin_reserva, dio %', v_r ->> 'estado'; end if;
  if (v_r -> 'proxima' ->> 'inicia')::timestamptz <> date_trunc('hour', now()) + interval '1 day' then
    raise exception 'FALLÓ: proxima no trae la reserva de mañana: %', v_r -> 'proxima';
  end if;
  -- En CAB-02 A tiene otra reserva a 3 días: se informa la de CAB-02, nunca la de otra cabina.
  v_r := public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP');
  if (v_r -> 'proxima' ->> 'inicia')::timestamptz <> date_trunc('hour', now()) + interval '3 days' then
    raise exception 'FALLÓ: proxima de CAB-02 incorrecta: %', v_r -> 'proxima';
  end if;
  raise notice 'OK 6c: escanear antes de tiempo informa la próxima reserva de ESA cabina';
end $$;

-- ===================== Usuario B =====================
select set_config('request.jwt.claims', '{"sub": "aaaaaaaa-0000-4000-8000-000000000002", "role": "authenticated"}', true);

-- B intenta un horario que se encima con el de A en la misma cabina: lo rechaza la BD.
do $$ begin
  begin
    insert into public.reservas (cabina_id, pista_id, inicia, termina)
    values ('CAB-01', 'silverstone', date_trunc('hour', now()) + interval '1 day 15 minutes', date_trunc('hour', now()) + interval '1 day 45 minutes');
    raise exception 'FALLÓ: se aceptó una reserva encimada';
  exception when exclusion_violation then
    raise notice 'OK 3: traslape entre dos usuarios rechazado por la restricción de exclusión (23P01)';
  end;
end $$;

do $$ declare v_filas int; begin
  if (select count(*) from public.reservas) <> 0 then raise exception 'FALLÓ: B ve reservas de A'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'FALLÓ: B ve perfiles ajenos'; end if;

  update public.reservas set estado = 'cancelada' where cabina_id = 'CAB-01';
  get diagnostics v_filas = row_count;
  if v_filas <> 0 then raise exception 'FALLÓ: B canceló reservas de A'; end if;

  begin
    insert into public.reservas (user_id, cabina_id, pista_id, inicia, termina)
    values ('aaaaaaaa-0000-4000-8000-000000000001', 'CAB-02', 'monza', now() + interval '3 days', now() + interval '3 days 30 minutes');
    raise exception 'FALLÓ: B reservó a nombre de A';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.reservas (cabina_id, inicia, termina, tipo)
    values ('CAB-02', now() + interval '3 days', now() + interval '3 days 30 minutes', 'bloqueo');
    raise exception 'FALLÓ: B creó un bloqueo';
  exception when insufficient_privilege then null;
  end;

  -- B sí ve que CAB-01 está ocupada mañana, pero no de quién.
  if (select count(*) from public.horarios_ocupados(now(), now() + interval '2 days') h where h.cabina_id = 'CAB-01') <> 2 then
    raise exception 'FALLÓ: horarios_ocupados no muestra la disponibilidad';
  end if;
  raise notice 'OK 7: B no lee, no cancela ni suplanta a A; ve ocupado/libre sin datos personales';
end $$;

-- Proyecto final (migración 11): la demo es solo para administradores. A y B pasan a admin
-- como lo serán Hernán y Sebas; el rol solo se puede asignar fuera del cliente (aquí, como superusuario).
reset role;
update public.profiles set rol = 'admin'
where id in ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002');
set local role authenticated;

-- Check-in de B con los 7 QRs de docs/qrs-prueba, en modo demo 'valido'.
select public.demo_preparar_escenarios('valido');

do $$ declare
  v_esperado constant jsonb := '{
    "apexmotion://cabina?v=1&id=CAB-01&k=r7Qm2xV9pLk4TzW8nB3sHd": "sin_reserva",
    "apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP": "valido",
    "apexmotion://cabina?v=1&id=CAB-03&k=Lb9Ze4Ks7Dh2Wq5Yj8Cn3T": "mantenimiento",
    "apexmotion://cabina?v=1&id=CAB-02&k=AAAAAAAAAAAAAAAAAAAAAA": "invalido",
    "apexmotion://cabina?v=1&id=CAB-99&k=Qx3Vb7Nm1Ls9Pk5Hr2Tz8W": "invalido",
    "https://www.ibero.mx": "invalido",
    "apexmotion://cabina?v=1&id=": "invalido"
  }';
  v_payload text;
  v_obtenido text;
begin
  for v_payload in select jsonb_object_keys(v_esperado) loop
    v_obtenido := public.checkin_cabina(v_payload) ->> 'estado';
    if v_obtenido is distinct from v_esperado ->> v_payload then
      raise exception 'FALLÓ: % dio % y se esperaba %', v_payload, v_obtenido, v_esperado ->> v_payload;
    end if;
  end loop;
  -- Proyecto final (migración 12): la demo ya no usa pista.
  if jsonb_typeof(public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP') -> 'pista') <> 'null' then
    raise exception 'FALLÓ: la demo no debía traer pista';
  end if;
  raise notice 'OK 8: modo demo valido → CAB-02 valido, CAB-01 (físico) sin bloqueo, CAB-03 mantenimiento, 4 QRs inválidos';
end $$;

select public.demo_preparar_escenarios('expirado');

do $$ begin
  if public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP') ->> 'estado' <> 'expirado' then
    raise exception 'FALLÓ: modo expirado no dio expirado';
  end if;
  -- La demo ya no bloquea CAB-01 (simulador físico): B no tiene nada ahí.
  if public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-01&k=r7Qm2xV9pLk4TzW8nB3sHd') ->> 'estado' <> 'sin_reserva' then
    raise exception 'FALLÓ: CAB-01 debía dar sin_reserva';
  end if;
  -- B no tiene reservas futuras en CAB-01 (las de A existen, pero no deben filtrarse).
  if jsonb_typeof(public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-01&k=r7Qm2xV9pLk4TzW8nB3sHd') -> 'proxima') <> 'null' then
    raise exception 'FALLÓ: B recibió una proxima que no es suya';
  end if;
  raise notice 'OK 9: modo demo expirado → CAB-02 expirado; CAB-01 sin_reserva';
end $$;

-- Demo con dos cuentas, una tras otra: la segunda reemplaza a la primera.
select set_config('request.jwt.claims', '{"sub": "aaaaaaaa-0000-4000-8000-000000000001", "role": "authenticated"}', true);
select public.demo_preparar_escenarios('valido');
do $$ begin
  if public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP') ->> 'estado' <> 'valido' then
    raise exception 'FALLÓ: A no obtuvo valido con su demo';
  end if;
end $$;
select set_config('request.jwt.claims', '{"sub": "aaaaaaaa-0000-4000-8000-000000000002", "role": "authenticated"}', true);
select public.demo_preparar_escenarios('valido');
do $$ begin
  if public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP') ->> 'estado' <> 'valido' then
    raise exception 'FALLÓ: B no obtuvo valido después de la demo de A';
  end if;
  raise notice 'OK 9b: la demo funciona con dos cuentas seguidas';
end $$;

-- ===================== Sin sesión (anon) =====================
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

do $$ begin
  begin
    perform 1 from public.reservas;
    raise exception 'FALLÓ: anon lee reservas';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP');
    raise exception 'FALLÓ: anon puede llamar checkin_cabina';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 10: anon no lee tablas ni llama RPC';
end $$;

select 'TODAS LAS PRUEBAS PASARON' as resultado;

rollback;
