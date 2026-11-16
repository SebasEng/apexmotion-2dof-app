-- ApexMotion Paddock · 5/5 · Escenarios de demostración (SOLO PARA LA PRÁCTICA)
-- Prepara reservas para probar los QRs sin esperar al horario real.
--   'valido'   → reserva tuya activa ahora en CAB-02 + bloqueo activo en CAB-01
--   'expirado' → reserva tuya en CAB-02 que terminó hace 20 min
-- Solo borra filas marcadas origen = 'demo'; nunca toca reservas reales.
-- Cada llamada reemplaza la demo anterior, aunque sea de otra cuenta (una demo a la vez).
-- Para desactivarla: revoke execute on function public.demo_preparar_escenarios(text) from authenticated;

create function public.demo_preparar_escenarios(p_modo text)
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
  if p_modo is null or p_modo not in ('valido', 'expirado') then
    raise exception 'Modo de demo no válido: usa valido o expirado' using errcode = '22023';
  end if;

  -- Limpia TODA demo anterior (de cualquier cuenta) para que dos personas puedan
  -- probar una tras otra. Solo toca filas origen = 'demo'.
  delete from public.reservas r where r.origen = 'demo';

  if p_modo = 'valido' then
    insert into public.reservas (user_id, cabina_id, pista_id, inicia, termina, tipo, origen)
    values
      (v_uid, 'CAB-02', c_pista_demo, v_ahora - interval '5 minutes', v_ahora + interval '25 minutes', 'usuario', 'demo'),
      (null,  'CAB-01', null,         v_ahora - interval '5 minutes', v_ahora + interval '55 minutes', 'bloqueo', 'demo');
  else
    insert into public.reservas (user_id, cabina_id, pista_id, inicia, termina, tipo, origen)
    values (v_uid, 'CAB-02', c_pista_demo, v_ahora - interval '50 minutes', v_ahora - interval '20 minutes', 'usuario', 'demo');
  end if;

  return jsonb_build_object('modo', p_modo, 'listo', true);
exception
  when exclusion_violation then
    raise exception 'CAB-01 o CAB-02 ya tienen una reserva de la app en este horario; la demo no la modifica.'
      using errcode = 'P0001';
end;
$$;

revoke all on function public.demo_preparar_escenarios(text) from public, anon;
grant execute on function public.demo_preparar_escenarios(text) to authenticated;
