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
/** Notification de séance dans `seconds` s (gardée quand les rappels du jour sont replanifiés). Retourne l'id pour pouvoir l'annuler. */
export async function inSeconds(title: string, body: string, seconds: number): Promise<string | null> {
  if (!(await ensurePermission())) return null;
  try { return await Notifications.scheduleNotificationAsync({ content: { title, body, data: { live: true } }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, Math.round(seconds)) } }); } catch { return null; }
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
/**
 * Fin de repos (ou de minuteur) en séance : canal dédié haute priorité (bannière, son, vibration, visible écran verrouillé),
 * planifiée à une heure précise. « alarmClock » est livrée à la seconde, même en économie d'énergie, dès que l'app a
 * l'autorisation d'alarme exacte (nouvel APK) ; sans elle, Android la livre au mieux.
 */
let restReady = false;
export async function restAlarm(title: string, body: string, at: number): Promise<string | null> {
  if (!(await ensurePermission())) return null;
  try {
    if (Platform.OS === 'android' && !restReady) {
      await Notifications.setNotificationChannelAsync('rest', {
        name: 'Fin du repos', description: 'Sonne quand ton temps de repos est terminé, même hors de l\'app.',
        importance: Notifications.AndroidImportance.MAX, sound: 'default', vibrationPattern: [0, 400, 200, 400, 200, 400], enableVibrate: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
      restReady = true;
    }
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default', priority: Notifications.AndroidNotificationPriority.MAX, vibrate: [0, 400, 200, 400, 200, 400], data: { rest: true } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: Math.max(Date.now() + 1000, at), channelId: 'rest', delivery: 'alarmClock' } as any,
    });
  } catch { return inSeconds(title, body, (at - Date.now()) / 1000); }
}
export const cancel = (id: string | null) => { if (id) Notifications.cancelScheduledNotificationAsync(id).catch(() => {}); };
/** Annule les rappels du jour, sans toucher à la séance en cours (fin de repos, « Ta séance t'attend ») ni aux rappels d'Olos (services/reminders). */
export async function cancelReminders() {
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(all.filter((n) => !n.content.data?.rest && !n.content.data?.live && !n.content.data?.remind).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {})));
  } catch {}
}
