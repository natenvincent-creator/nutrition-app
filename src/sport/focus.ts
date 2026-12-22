import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * Mode focus et chrono natif (module « HolmosFocus », à partir de l'APK qui l'embarque).
 * Sur une version plus ancienne de l'app, tout est sans effet et `focusAvailable` vaut false.
 */
interface Native { pin(): boolean; unpin(): boolean; isPinned(): boolean; chrono(endMs: number, title: string, body: string): boolean; clearChrono(): boolean }
const N = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('HolmosFocus') : null;

export const focusAvailable = !!N;
export const pinScreen = () => { try { return !!N?.pin(); } catch { return false; } };
export const unpinScreen = () => { try { N?.unpin(); } catch {} };
export const isPinned = () => { try { return !!N?.isPinned(); } catch { return false; } };
/** Compte à rebours du repos dans la barre de notifications. */
export const showChrono = (endMs: number, title: string, body: string) => { try { N?.chrono(endMs, title, body); } catch {} };
export const clearChrono = () => { try { N?.clearChrono(); } catch {} };
