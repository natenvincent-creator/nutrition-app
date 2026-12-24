-- Imitation minimale de Supabase pour jouer amis.sql sur un PostgreSQL vide : base.sql, docs/supabase-username.sql, docs/supabase-amis.sql, puis amis.sql.
create role anon; create role authenticated;
create schema auth; create schema extensions; grant usage on schema auth, extensions to anon, authenticated;
create extension pgcrypto with schema extensions;
create table auth.users(id uuid primary key, email text, encrypted_password text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
