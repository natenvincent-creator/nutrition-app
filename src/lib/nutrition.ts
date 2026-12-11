import { Macros, MicroKey, Micros, Profile, Session } from '../types';

/** Mifflin-St Jeor (kcal/jour au repos). */
export const bmr = (p: Profile) =>
  10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);

export const tdee = (p: Profile) => bmr(p) * p.activity;

/** ~7700 kcal par kg ; +0.5 kg/sem ≈ +550 kcal/j (plafonné, plage visée 400-550). */
export const surplus = (p: Profile) => Math.round((p.gainKgPerWeek * 7700) / 7);

/** Objectif du jour : TDEE + surplus + calories brûlées par le sport du jour. */
export function dailyTargets(p: Profile, workoutKcal = 0): Macros {
  const kcal = Math.round(tdee(p) + surplus(p) + workoutKcal);
  const protein = Math.round(p.weightKg * 2);          // 2 g/kg
  const fat = Math.round((kcal * 0.25) / 9);           // 25 % des kcal
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat };
}

/** Calories brûlées = MET × poids(kg) × durée(h). */
export const workoutKcal = (met: number, weightKg: number, minutes: number) =>
  Math.round(met * weightKg * (minutes / 60));

export const scale = (per100: Macros, grams: number): Macros => {
  const f = grams / 100;
  const r = (n: number) => Math.round(n * f * 10) / 10;
  return { kcal: Math.round(per100.kcal * f), protein: r(per100.protein), carbs: r(per100.carbs), fat: r(per100.fat) };
};

export const sum = (xs: Macros[]): Macros =>
  xs.reduce((a, x) => ({ kcal: a.kcal + x.kcal, protein: a.protein + x.protein, carbs: a.carbs + x.carbs, fat: a.fat + x.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 });

export const today = () => new Date().toISOString().slice(0, 10);

/** Micronutriments suivis dès la V1 : libellé, unité, cible journalière indicative (adulte, apports de référence). */
export const MICROS: Record<MicroKey, { label: string; unit: string; target: number }> = {
  fiber: { label: 'Fibres', unit: 'g', target: 30 }, sugar: { label: 'Sucres', unit: 'g', target: 90 },
  sodium: { label: 'Sodium', unit: 'mg', target: 2300 }, calcium: { label: 'Calcium', unit: 'mg', target: 1000 },
  iron: { label: 'Fer', unit: 'mg', target: 11 }, magnesium: { label: 'Magnésium', unit: 'mg', target: 400 },
  zinc: { label: 'Zinc', unit: 'mg', target: 11 }, potassium: { label: 'Potassium', unit: 'mg', target: 3500 },
  vitD: { label: 'Vitamine D', unit: 'µg', target: 15 }, b12: { label: 'Vitamine B12', unit: 'µg', target: 4 },
};
export const scaleMicros = (m: Micros | undefined, grams: number): Micros | undefined =>
  m && (Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.round((v as number) * grams) / 100])) as Micros);
export const sumMicros = (xs: (Micros | undefined)[]): Micros => {
  const o: Micros = {};
  xs.forEach((m) => m && (Object.keys(m) as MicroKey[]).forEach((k) => { o[k] = (o[k] ?? 0) + (m[k] ?? 0); }));
  return o;
};
/** Estimation 1RM (Epley) pour suivre la progression d'un exercice. */
export const e1rm = (weightKg: number, reps: number) => Math.round(weightKg * (1 + reps / 30));
export const volume = (s: Session) => s.exercises.reduce((a, e) => a + e.sets.reduce((b, x) => b + x.reps * x.weightKg, 0), 0);

/** Pas du curseur de grammes proportionnel à la portion : 200 g -> 10 g, 50 g -> 2 g (~5 %). */
export const gramStep = (portionGrams: number) => Math.max(1, Math.round(portionGrams * 0.05 / (portionGrams < 100 ? 1 : 5)) * (portionGrams < 100 ? 1 : 5) || 1);
export const AUTO_ADD_CONFIDENCE = 0.8;
/** Courbe de tendance du poids (moyenne mobile exponentielle). */
export const trend = (weights: number[], alpha = 0.3) => weights.reduce<number[]>((a, w) => [...a, a.length ? a[a.length - 1] + alpha * (w - a[a.length - 1]) : w], []);
/** Proposition hebdo d'objectif calorique : vise +0,5 kg/sem d'après la tendance (à valider par l'utilisateur). */
export const proposeKcal = (current: number, trendDeltaKgPerWeek: number, goalKgPerWeek: number) =>
  Math.round(current + ((goalKgPerWeek - trendDeltaKgPerWeek) * 7700) / 7);
