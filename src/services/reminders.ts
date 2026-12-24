import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { uid, useStore } from '../store';
import { today } from '../lib/nutrition';
import { planReminders, Planned, RemindData, SentToday } from '../lib/reminders';
import { alert } from '../kit';
import { ensurePermission } from './notify';

const KEY = 'rappels_du_jour', HANDLED = 'rappels_traites';
/** Boutons sous le rappel. Ils ouvrent l'app : si Android l'a fermée, un bouton « silencieux » ne ferait rien. */
async function categories() {
  const open = { opensAppToForeground: true };
  await Notifications.setNotificationCategoryAsync('rappel-repas', [{ identifier: 'log', buttonTitle: 'Noter ce repas', options: open }, { identifier: 'other', buttonTitle: 'Autre chose', options: open }]);
  await Notifications.setNotificationCategoryAsync('rappel-idee', [{ identifier: 'log', buttonTitle: 'Noter', options: open }, { identifier: 'other', buttonTitle: 'Autre idée', options: open }]);
}
let catReady: Promise<unknown> | null = null;
let queue: Promise<unknown> = Promise.resolve(); // une seule replanification à la fois

/** Ce qui est parti aujourd'hui = ce qui était prévu et dont l'heure est passée. */
async function readSent(): Promise<SentToday> {
  const date = today();
  try {
    const p: { date: string; key: Planned['key']; at: number }[] = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
    return { date, keys: [...new Set(p.filter((x) => x.date === date && x.at <= Date.now()).map((x) => x.key))] };
  } catch { return { date, keys: [] }; }
}

async function reschedule(plan: (sent: SentToday) => Planned[], done: (d: RemindData) => boolean) {
  if (!(await ensurePermission())) return;
  await (catReady ??= categories().catch(() => { catReady = null; }));
  const old = JSON.parse((await AsyncStorage.getItem(KEY).catch(() => null)) ?? '[]') as { date: string; key: string; at: number }[];
  const list = plan(await readSent());
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((x) => x.content.data?.remind).map((x) => Notifications.cancelScheduledNotificationAsync(x.identifier).catch(() => {})));
  for (const p of list) {
    const cat = !p.data.entries?.length ? undefined : p.key === 'lunch' || p.key === 'dinner' ? 'rappel-repas' : 'rappel-idee';
    await Notifications.scheduleNotificationAsync({ identifier: p.id, content: { title: p.title, body: p.body, data: p.data, ...(cat ? { categoryIdentifier: cat } : {}) }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at } }).catch(() => {});
  }
  const past = old.filter((x) => x.date === today() && x.at <= Date.now());
  await AsyncStorage.setItem(KEY, JSON.stringify([...past, ...list.map((p) => ({ date: p.data.date, key: p.key, at: +p.at }))])).catch(() => {});
  // Repas noté entre-temps : son rappel déjà affiché disparaît.
  const shown = await Notifications.getPresentedNotificationsAsync().catch(() => []);
  shown.forEach((x) => { const d = x.request.content.data as RemindData | undefined; if (d?.remind && done(d)) Notifications.dismissNotificationAsync(x.request.identifier).catch(() => {}); });
}

/** Rappels d'Olos : replanifiés quand tes données changent, et réponse aux boutons. */
export function useReminders(nav: { isReady(): boolean; navigate: (...a: any[]) => void }) {
  const st = useStore();
  const { ready, meals, slots, sessions, programs, profile, workouts, settings } = st;
  const ref = useRef(st); ref.current = st;

  useEffect(() => {
    if (Platform.OS === 'web' || !ready || !settings.onboarded) return;
    const t = setTimeout(() => {
      queue = queue.then(() => reschedule((sent) => {
        const s = ref.current, now = new Date(), d = today();
        const burned = s.workouts.filter((w) => w.date === d).reduce((a, w) => a + w.kcal, 0) + s.sessions.filter((x) => x.date === d).reduce((a, x) => a + x.kcal, 0);
        return planReminders({ now, meals: s.meals, slots: s.slots, sessions: s.sessions, programs: s.programs, profile: s.profile, burned, settings: s.settings, sent });
      }, (d) => (d.key === 'lunch' || d.key === 'dinner') && ref.current.meals.some((m) => m.date === d.date && m.meal === d.key))).catch(() => {});
    }, 1500); // après l'animation d'ajout, et une seule fois pour plusieurs aliments
    return () => clearTimeout(t);
  }, [ready, settings.onboarded, settings.remind, settings.dayEdits, settings.adaptiveTargets, JSON.stringify(settings.notifications), meals, slots, sessions, programs, workouts, profile]);

  useEffect(() => {
    if (Platform.OS === 'web' || !ready) return;
    let alive = true;
    const go = (tries: number, ...a: any[]) => { if (!alive) return; if (nav.isReady()) nav.navigate(...a); else if (tries) setTimeout(() => go(tries - 1, ...a), 300); };
    const onResponse = async (r: Notifications.NotificationResponse | null) => {
      const d = r?.notification.request.content.data as RemindData | undefined;
      if (!r || !d?.remind) return;
      const id = r.notification.request.identifier, mark = `${id}:${r.actionIdentifier}`;
      if (busy.has(mark)) return; busy.add(mark);
      const seen: string[] = JSON.parse((await AsyncStorage.getItem(HANDLED).catch(() => null)) ?? '[]');
      if (seen.includes(mark)) return; // Android redonne la dernière réponse à chaque démarrage
      await AsyncStorage.setItem(HANDLED, JSON.stringify([...seen, mark].slice(-30))).catch(() => {});
      Notifications.dismissNotificationAsync(id).catch(() => {});
      const s = ref.current;
      if (r.actionIdentifier === 'log' && d.entries?.length) {
        go(40, 'Tabs', { screen: 'Journal' });
        const isMeal = d.key === 'lunch' || d.key === 'dinner';
        if (isMeal && s.meals.some((m) => m.date === d.date && m.meal === d.slotId)) return alert('Déjà noté', 'Ce repas contient déjà des aliments : rien n\'a été ajouté.');
        const added = d.entries.map((e) => ({ ...e, id: uid(), date: d.date }));
        s.setMeals((p) => [...p, ...added]);
        const kcal = Math.round(added.reduce((a, e) => a + e.kcal, 0));
        return alert('C\'est noté', `${added.map((e) => e.name).join(', ')} : ${kcal.toLocaleString('fr-FR')} kcal${d.date === today() ? '' : ', ajoutées au jour du rappel'}.`, [
          { text: 'Annuler l\'ajout', style: 'destructive', onPress: () => ref.current.setMeals((p) => p.filter((m) => !added.some((e) => e.id === m.id))) }, { text: 'Parfait' }]);
      }
      if (d.key === 'lunch' || d.key === 'dinner' || r.actionIdentifier === 'other') return go(40, 'Ajouter', { meal: d.slotId, date: d.date });
      if (d.key === 'morning' && d.date === today()) return go(40, 'Matin');
      go(40, 'Tabs', { screen: 'Accueil' });
    };
    const sub = Notifications.addNotificationResponseReceivedListener((r) => { onResponse(r).catch(() => {}); });
    Notifications.getLastNotificationResponseAsync().then((r) => onResponse(r)).catch(() => {});
    return () => { alive = false; sub.remove(); };
  }, [ready]);
}
const busy = new Set<string>();
