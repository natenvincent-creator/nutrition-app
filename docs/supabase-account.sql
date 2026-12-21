-- Vague 2 (compte) : à exécuter une fois dans Supabase > SQL Editor.
-- Supprime le compte de l'utilisateur connecté. Les tables kv, ai_usage et profiles
-- sont effacées en cascade (on delete cascade sur auth.users).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
