import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

try { Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) }); } catch {} // Expo Go : dégradation propre

let asked = false;
export async function ensurePermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'Holmos', importance: Notifications.AndroidImportance.DEFAULT });
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    if (asked) return false; asked = true;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch { return false; }
}
/** Notification dans `seconds` s. Retourne l'id pour pouvoir l'annuler. */
export async function inSeconds(title: string, body: string, seconds: number): Promise<string | null> {
  if (!(await ensurePermission())) return null;
  try { return await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, Math.round(seconds)) } }); } catch { return null; }
}
/** Notification quotidienne récurrente à HH:MM. */
export async function dailyAt(title: string, body: string, hour: number, minute: number): Promise<string | null> {
  if (!(await ensurePermission())) return null;
  try { return await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute } }); } catch { return null; }
}
/** Notification hebdomadaire : weekday 1 = dimanche … 7 = samedi (convention Expo). */
export async function weeklyAt(title: string, body: string, weekday: number, hour: number, minute: number): Promise<string | null> {
  if (!(await ensurePermission())) return null;
  try { return await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour, minute } }); } catch { return null; }
}
export const cancel = (id: string | null) => { if (id) Notifications.cancelScheduledNotificationAsync(id).catch(() => {}); };
export const cancelAll = () => Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
