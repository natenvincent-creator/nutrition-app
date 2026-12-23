import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Portion, Swaps } from '../lib/cuisine';
import { cancel, restAlarm } from '../services/notify';

/** Recette en cours : gardée sur le téléphone, on retrouve son étape et ses minuteurs même après avoir fermé l'app. */
export interface CookTimer { id: string; step: number; label: string; end: number; total: number; nid?: string | null }
export interface Cook { dish: string; parts: number; portion: Portion; swaps: Swaps; /** 0 : mise en place, 1…n : étapes, n + 1 : à table */ step: number; meal: string; date: string; at: number; ready?: string[]; timers: CookTimer[] }

const KEY = 'holmos.cooking.v1', MAX_AGE = 12 * 3600e3;
let cur: Cook | null = null;
const subs = new Set<() => void>();
const emit = () => { subs.forEach((f) => f()); (cur ? AsyncStorage.setItem(KEY, JSON.stringify(cur)) : AsyncStorage.removeItem(KEY)).catch(() => {}); };
let touched = false;
AsyncStorage.getItem(KEY).then((v) => {
  if (!v || touched) return;
  const x = JSON.parse(v) as Cook; if (Date.now() - x.at > MAX_AGE) { AsyncStorage.removeItem(KEY).catch(() => {}); return; }
  cur = x; subs.forEach((f) => f());
}).catch(() => {});
export const cook = {
  get: () => cur,
  set(u: Cook | null | ((x: Cook) => Cook)) { touched = true; cur = typeof u === 'function' ? (cur ? u(cur) : null) : u; emit(); },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
export const useCook = () => useSyncExternalStore(cook.subscribe, cook.get, cook.get);

const patch = (id: string, f: (t: CookTimer) => CookTimer | null) => cook.set((x) => ({ ...x, timers: x.timers.map((t) => (t.id === id ? f(t) : t)).filter(Boolean) as CookTimer[] }));
/** Notification à l'heure exacte : elle sonne même si l'app est fermée. */
const arm = (id: string, label: string, end: number) => { restAlarm('C\'est l\'heure', label, end).then((nid) => { if (cur?.timers.some((t) => t.id === id && t.end === end)) patch(id, (t) => ({ ...t, nid })); else cancel(nid); }); };
export function startTimer(step: number, label: string, sec: number) {
  const id = `${step}-${Date.now()}`, end = Date.now() + sec * 1000;
  cook.set((x) => ({ ...x, timers: [...x.timers.filter((t) => t.step !== step), { id, step, label, end, total: sec }] })); arm(id, label, end);
}
export function addTime(id: string, sec: number) {
  const t = cur?.timers.find((x) => x.id === id); if (!t) return;
  cancel(t.nid ?? null); const end = Math.max(Date.now(), t.end) + sec * 1000;
  patch(id, (x) => ({ ...x, end, total: Math.max(x.total, Math.round((end - Date.now()) / 1000)), nid: null })); arm(id, t.label, end);
}
export function stopTimer(id: string, silent = true) { const t = cur?.timers.find((x) => x.id === id); if (t && silent) cancel(t.nid ?? null); patch(id, () => null); }
export function endCook() { cur?.timers.forEach((t) => cancel(t.nid ?? null)); cook.set(null); }
export const mmss = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
