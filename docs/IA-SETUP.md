# Mettre en route l'IA sans clé pour les utilisateurs

1. Créer un projet sur supabase.com (gratuit).
2. SQL Editor : coller le contenu de `docs/supabase.sql` puis Run.
3. Authentication > Providers > Email : désactiver « Confirm email » (inscription immédiate).
4. Déployer la fonction `supabase/functions/ai` et enregistrer le secret `ANTHROPIC_API_KEY` (Edge Functions > Secrets, depuis le tableau de bord, jamais dans le chat).
5. Renseigner `SUPABASE_URL` et `SUPABASE_ANON` (valeurs publiques) dans `src/config.ts`.

Tant que `src/config.ts` est vide, l'app garde le mode « clé personnelle » (Profil > Clé API).
Modèles : Haiku par défaut, Sonnet pour les photos de plats. Quotas par jour : voir `LIMIT_TEXT` / `LIMIT_PHOTO` dans la fonction.
