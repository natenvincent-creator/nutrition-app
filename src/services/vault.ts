import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
/** Trousseau sécurisé (iOS/Android). Sur le web (aperçu de développement seulement) : repli sur le stockage du navigateur. */
const web = Platform.OS === 'web';
export const vaultGet = (k: string) => (web ? AsyncStorage.getItem('vault:' + k) : SecureStore.getItemAsync(k));
export const vaultSet = (k: string, v: string) => (web ? AsyncStorage.setItem('vault:' + k, v) : SecureStore.setItemAsync(k, v));
export const vaultDel = (k: string) => (web ? AsyncStorage.removeItem('vault:' + k) : SecureStore.deleteItemAsync(k));
