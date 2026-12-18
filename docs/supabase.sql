-- Schéma Supabase pour la sauvegarde / synchro Holmos (à exécuter dans l'éditeur SQL du projet).
create table if not exists public.kv (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.kv enable row level security;
create policy "kv_select_own" on public.kv for select using (auth.uid() = user_id);
create policy "kv_insert_own" on public.kv for insert with check (auth.uid() = user_id);
create policy "kv_update_own" on public.kv for update using (auth.uid() = user_id);
create policy "kv_delete_own" on public.kv for delete using (auth.uid() = user_id);

-- Quotas IA (proxy supabase/functions/ai) : compteur par utilisateur, jour et type (text / photo).
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  kind text not null,
  n int not null default 0,
  primary key (user_id, day, kind)
);
alter table public.ai_usage enable row level security; -- aucune policy : seule la fonction serveur y accède
create or replace function public.ai_use(p_user uuid, p_kind text, p_limit int) returns boolean
language plpgsql security definer as $$
declare cur int;
begin
  insert into public.ai_usage(user_id, day, kind, n) values (p_user, current_date, p_kind, 0) on conflict do nothing;
  update public.ai_usage set n = n + 1 where user_id = p_user and day = current_date and kind = p_kind and n < p_limit returning n into cur;
  return cur is not null;
end $$;
revoke all on function public.ai_use(uuid, text, int) from public, anon, authenticated;
