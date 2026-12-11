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
