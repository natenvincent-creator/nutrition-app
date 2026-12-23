import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import { Live, live } from './live';
import { adjustRest, startRest, stopRest } from './kit';
import { SessionAction, onSessionAction, sessionNative, stopSession, updateSession } from './session';
import { cancel, ensurePermission, inSeconds } from '../services/notify';

/**
 * Séance sur l'écran verrouillé : une notification persistante montre l'exercice, la série à faire et la fin du repos.
 * Deux boutons : « Série faite » (valide la série et lance le repos) et « Passer le repos ».
 * Elle se met à jour à chaque changement de la séance et disparaît à la fin.
 */
const ID = 'holmos-live';
const CAT = 'holmos-live';
let ready = false, last = '', started = false;

async function setup() {
  if (ready) return true;
  if (!(await ensurePermission())) return false;
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('live', { name: 'Séance en cours', importance: Notifications.AndroidImportance.LOW, sound: null, vibrationPattern: null, showBadge: false });
    await Notifications.setNotificationCategoryAsync(CAT, [
      { identifier: 'done', buttonTitle: 'Série faite', options: { opensAppToForeground: false } },
      { identifier: 'skip', buttonTitle: 'Passer le repos', options: { opensAppToForeground: false } },
    ]);
    ready = true;
  } catch { return false; }
  return true;
}

function text(l: Live) {
  const it = l.items[l.idx];
  const i = it ? it.sets.findIndex((x) => !x.done) : -1;
  const done = l.items.reduce((t, x) => t + x.sets.filter((s) => s.done).length, 0), all = l.items.reduce((t, x) => t + x.sets.length, 0);
  const rest = l.restEnd && l.restEnd > Date.now() ? ` · repos jusqu'à ${new Date(l.restEnd).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : '';
  const title = it ? `${it.name}${i >= 0 ? ` · série ${i + 1}/${it.sets.length}` : ' · terminé'}` : l.title;
  const body = it && i >= 0 ? `${it.sets[i].kg ? `${String(it.sets[i].kg).replace('.', ',')} kg × ` : ''}${it.sets[i].reps} reps${rest}` : `${done}/${all} séries${rest}`;
  return { title, body: `${body} · ${Math.floor((Date.now() - l.startedAt) / 60000)} min`, key: title + body };
}

async function show(l: Live) {
  if (!(await setup())) return;
  const t = text(l);
  if (t.key === last) return;
  last = t.key;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: { title: t.title, body: t.body, sticky: true, autoDismiss: false, categoryIdentifier: CAT, data: { live: true }, ...(Platform.OS === 'android' ? { priority: 'low' as any } : {}) },
      trigger: Platform.OS === 'android' ? { channelId: 'live' } as any : null,
    });
  } catch {}
}
const hide = () => { last = ''; Notifications.dismissNotificationAsync(ID).catch(() => {}); };

/** Valide la série en cours depuis la notification (même logique que la page, sans les records). */
function doneFromNotif() {
  const l = live.get(); const it = l?.items[l.idx]; if (!l || !it) return;
  const i = it.sets.findIndex((x) => !x.done); if (i < 0) return;
  live.set((x) => ({ ...x, items: x.items.map((y, k) => (k === x.idx ? { ...y, sets: y.sets.map((s, j) => (j === i ? { ...s, done: true } : s)) } : y)) }));
  const after = live.get()!; const cur = after.items[after.idx];
  if (cur.sets.every((s) => s.done)) {
    const nxt = after.items.findIndex((y) => y.sets.some((s) => !s.done));
    if (nxt >= 0) live.set((x) => ({ ...x, idx: nxt }));
  }
  if (after.items.some((y) => y.sets.some((s) => !s.done))) startRest(it.restSec, it.exerciseId);
}

/** À appeler une fois au démarrage : suit la séance et répond aux boutons de la notification. */
export function startLiveNotif() {
  if (started || Platform.OS === 'web') return; started = true;
  try {
    Notifications.addNotificationResponseReceivedListener((r) => {
      if (r.notification.request.identifier !== ID) return;
      if (r.actionIdentifier === 'done') doneFromNotif();
      else if (r.actionIdentifier === 'skip') live.set((x) => ({ ...x, restEnd: null }));
    });
  } catch {}
  if (sessionNative) { startNativeSession(); watchAway(); return; }
  let tick: ReturnType<typeof setInterval> | null = null;
  const sync = () => {
    const l = live.get();
    if (!l) { hide(); if (tick) { clearInterval(tick); tick = null; } return; }
    show(l);
    // le temps écoulé avance à la minute : on rafraîchit sans réveiller l'écran (canal silencieux)
    if (!tick) tick = setInterval(() => { const x = live.get(); if (x) show(x); }, 60000);
  };
  live.subscribe(sync);
  sync();
  watchAway();
}

/** Nouvel APK : le service de séance montre l'exercice et le chrono, et sonne lui-même à la fin du repos. */
function startNativeSession() {
  Notifications.dismissNotificationAsync(ID).catch(() => {}); // reste d'une version précédente
  let key = '', on = false;
  const sync = () => {
    const l = live.get();
    if (!l) { if (on) stopSession(); on = false; key = ''; return; }
    const it = l.items[l.idx], i = it ? it.sets.findIndex((x) => !x.done) : -1, set = it && i >= 0 ? it.sets[i] : null;
    const what = it ? `${it.name}${set ? ` · série ${i + 1}/${it.sets.length}` : ''}` : l.title;
    const aim = set ? (set.unit === 's' ? `${set.reps} s` : `${set.kg ? `${String(set.kg).replace('.', ',')} kg × ` : ''}${set.reps} reps`) : '';
    const resting = !!l.restEnd && l.restEnd > Date.now(), timer = l.restKind === 'timer';
    const info = {
      title: resting ? (timer ? it?.name ?? 'Minuteur' : 'Repos') : what,
      body: resting ? (timer ? 'En cours' : `Ensuite : ${what}${aim ? ` · ${aim}` : ''}`) : aim || l.title,
      startMs: l.startedAt, endMs: resting ? l.restEnd! : 0,
      endTitle: timer ? 'Temps écoulé' : 'Repos terminé', endBody: `${what}${aim ? ` · ${aim}` : ''}`,
      canDone: !!set && set.unit !== 's',
    };
    const k = JSON.stringify(info);
    if (k === key) return;
    key = k;
    if (!on) { on = true; ensurePermission().then(() => { if (live.get()) updateSession(info); if (key !== k) { key = ''; sync(); } }); } else updateSession(info);
  };
  const act: Record<SessionAction, () => void> = {
    done: doneFromNotif, skip: stopRest, plus: () => adjustRest(30),
    // hors de l'app, les minuteurs JavaScript sont en pause : c'est le service qui annonce la fin du repos
    end: () => { if (AppState.currentState !== 'active') live.set((x) => ({ ...x, restEnd: null })); },
  };
  onSessionAction((a) => { if (live.get()) act[a]?.(); });
  live.subscribe(sync);
  sync();
}

function watchAway() {
  // Mode focus doux : si on quitte Holmos pendant une séance (hors repos, qui a déjà son alarme),
  // un rappel arrive 20 s plus tard ; il est annulé si on revient avant.
  let away: string | null = null;
  AppState.addEventListener('change', (st) => {
    const l = live.get();
    if (st === 'active') { cancel(away); away = null; return; }
    if (st !== 'background' || !l || away) return;
    const resting = !!l.restEnd && l.restEnd > Date.now();
    const it = l.items[l.idx];
    const delay = resting ? Math.max(20, (l.restEnd! - Date.now()) / 1000 + 45) : 20;
    inSeconds('Ta séance t\'attend', it ? `Reviens sur ${it.name} : la série suivante est prête.` : 'Reviens dans Holmos pour continuer.', delay).then((id) => {
      if (AppState.currentState === 'active') cancel(id); else away = id;
    });
  });
}
