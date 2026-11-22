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
