-- ApexMotion 2DOF · Pruebas de la base de datos del proyecto final
-- Cómo correrlas: `npm run test:db` (PGlite) o Supabase → SQL Editor → pega todo → Run.
-- Termina en ROLLBACK: no deja datos. Objetivo: probar la PRIVACIDAD (cada piloto ve solo lo suyo),
-- que el admin puede auditar sin poder modificar, y que el garage solo se abre con check-in.

begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('bbbbbbbb-0000-4000-8000-000000000011', 'piloto.a@prueba.test', '{"full_name": "Piloto A"}'),
  ('bbbbbbbb-0000-4000-8000-000000000012', 'piloto.b@prueba.test', '{"full_name": "Piloto B"}'),
  ('bbbbbbbb-0000-4000-8000-000000000013', 'admin@prueba.test',    '{"full_name": "Admin C"}');

-- El rol de admin solo se asigna fuera del cliente (como superusuario, igual que en el SQL Editor).
update public.profiles set rol = 'admin' where id = 'bbbbbbbb-0000-4000-8000-000000000013';

do $$ begin
  if (select count(*) from public.profiles where id::text like 'bbbbbbbb-%' and rol = 'piloto') <> 2 then
    raise exception 'FALLÓ: las cuentas nuevas deben nacer como piloto';
  end if;
  raise notice 'OK F1: cuentas nuevas nacen con rol piloto';
end $$;

-- ===================== Piloto A =====================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "bbbbbbbb-0000-4000-8000-000000000011", "role": "authenticated"}', true);

do $$ begin
  begin
    update public.profiles set rol = 'admin' where id = 'bbbbbbbb-0000-4000-8000-000000000011';
    raise exception 'FALLÓ: un piloto se hizo admin';
  exception when insufficient_privilege then null;
  end;
  if public.es_admin() then raise exception 'FALLÓ: A aparece como admin'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'FALLÓ: A ve perfiles ajenos'; end if;
  begin
    perform public.demo_preparar_escenarios('valido');
    raise exception 'FALLÓ: un piloto preparó la demo';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK F2: un piloto no puede darse rol de admin, no ve perfiles ajenos ni usa la demo';
end $$;

-- A reserva CAB-02 (cabina simulada) desde ahora, 30 min. Sin pista (migración 12).
insert into public.reservas (cabina_id, inicia, termina)
values ('CAB-02', date_trunc('minute', now()), date_trunc('minute', now()) + interval '30 minutes');

do $$ declare v jsonb; begin
  -- Antes del QR no hay garage.
  if (public.garage_sesion('CAB-02') ->> 'permitido')::boolean then
    raise exception 'FALLÓ: garage abierto sin check-in';
  end if;
  begin
    insert into public.bitacora_comandos (cabina_id, tipo) values ('CAB-02', 'paro');
    raise exception 'FALLÓ: bitácora sin check-in';
  exception when insufficient_privilege then null;
  end;
  -- Check-in con el QR de CAB-02.
  v := public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP');
  if v ->> 'estado' <> 'valido' then raise exception 'FALLÓ: check-in dio %', v ->> 'estado'; end if;
  -- Escanear dos veces no duplica el check-in.
  perform public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP');
  if (select count(*) from public.checkins) <> 1 then raise exception 'FALLÓ: el check-in no quedó registrado una sola vez'; end if;
  v := public.garage_sesion('CAB-02');
  if not (v ->> 'permitido')::boolean then raise exception 'FALLÓ: garage cerrado tras el check-in'; end if;
  if v ->> 'prefijo' <> 'public/apexmotion2dof/CAB-02' then raise exception 'FALLÓ: prefijo MQTT incorrecto: %', v ->> 'prefijo'; end if;
  -- El garage es solo de la cabina reservada.
  if (public.garage_sesion('CAB-01') ->> 'permitido')::boolean then raise exception 'FALLÓ: garage de otra cabina abierto'; end if;
  if (public.garage_sesion('CAB-01; drop') ->> 'permitido')::boolean then raise exception 'FALLÓ: id raro aceptado'; end if;
  raise notice 'OK F3: el garage solo se abre con check-in y solo en la cabina reservada';
end $$;

do $$ begin
  insert into public.bitacora_comandos (cabina_id, tipo, detalle) values ('CAB-02', 'paro', '{"seq": 1}');
  insert into public.bitacora_comandos (cabina_id, tipo, detalle) values ('CAB-02', 'modo', '{"mode": "F4"}');
  begin
    insert into public.bitacora_comandos (cabina_id, tipo) values ('CAB-01', 'paro');
    raise exception 'FALLÓ: bitácora en una cabina sin sesión';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.bitacora_comandos (user_id, cabina_id, tipo) values ('bbbbbbbb-0000-4000-8000-000000000012', 'CAB-02', 'paro');
    raise exception 'FALLÓ: A escribió en la bitácora a nombre de B';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.bitacora_comandos (cabina_id, tipo) values ('CAB-02', 'borrar_todo');
    raise exception 'FALLÓ: tipo de comando inventado aceptado';
  exception when check_violation then null;
  end;
  -- Detalle demasiado grande (más de 512 bytes).
  begin
    insert into public.bitacora_comandos (cabina_id, tipo, detalle) values ('CAB-02', 'led', jsonb_build_object('x', repeat('a', 600)));
    raise exception 'FALLÓ: detalle enorme aceptado';
  exception when check_violation then null;
  end;
  raise notice 'OK F4: bitácora solo con sesión de garage, a nombre propio y con datos acotados';
end $$;

do $$ begin
  begin
    perform c.mqtt_prefijo from public.cabinas c;
    raise exception 'FALLÓ: el prefijo MQTT se puede leer directamente';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.checkins (reserva_id, user_id, cabina_id)
    select id, user_id, cabina_id from public.reservas limit 1;
    raise exception 'FALLÓ: el cliente insertó un check-in';
  exception when insufficient_privilege then null;
  end;
  if (select count(*) from public.cabinas where nombre is not null) <> 3 then raise exception 'FALLÓ: no se ven los nombres de cabina'; end if;
  if (select count(*) from public.modos_carrera) <> 5 then raise exception 'FALLÓ: catálogo de modos incompleto'; end if;
  if (select array_agg(id) from public.modos_carrera where disponible) <> array['F4'] then
    raise exception 'FALLÓ: solo F4 debe estar disponible';
  end if;
  raise notice 'OK F5: prefijo MQTT oculto, check-ins solo por el QR, modos con F4 disponible';
end $$;

-- ===================== Piloto B =====================
select set_config('request.jwt.claims', '{"sub": "bbbbbbbb-0000-4000-8000-000000000012", "role": "authenticated"}', true);

do $$ declare n int; begin
  if (select count(*) from public.reservas) <> 0 then raise exception 'FALLÓ: B ve reservas de A'; end if;
  if (select count(*) from public.checkins) <> 0 then raise exception 'FALLÓ: B ve check-ins de A'; end if;
  if (select count(*) from public.bitacora_comandos) <> 0 then raise exception 'FALLÓ: B ve la bitácora de A'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'FALLÓ: B ve perfiles ajenos'; end if;
  if (public.garage_sesion('CAB-02') ->> 'permitido')::boolean then raise exception 'FALLÓ: B abre el garage de A'; end if;
  -- B escanea el QR de CAB-02 mientras A la tiene: ajena, sin datos de A.
  if public.checkin_cabina('apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP') ->> 'estado' <> 'ajena' then
    raise exception 'FALLÓ: B debía ver CAB-02 como ajena';
  end if;
  begin
    insert into public.bitacora_comandos (cabina_id, tipo) values ('CAB-02', 'paro');
    raise exception 'FALLÓ: B mandó comandos a la cabina de A';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK F6: B no ve nada de A ni puede usar su garage';
end $$;

-- ===================== Admin C =====================
select set_config('request.jwt.claims', '{"sub": "bbbbbbbb-0000-4000-8000-000000000013", "role": "authenticated"}', true);

do $$ declare n int; begin
  if not public.es_admin() then raise exception 'FALLÓ: C no es admin'; end if;
  if (select count(*) from public.profiles where id::text like 'bbbbbbbb-%') <> 3 then raise exception 'FALLÓ: el admin no ve todos los perfiles'; end if;
  if (select count(*) from public.reservas where user_id = 'bbbbbbbb-0000-4000-8000-000000000011') <> 1 then raise exception 'FALLÓ: el admin no ve las reservas'; end if;
  if (select count(*) from public.checkins) <> 1 then raise exception 'FALLÓ: el admin no ve los check-ins'; end if;
  if (select count(*) from public.bitacora_comandos) <> 2 then raise exception 'FALLÓ: el admin no ve la bitácora'; end if;
  -- Auditar no es controlar: sin reserva propia no hay garage.
  if (public.garage_sesion('CAB-02') ->> 'permitido')::boolean then raise exception 'FALLÓ: el admin abre garages ajenos'; end if;
  -- Leer no es editar: no puede cancelar reservas ajenas ni renombrar perfiles ajenos.
  update public.reservas set estado = 'cancelada' where user_id = 'bbbbbbbb-0000-4000-8000-000000000011';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLÓ: el admin canceló una reserva ajena'; end if;
  update public.profiles set nombre = 'Hackeado' where id = 'bbbbbbbb-0000-4000-8000-000000000011';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLÓ: el admin renombró un perfil ajeno'; end if;
  begin
    update public.profiles set rol = 'admin' where id = 'bbbbbbbb-0000-4000-8000-000000000012';
    raise exception 'FALLÓ: el admin asignó roles desde el cliente';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.bitacora_comandos;
    raise exception 'FALLÓ: el admin borró la bitácora';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK F7: el admin lee todo para auditar, pero no edita, no borra, no asigna roles ni abre garages';
end $$;

-- ===================== Sin sesión (anon) =====================
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

do $$ begin
  begin perform 1 from public.checkins; raise exception 'FALLÓ: anon lee checkins';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.bitacora_comandos; raise exception 'FALLÓ: anon lee la bitácora';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.modos_carrera; raise exception 'FALLÓ: anon lee modos';
  exception when insufficient_privilege then null; end;
  begin perform public.garage_sesion('CAB-02'); raise exception 'FALLÓ: anon llama garage_sesion';
  exception when insufficient_privilege then null; end;
  begin perform public.es_admin(); raise exception 'FALLÓ: anon llama es_admin';
  exception when insufficient_privilege then null; end;
  raise notice 'OK F8: anon no toca nada nuevo';
end $$;

select 'TODAS LAS PRUEBAS PASARON' as resultado;

rollback;
