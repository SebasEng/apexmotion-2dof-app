-- ApexMotion Paddock · 6/6 · Límites por usuario
-- Evita que una cuenta acapare horarios:
--   * máximo 3 reservas activas a futuro por usuario,
--   * una persona no puede estar en dos cabinas a la vez.
-- Es un trigger BEFORE (no una política RLS) porque así también cuenta las filas
-- que se insertan antes dentro de la misma sentencia (insert ... select de muchas filas).
-- Códigos de error propios para que la app los traduzca:
--   AX001 = límite de reservas activas, AX002 = reserva simultánea en otra cabina.

create function public.validar_limites_reserva()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c_max_activas constant int := 3;
begin
  -- Solo aplica a reservas normales hechas desde la app (no a bloqueos ni a la demo).
  if new.tipo <> 'usuario' or new.origen <> 'app' or new.estado <> 'activa' then
    return new;
  end if;

  if (
    select count(*) from public.reservas r
    where r.user_id = new.user_id and r.tipo = 'usuario' and r.origen = 'app'
      and r.estado = 'activa' and r.termina > now()
  ) >= c_max_activas then
    raise exception 'Ya tienes % reservas activas; cancela una para reservar otra.', c_max_activas
      using errcode = 'AX001';
  end if;

  if exists (
    select 1 from public.reservas r
    where r.user_id = new.user_id and r.estado = 'activa'
      and tstzrange(r.inicia, r.termina, '[)') && tstzrange(new.inicia, new.termina, '[)')
  ) then
    raise exception 'Ya tienes otra reserva en ese horario.' using errcode = 'AX002';
  end if;

  return new;
end;
$$;

revoke all on function public.validar_limites_reserva() from public, anon, authenticated;

create trigger antes_de_reservar
  before insert on public.reservas
  for each row execute function public.validar_limites_reserva();
