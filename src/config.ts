/** Projet Supabase de l'app (valeurs publiques : l'URL et la clé « anon » ne sont pas secrètes). La clé Claude, elle, reste sur le serveur. */
export const SUPABASE_URL = '';
export const SUPABASE_ANON = '';
export const HAS_BACKEND = !!SUPABASE_URL && !!SUPABASE_ANON;
