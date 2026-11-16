-- ApexMotion Paddock · 2/5 · Perfil automático
-- Cuando Supabase crea una cuenta nueva en auth.users (primer inicio con Google),
-- este trigger copia el nombre y la foto de Google a public.profiles.

create function public.crear_perfil_nuevo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nombre, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 120),
    left(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'), 500)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Nadie la llama directamente; solo el trigger.
revoke all on function public.crear_perfil_nuevo_usuario() from public, anon, authenticated;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil_nuevo_usuario();
