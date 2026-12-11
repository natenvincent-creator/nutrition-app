import { vaultDel, vaultGet, vaultSet } from './vault';
/** La clé API Claude de l'utilisateur vit uniquement dans le trousseau sécurisé de l'appareil (jamais dans le code ni AsyncStorage). */
const KEY = 'claude_api_key';
export const getApiKey = () => vaultGet(KEY);
export const setApiKey = (k: string) => (k.trim() ? vaultSet(KEY, k.trim()) : vaultDel(KEY));
