import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { DayActivity, Walk } from '../services/health';
import { Profile, WorkoutEntry } from '../types';

/**
 * La Marche : les pas et les marches détectés par le téléphone (Santé Connect).
 * Pour ne rien compter deux fois, la marche « normale » d'une journée est déjà dans le niveau d'activité du profil :
 * seuls les pas AU-DESSUS de cette base ajoutent des calories à l'objectif.
 */

/** Pas quotidiens déjà inclus dans le niveau d'activité (sédentaire … très actif). */
export function baselineSteps(activity: number) {
  return activity <= 1.25 ? 4000 : activity <= 1.45 ? 6500 : activity <= 1.6 ? 9000 : 11000;
}
/** Calories nettes d'un pas (au-delà de la dépense au repos) : ~0,00045 kcal par kg de poids. */
export const kcalPerStep = (kg: number) => 0.00045 * kg;

/** Calories ajoutées à l'objectif du jour par les pas en plus. */
export function extraKcal(steps: number, p: Profile) {
  return Math.round(Math.max(0, steps - baselineSteps(p.activity)) * kcalPerStep(p.weightKg));
}

/** Dépense nette d'une marche (MET selon la cadence), pour l'information affichée. */
export function walkKcal(w: Walk, kg: number) {
  const min = Math.max(1, (w.end - w.start) / 60000), cad = w.steps / min;
  const met = cad < 95 ? 3 : cad < 110 ? 3.5 : cad < 125 ? 4.3 : 5;
  return Math.round((met - 1) * kg * (min / 60));
}
export const walkMinutes = (w: Walk) => Math.round((w.end - w.start) / 60000);

/** Entrée « Marche » d'un jour dans les activités : c'est elle qui ajoute les calories partout dans l'app. */
export function walkEntry(d: DayActivity, p: Profile): WorkoutEntry | null {
  const kcal = extraKcal(d.steps, p);
  if (!kcal) return null;
  return { id: `walk-${d.date}`, date: d.date, exerciseId: 'walk', name: 'Marche (pas en plus)', minutes: d.walks.reduce((t, w) => t + walkMinutes(w), 0), kcal };
}

/** Remplace les entrées « Marche » des jours lus par les nouvelles valeurs. */
export function mergeWalks(workouts: WorkoutEntry[], days: DayActivity[], p: Profile) {
  const dates = new Set(days.map((d) => d.date));
  const kept = workouts.filter((w) => !(w.id.startsWith('walk-') && dates.has(w.date)));
  const fresh = days.map((d) => walkEntry(d, p)).filter(Boolean) as WorkoutEntry[];
  const same = fresh.length === workouts.filter((w) => w.id.startsWith('walk-') && dates.has(w.date)).length
    && fresh.every((f) => workouts.some((w) => w.id === f.id && w.kcal === f.kcal && w.minutes === f.minutes));
  return same ? null : [...kept, ...fresh];
}

// ───── Dernière lecture, gardée sur le téléphone et partagée par les écrans ─────
const KEY = 'health_activity';
let state: { at: number; days: DayActivity[] } | null = null;
const subs = new Set<() => void>();
AsyncStorage.getItem(KEY).then((v) => { if (v && !state) { state = JSON.parse(v); subs.forEach((f) => f()); } }).catch(() => {});
export function setActivity(days: DayActivity[]) {
  state = { at: Date.now(), days };
  subs.forEach((f) => f());
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}
export function useActivity() {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state, () => state);
}
