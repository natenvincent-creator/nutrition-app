-- Règles de confidentialité des amis, jouées sur une base vide : psql -v ON_ERROR_STOP=1 -f tests/sql/amis.sql
\set QUIET on
insert into auth.users select ('00000000-0000-0000-0000-00000000000'||i)::uuid, 'u'||i||'@test.fr', extensions.crypt('secret'||i, extensions.gen_salt('bf',4)), jsonb_build_object('username','user'||i) from generate_series(1,8) i;
create function pg_temp.as_(i int) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000'||i,false); end $$;
create function pg_temp.ok(b boolean, m text) returns void language plpgsql as $$ begin if b is not true then raise exception 'ECHEC : %', m; end if; raise notice 'ok  %', m; end $$;
create function pg_temp.id(i int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-00000000000'||i)::uuid $$;
create temp table codes(i int, c text); grant all on codes to authenticated, anon;
set role authenticated;
do $$ begin for i in 1..8 loop perform pg_temp.as_(i); perform amis_publier('Ami '||chr(64+i), 4, jsonb_build_object(current_date::text, 1, (current_date-60)::text, 1), true); insert into codes values (i, amis_code()->>'code'); end loop; end $$;
-- tables fermées
do $$ declare t text; begin foreach t in array array['amis_moi','amis_jours','amis_codes','amis_liens','amis_bloques','amis_bravos','amis_signalements','essais'] loop
  begin execute 'select 1 from '||t; raise exception 'ECHEC : % lisible', t; exception when insufficient_privilege then null; end; end loop; perform pg_temp.ok(true,'aucune table lisible'); end $$;
do $$ begin perform amis_nb(pg_temp.id(1)); raise exception 'ECHEC : amis_nb'; exception when insufficient_privilege then perform pg_temp.ok(true,'fonctions internes fermées'); end $$;
-- demande puis accord
select pg_temp.as_(1); select pg_temp.ok(amis_demander((select lower(substr(c,1,3))||' '||substr(c,4) from codes where i=2))->>'ok' = 'Ami B', 'code accepté avec espace et minuscules');
select pg_temp.ok(json_array_length(amis_tableau()->'amis')=0 and json_array_length(amis_tableau()->'envoyees')=1, 'demandeur ne voit rien avant accord');
select amis_encourager(pg_temp.id(2)); select amis_repondre(pg_temp.id(2), true);
select pg_temp.ok(json_array_length(amis_tableau()->'amis')=0, 'on ne peut pas accepter sa propre demande');
select pg_temp.as_(2); select pg_temp.ok(json_array_length(amis_tableau()->'bravos')=0, 'pas d''encouragement avant accord');
select pg_temp.ok(amis_tableau()->'demandes'->0->>'prenom'='Ami A','demande reçue'); select amis_repondre(pg_temp.id(1), true);
select pg_temp.ok((select count(*) from json_object_keys(amis_tableau()->'amis'->0->'jours'))=1, 'ami visible, jours de plus de 45 jours exclus');
select pg_temp.ok(amis_tableau()::text !~ 'test\.fr', 'jamais d''e-mail'); select amis_encourager(pg_temp.id(1)); select amis_encourager(pg_temp.id(1));
select pg_temp.as_(3); select pg_temp.ok(json_array_length(amis_tableau()->'amis')=0, 'un inconnu ne voit rien');
select pg_temp.as_(1); select pg_temp.ok(amis_tableau()->>'bravos'='["Ami B"]','encouragement reçu'); select amis_vu(); select pg_temp.ok(amis_tableau()->>'bravos'='[]','encouragement vu');
select pg_temp.ok(amis_demander((select c from codes where i=1))->>'non'='moi','pas son propre code'); select pg_temp.ok(amis_demander((select c from codes where i=2))->>'non'='deja','déjà ami');
-- cinq amis au plus
do $$ begin for k in 3..6 loop perform pg_temp.as_(1); perform amis_demander((select c from codes where i=k)); perform pg_temp.as_(k); perform amis_repondre(pg_temp.id(1), true); end loop; end $$;
select pg_temp.as_(1); select pg_temp.ok(json_array_length(amis_tableau()->'amis')=5 and amis_demander((select c from codes where i=7))->>'non'='plein','cinq amis au plus');
select pg_temp.as_(7); select pg_temp.ok(amis_demander((select c from codes where i=1))->>'non'='plein_lui','cinq amis au plus, côté invité');
-- bloquer, signaler
select pg_temp.as_(1); select amis_bloquer(pg_temp.id(2), true); select pg_temp.ok(json_array_length(amis_tableau()->'amis')=4 and amis_tableau()->'bloques'->0->>'prenom'='Ami B','bloqué et retiré');
select pg_temp.as_(2); select pg_temp.ok(json_array_length(amis_tableau()->'amis')=0 and amis_demander((select c from codes where i=1))->>'non'='inconnu','le bloqué ne sait rien');
select amis_bloquer(pg_temp.id(8), true); select pg_temp.ok(json_array_length(amis_tableau()->'bloques')=0,'on ne bloque que ses contacts');
-- essais de codes limités
do $$ declare r text; begin perform pg_temp.as_(8); for k in 1..11 loop r := amis_demander('ZZZZZZ')->>'non'; end loop; perform pg_temp.ok(r='trop','essais de codes limités'); end $$;
-- prénoms, anonymes, départ
do $$ begin perform amis_publier('site.com', 4, '{}', true); raise exception 'ECHEC'; exception when others then perform pg_temp.ok(sqlerrm='prenom','prénom sans lien ni chiffre'); end $$;
select set_config('request.jwt.claims','{"is_anonymous":true}',false); do $$ begin perform amis_tableau(); raise exception 'ECHEC'; exception when others then perform pg_temp.ok(sqlerrm='non_connecte','compte anonyme refusé'); end $$; select set_config('request.jwt.claims','',false);
select pg_temp.as_(3); select amis_quitter(); select pg_temp.ok(amis_tableau()->>'inscrit'='false','départ'); do $$ begin perform amis_publier('Ami C', 4, '{}'); raise exception 'ECHEC'; exception when others then perform pg_temp.ok(sqlerrm='pas_inscrit','pas de réinscription automatique'); end $$; select pg_temp.as_(1); select pg_temp.ok(json_array_length(amis_tableau()->'amis')=3,'le départ efface le lien');
-- connexion par nom d'utilisateur
set role anon;
do $$ begin perform amis_tableau(); raise exception 'ECHEC'; exception when insufficient_privilege then perform pg_temp.ok(true,'visiteur refusé'); end $$;
select pg_temp.ok(login_check('User1','secret1')='u1@test.fr','bon mot de passe'); select pg_temp.ok(login_check('user1','x') is null and login_check('personne','x') is null,'mauvais mot de passe : rien');
select pg_temp.ok(to_regprocedure('public.login_email(text)') is null,'ancienne fonction retirée');
do $$ declare r text; begin for k in 1..9 loop r := login_check('user2','x'); end loop; perform pg_temp.ok(r='trop','mots de passe : essais limités'); end $$;
reset role; delete from auth.users where id=pg_temp.id(1); select pg_temp.ok(not exists(select 1 from amis_liens where pg_temp.id(1) in (a,b)) and not exists(select 1 from amis_moi where user_id=pg_temp.id(1)),'suppression du compte : tout part');
