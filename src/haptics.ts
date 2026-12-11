import * as Haptics from 'expo-haptics';
/** Haptique subtile : jamais bloquante, ignorée si indisponible. */
const safe = (f: () => Promise<void>) => { f().catch(() => {}); };
export const hTap = () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const hTick = () => safe(() => Haptics.selectionAsync());
export const hMed = () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
export const hSuccess = () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const hWarn = () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
