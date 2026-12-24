-- Amis et course de la semaine. À exécuter une fois dans Supabase > SQL Editor (peut être relancé sans risque).
-- Principe : aucune table n'est lisible par l'application. Tout passe par les fonctions « amis_… »,
-- qui ne montrent qu'à des amis acceptés : le prénom, l'objectif de séances et les jours de séance.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.amis_moi (
  user_id uuid primary key references auth.users(id) on delete cascade,
  prenom text not null check (char_length(prenom) between 1 and 20),
  objectif int not null check (objectif between 1 and 14)
);
create table if not exists public.amis_jours (
  user_id uuid not null references public.amis_moi(user_id) on delete cascade,
  jour date not null,
  n int not null check (n between 1 and 5),
  primary key (user_id, jour)
);
create table if not exists public.amis_codes (
  user_id uuid primary key references public.amis_moi(user_id) on delete cascade,
  code text not null unique,
  fin timestamptz not null
);
-- Un lien par paire (a < b). « demande » tant que l'autre n'a pas accepté.
create table if not exists public.amis_liens (
  a uuid not null references public.amis_moi(user_id) on delete cascade,
  b uuid not null references public.amis_moi(user_id) on delete cascade,
  par uuid not null,
  etat text not null default 'demande' check (etat in ('demande', 'ami')),
  primary key (a, b), check (a < b)
);
create table if not exists public.amis_bloques (
  par uuid not null references auth.users(id) on delete cascade,
  cible uuid not null references auth.users(id) on delete cascade,
  prenom text not null default '',
  primary key (par, cible)
);
create table if not exists public.amis_bravos (
  de uuid not null references public.amis_moi(user_id) on delete cascade,
  a uuid not null references public.amis_moi(user_id) on delete cascade,
  jour date not null default current_date,
  vu boolean not null default false,
  primary key (de, a, jour)
);
create table if not exists public.amis_signalements (
  id bigint generated always as identity primary key,
  par uuid references auth.users(id) on delete set null,
  cible uuid references auth.users(id) on delete set null,
  prenom text not null,
  le timestamptz not null default now()
);
-- Essais ratés : codes d'ami et mots de passe.
create table if not exists public.essais (cle text not null, le timestamptz not null default now());
create index if not exists essais_cle on public.essais (cle, le);

do $$ declare t text; begin
  foreach t in array array['amis_moi','amis_jours','amis_codes','amis_liens','amis_bloques','amis_bravos','amis_signalements','essais'] loop
    execute format('alter table public.%I enable row level security', t); -- aucune policy : seules les fonctions y accèdent
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Compte connecté, jamais anonyme.
create or replace function public.amis_uid() returns uuid language plpgsql stable set search_path = public, auth as $$
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then raise exception 'non_connecte'; end if;
  return auth.uid();
end $$;
create or replace function public.amis_nb(p uuid) returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from amis_liens where etat = 'ami' and p in (a, b);
$$;
create or replace function public.amis_oui(p uuid, q uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from amis_liens where a = least(p, q) and b = greatest(p, q) and etat = 'ami');
$$;

-- Met à jour ce que les amis voient. Seul p_rejoindre inscrit quelqu'un : une mise à jour automatique ne réinscrit jamais après un départ.
-- p_jours : {"2026-12-24": 1, …}
create or replace function public.amis_publier(p_prenom text, p_objectif int, p_jours jsonb, p_rejoindre boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := amis_uid(); nom text := regexp_replace(trim(p_prenom), '\s+', ' ', 'g');
begin
  if nom = '' or char_length(nom) > 20 or nom ~ '[0-9@:/\\<>_.#*]' then raise exception 'prenom'; end if;
  perform pg_advisory_xact_lock(hashtext(u::text));
  if not p_rejoindre and not exists (select 1 from amis_moi where user_id = u) then raise exception 'pas_inscrit'; end if;
  insert into amis_moi values (u, nom, least(14, greatest(1, p_objectif)))
    on conflict (user_id) do update set prenom = excluded.prenom, objectif = excluded.objectif;
  delete from amis_jours where user_id = u;
  insert into amis_jours select u, k::date, least(5, greatest(1, v::int)) from jsonb_each_text(coalesce(p_jours, '{}')) as x(k, v)
    where k::date between current_date - 45 and current_date + 1;
end $$;

-- Mon code, valable 7 jours. p_neuf : remplace l'ancien, qui cesse de marcher.
create or replace function public.amis_code(p_neuf boolean default false) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := amis_uid(); r amis_codes; c text; abc text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; x bytea;
begin
  if not exists (select 1 from amis_moi where user_id = u) then raise exception 'pas_inscrit'; end if;
  select * into r from amis_codes where user_id = u;
  if r.code is null or p_neuf or r.fin < now() + interval '1 day' then
    loop
      x := gen_random_bytes(6); c := '';
      for i in 0..5 loop c := c || substr(abc, get_byte(x, i) % 31 + 1, 1); end loop;
      exit when not exists (select 1 from amis_codes where code = c);
    end loop;
    insert into amis_codes values (u, c, now() + interval '7 days')
      on conflict (user_id) do update set code = excluded.code, fin = excluded.fin returning * into r;
  end if;
  return json_build_object('code', r.code, 'fin', r.fin);
end $$;

-- Entre le code d'un ami : lui envoie une demande. Renvoie {"ok": prénom} ou {"non": raison}.
create or replace function public.amis_demander(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := amis_uid(); q uuid; nom text; l amis_liens; k text := 'code:' || u;
begin
  if not exists (select 1 from amis_moi where user_id = u) then raise exception 'pas_inscrit'; end if;
  perform pg_advisory_xact_lock(hashtext(k));
  delete from essais where le < now() - interval '1 day';
  if (select count(*) from essais where cle = k and le > now() - interval '1 hour') >= 10 then return json_build_object('non', 'trop'); end if;
  select c.user_id, m.prenom into q, nom from amis_codes c join amis_moi m using (user_id)
    where c.code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) and c.fin > now();
  if q = u then return json_build_object('non', 'moi'); end if;
  -- Bloqué : même réponse qu'un code inconnu.
  if q is null or exists (select 1 from amis_bloques where (par = q and cible = u) or (par = u and cible = q)) then
    insert into essais (cle) values (k); return json_build_object('non', 'inconnu');
  end if;
  select * into l from amis_liens where a = least(u, q) and b = greatest(u, q);
  if l.etat = 'ami' then return json_build_object('non', 'deja'); end if;
  if amis_nb(u) >= 5 then return json_build_object('non', 'plein'); end if;
  if amis_nb(q) >= 5 then return json_build_object('non', 'plein_lui'); end if;
  if l.par = q then update amis_liens set etat = 'ami' where a = l.a and b = l.b; return json_build_object('ok', nom, 'ami', true); end if;
  insert into amis_liens (a, b, par) values (least(u, q), greatest(u, q), u) on conflict do nothing;
  return json_build_object('ok', nom, 'ami', false);
end $$;

create or replace function public.amis_repondre(p_qui uuid, p_oui boolean) returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := amis_uid(); v_a uuid := least(u, p_qui); v_b uuid := greatest(u, p_qui);
begin
  -- même verrou pour les deux comptes, dans le même ordre : la limite de cinq tient même en simultané
  perform pg_advisory_xact_lock(hashtext(v_a::text)); perform pg_advisory_xact_lock(hashtext(v_b::text));
  if not p_oui then delete from amis_liens where a = v_a and b = v_b and etat = 'demande' and par = p_qui; return json_build_object('ok', true); end if;
  if amis_nb(u) >= 5 then return json_build_object('non', 'plein'); end if;
  if amis_nb(p_qui) >= 5 then return json_build_object('non', 'plein_lui'); end if;
  update amis_liens set etat = 'ami' where a = v_a and b = v_b and etat = 'demande' and par = p_qui;
  return json_build_object('ok', found);
end $$;

-- Retire un ami, ou annule une demande envoyée.
create or replace function public.amis_retirer(p_qui uuid) returns void language plpgsql security definer set search_path = public as $$
declare u uuid := amis_uid();
begin
  delete from amis_liens where a = least(u, p_qui) and b = greatest(u, p_qui);
  delete from amis_bravos where (de = u and a = p_qui) or (de = p_qui and a = u);
end $$;

-- Bloque quelqu'un qui est ami ou en demande. p_signaler : garde aussi une trace pour l'équipe.
create or replace function public.amis_bloquer(p_qui uuid, p_signaler boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := amis_uid(); nom text;
begin
  select m.prenom into nom from amis_moi m join amis_liens l on l.a = least(u, p_qui) and l.b = greatest(u, p_qui) where m.user_id = p_qui;
  if nom is null then return; end if;
  insert into amis_bloques values (u, p_qui, nom) on conflict do nothing;
  if p_signaler then insert into amis_signalements (par, cible, prenom) values (u, p_qui, nom); end if;
  perform amis_retirer(p_qui);
end $$;
create or replace function public.amis_debloquer(p_qui uuid) returns void language plpgsql security definer set search_path = public as $$
begin delete from amis_bloques where par = amis_uid() and cible = p_qui; end $$;

-- Un encouragement par ami et par jour.
create or replace function public.amis_encourager(p_qui uuid) returns void language plpgsql security definer set search_path = public as $$
declare u uuid := amis_uid();
begin
  if not amis_oui(u, p_qui) then return; end if;
  insert into amis_bravos (de, a) values (u, p_qui) on conflict do nothing;
end $$;
create or replace function public.amis_vu() returns void language plpgsql security definer set search_path = public as $$
begin
  update amis_bravos set vu = true where a = amis_uid() and not vu;
  delete from amis_bravos where jour < current_date - 14;
end $$;

-- Tout ce que la page Amis affiche.
create or replace function public.amis_tableau() returns json language plpgsql security definer set search_path = public as $$
declare u uuid := amis_uid();
begin
  if not exists (select 1 from amis_moi where user_id = u) then return json_build_object('inscrit', false); end if;
  return json_build_object('inscrit', true, 'prenom', (select prenom from amis_moi where user_id = u),
    'amis', coalesce((select json_agg(json_build_object('id', m.user_id, 'prenom', m.prenom, 'objectif', m.objectif,
        'jours', coalesce((select json_object_agg(j.jour, j.n) from amis_jours j where j.user_id = m.user_id), '{}'::json),
        'encourage', exists (select 1 from amis_bravos v where v.de = u and v.a = m.user_id and v.jour = current_date)) order by m.prenom, m.user_id)
      from amis_liens l join amis_moi m on m.user_id = case when l.a = u then l.b else l.a end where u in (l.a, l.b) and l.etat = 'ami'), '[]'::json),
    'demandes', coalesce((select json_agg(json_build_object('id', m.user_id, 'prenom', m.prenom)) from amis_liens l join amis_moi m on m.user_id = l.par
      where u in (l.a, l.b) and l.etat = 'demande' and l.par <> u), '[]'::json),
    'envoyees', coalesce((select json_agg(json_build_object('id', m.user_id, 'prenom', m.prenom)) from amis_liens l join amis_moi m on m.user_id = case when l.a = u then l.b else l.a end
      where l.par = u and l.etat = 'demande'), '[]'::json),
    'bravos', coalesce((select json_agg(distinct m.prenom) from amis_bravos v join amis_moi m on m.user_id = v.de where v.a = u and not v.vu), '[]'::json),
    'bloques', coalesce((select json_agg(json_build_object('id', cible, 'prenom', prenom)) from amis_bloques where par = u), '[]'::json));
end $$;

-- Quitte la course : tout est effacé, sauf les personnes bloquées.
create or replace function public.amis_quitter() returns void language plpgsql security definer set search_path = public as $$
begin delete from amis_moi where user_id = amis_uid(); end $$;

-- Connexion par nom d'utilisateur : l'e-mail n'est rendu que si le mot de passe est le bon (8 erreurs par quart d'heure au plus).
create or replace function public.login_check(p_login text, p_password text) returns text
language plpgsql security definer set search_path = public, auth, extensions as $$
declare k text := 'login:' || lower(trim(p_login)); mail text; hash text;
begin
  perform pg_advisory_xact_lock(hashtext(k));
  if (select count(*) from essais where cle = k and le > now() - interval '15 minutes') >= 8 then return 'trop'; end if;
  select u.email::text, u.encrypted_password into mail, hash from auth.users u join public.profiles p on p.user_id = u.id where p.username = lower(trim(p_login));
  if coalesce(hash, '') <> '' and extensions.crypt(p_password, hash) = hash then return mail; end if;
  insert into essais (cle) values (k); return null;
end $$;
-- L'ancienne fonction donnait l'e-mail de n'importe quel nom d'utilisateur, sans mot de passe.
drop function if exists public.login_email(text);

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname like 'amis\_%' or p.proname = 'login_check') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname = 'login_check' then execute format('grant execute on function %s to anon, authenticated', f.sig);
    elsif f.proname not in ('amis_uid', 'amis_nb', 'amis_oui') then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
