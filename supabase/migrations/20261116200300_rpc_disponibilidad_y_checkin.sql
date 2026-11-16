-- ApexMotion Paddock · 4/5 · RPC de disponibilidad y de check-in
-- Ambas son SECURITY DEFINER (leen todas las reservas o qr_key), por eso:
--   * search_path vacío y nombres calificados (evita secuestro por esquemas),
--   * sin SQL dinámico,
--   * solo devuelven lo mínimo (nunca user_id de otras personas ni qr_key).

-- Horarios ocupados de todas las cabinas en un rango, sin decir de quién son.
create function public.horarios_ocupados(p_desde timestamptz, p_hasta timestamptz)
returns table (cabina_id text, inicia timestamptz, termina timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c_rango_maximo constant interval := interval '8 days';
begin
  if auth.uid() is null then
    raise exception 'Necesitas iniciar sesión' using errcode = '42501';
  end if;
  if p_desde is null or p_hasta is null or p_hasta <= p_desde or p_hasta - p_desde > c_rango_maximo then
    raise exception 'Rango de fechas no válido (máximo 8 días)' using errcode = '22023';
  end if;

  return query
    select r.cabina_id, r.inicia, r.termina
    from public.reservas r
    where r.estado = 'activa'
      and tstzrange(r.inicia, r.termina, '[)') && tstzrange(p_desde, p_hasta, '[)')
    order by r.inicia;
end;
$$;

-- Check-in con el QR pegado en la cabina.
-- Formato: apexmotion://cabina?v=1&id=CAB-NN&k=<22 caracteres base62>
-- Estados: valido | expirado | ajena | sin_reserva | mantenimiento | invalido
create function public.checkin_cabina(p_payload text)
returns jsonb
language plpgsql
stable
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

  return jsonb_build_object('estado', 'sin_reserva', 'cabina_id', v_cabina.id);
end;
$$;

revoke all on function public.horarios_ocupados(timestamptz, timestamptz) from public, anon;
revoke all on function public.checkin_cabina(text) from public, anon;
grant execute on function public.horarios_ocupados(timestamptz, timestamptz) to authenticated;
grant execute on function public.checkin_cabina(text) to authenticated;
