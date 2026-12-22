import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * Détection du sommeil sans montre (module natif « HolmosSleep », APK récent).
 * Au réveil, on relit l'historique d'écran de la nuit : la plus longue plage d'écran éteint (les courts coups d'œil au
 * téléphone la nuit sont ignorés) donne une estimation du coucher et du réveil, que l'utilisateur valide ou corrige.
 * Sans le module (ancienne version) ou sans l'accès, tout est sans effet.
 */
interface Native { hasAccess(): boolean; openAccessSettings(): boolean; screenEvents(sinceMs: number): number[] }
const N = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('HolmosSleep') : null;

export const sleepDetectAvailable = !!N;
export const sleepAccess = () => { try { return !!N?.hasAccess(); } catch { return false; } };
export const openSleepAccess = () => { try { N?.openAccessSettings(); } catch {} };

export interface NightGuess { date: string; bed: number; wake: number; confidence: 'bonne' | 'moyenne' }
const MIN = 60000;
const mod = (d: Date) => d.getHours() * 60 + d.getMinutes();
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Pur : événements [t, 1 allumé | 0 éteint, …] → plages d'écran éteint fusionnées → meilleure nuit. */
export function guessNight(flat: number[], now = Date.now()): NightGuess | null {
  const ev: { t: number; on: boolean }[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) ev.push({ t: flat[i], on: flat[i + 1] === 1 });
  const off: { a: number; b: number }[] = [];
  let start: number | null = null;
  for (const e of ev) {
    if (!e.on && start == null) start = e.t;
    else if (e.on && start != null) { off.push({ a: start, b: e.t }); start = null; }
  }
  if (start != null) off.push({ a: start, b: now });
  // Un coup d'œil de moins de 25 min au téléphone ne coupe pas la nuit.
  const merged: { a: number; b: number }[] = [];
  for (const o of off) { const l = merged[merged.length - 1]; if (l && o.a - l.b < 25 * MIN) l.b = o.b; else merged.push({ ...o }); }
  const ref = new Date(now), noonToday = new Date(ref); noonToday.setHours(12, 0, 0, 0);
  const lo = noonToday.getTime() - 18 * 60 * MIN, hi = noonToday.getTime() + 2 * 60 * MIN; // du 18 h d'hier à 14 h
  const cand = merged.filter((m) => m.a >= lo && m.a <= hi && m.b - m.a >= 3 * 60 * MIN && m.b <= now + MIN).sort((x, y) => (y.b - y.a) - (x.b - x.a))[0];
  if (!cand) return null;
  const bed = new Date(cand.a + 10 * MIN), wake = new Date(cand.b - 3 * MIN); // ~10 min pour s'endormir
  const hours = (cand.b - cand.a) / (60 * MIN);
  return { date: ymd(new Date(cand.b)), bed: mod(bed), wake: mod(wake), confidence: hours >= 5 && hours <= 11 ? 'bonne' : 'moyenne' };
}

/** Estimation de la dernière nuit, ou null (pas d'accès, pas de module, nuit introuvable). */
export function detectLastNight(): NightGuess | null {
  if (!N || !sleepAccess()) return null;
  try { return guessNight(N.screenEvents(Date.now() - 36 * 60 * 60000)); } catch { return null; }
}
