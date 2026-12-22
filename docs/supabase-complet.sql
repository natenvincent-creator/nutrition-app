-- Holmos : schéma Supabase complet, relançable sans risque (ne supprime ni ne modifie aucune donnée).
-- À coller en entier dans Supabase > SQL Editor, puis Run.
-- Corrige notamment la sauvegarde bloquée : les nouveaux projets Supabase ne donnent plus
-- automatiquement aux utilisateurs connectés le droit de lire/écrire les tables créées en SQL.

-- 1) Sauvegarde / synchro : une ligne par clé de données et par utilisateur.
create table if not exists public.kv (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.kv enable row level security;
drop policy if exists "kv_select_own" on public.kv;
drop policy if exists "kv_insert_own" on public.kv;
drop policy if exists "kv_update_own" on public.kv;
drop policy if exists "kv_delete_own" on public.kv;
create policy "kv_select_own" on public.kv for select to authenticated using (auth.uid() = user_id);
create policy "kv_insert_own" on public.kv for insert to authenticated with check (auth.uid() = user_id);
create policy "kv_update_own" on public.kv for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "kv_delete_own" on public.kv for delete to authenticated using (auth.uid() = user_id);
grant select, insert, update, delete on public.kv to authenticated;
revoke all on public.kv from anon;

-- 2) Quotas IA : compteur par utilisateur, jour et type. Seule la fonction serveur y accède.
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  kind text not null,
  n int not null default 0,
  primary key (user_id, day, kind)
);
alter table public.ai_usage enable row level security;
grant all on public.ai_usage to service_role;
create or replace function public.ai_use(p_user uuid, p_kind text, p_limit int) returns boolean
language plpgsql security definer set search_path = public as $$
declare cur int;
begin
  insert into public.ai_usage(user_id, day, kind, n) values (p_user, current_date, p_kind, 0) on conflict do nothing;
  update public.ai_usage set n = n + 1 where user_id = p_user and day = current_date and kind = p_kind and n < p_limit returning n into cur;
  return cur is not null;
end $$;
revoke all on function public.ai_use(uuid, text, int) from public, anon, authenticated;
grant execute on function public.ai_use(uuid, text, int) to service_role;

-- 3) Suppression de compte (Mon compte > Données > Supprimer mon compte).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 4) Recharge le cache de l'API pour que les droits s'appliquent tout de suite.
notify pgrst, 'reload schema';
