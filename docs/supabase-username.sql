-- Noms d'utilisateur : connexion par e-mail OU nom d'utilisateur (à exécuter une fois dans le SQL Editor).
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique
);
alter table public.profiles enable row level security;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.raw_user_meta_data->>'username', '') <> '' then
    insert into public.profiles(user_id, username) values (new.id, lower(new.raw_user_meta_data->>'username'));
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.username_free(p_u text) returns boolean
language sql security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where username = lower(p_u));
$$;
create or replace function public.login_email(p_login text) returns text
language sql security definer set search_path = public, auth as $$
  select u.email::text from auth.users u join public.profiles p on p.user_id = u.id where p.username = lower(p_login);
$$;
grant execute on function public.username_free(text), public.login_email(text) to anon, authenticated;
