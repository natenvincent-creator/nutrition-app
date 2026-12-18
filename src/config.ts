/** Projet Supabase de l'app (valeurs publiques : l'URL et la clé « anon » ne sont pas secrètes). La clé Claude, elle, reste sur le serveur. */
export const SUPABASE_URL = 'https://kqdcgylmmvbewwvztsaj.supabase.co';
export const SUPABASE_ANON = 'sb_publishable_Sz63VE8V8G9OsFKKFPm75w_hUisIIkL';
export const HAS_BACKEND = !!SUPABASE_URL && !!SUPABASE_ANON;
