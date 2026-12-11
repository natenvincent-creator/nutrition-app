import * as SecureStore from 'expo-secure-store';
/** La clé API Claude de l'utilisateur vit uniquement dans le trousseau sécurisé de l'appareil (jamais dans le code ni AsyncStorage). */
const KEY = 'claude_api_key';
export const getApiKey = () => SecureStore.getItemAsync(KEY);
export const setApiKey = (k: string) => (k ? SecureStore.setItemAsync(KEY, k.trim()) : SecureStore.deleteItemAsync(KEY));
