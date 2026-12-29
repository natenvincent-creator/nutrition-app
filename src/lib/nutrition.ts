import { kindOf } from './goal';
import { Macros, MicroKey, Micros, Profile, Session } from '../types';

/** Mifflin-St Jeor (kcal/jour au repos). */
export const bmr = (p: Profile) =>
  10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);

export const tdee = (p: Profile) => bmr(p) * p.activity;

/** Écart voulu avec la dépense : ~7700 kcal par kg ; +0,5 kg/sem ≈ +550 kcal/j, −0,5 kg/sem ≈ −550 kcal/j, 0 en maintien. */
export const surplus = (p: Profile) => Math.round((p.gainKgPerWeek * 7700) / 7);

/** En perte, la cible ne descend jamais sous les besoins du corps au repos (ni sous 1 500 kcal pour un homme, 1 200 pour une femme). */
export const kcalFloor = (p: Profile) => (kindOf(p) === 'loss' ? Math.max(Math.round(bmr(p)), p.sex === 'male' ? 1500 : 1200) : 0);
const baseKcal = (p: Profile) => tdee(p) + surplus(p) + (p.kcalAdjust ?? 0);
/** Le rythme choisi demanderait de manger moins que ce plancher : la perte sera plus lente que prévu. */
export const floored = (p: Profile) => baseKcal(p) < kcalFloor(p);
/** Protéines : 2 g par kg ; 2,2 en perte pour garder le muscle, comptés au plus sur le poids d'un IMC de 27. */
export const proteinPerKg = (p: Profile) => (kindOf(p) === 'loss' ? 2.2 : 2);
const proteinKg = (p: Profile) => (kindOf(p) === 'loss' ? Math.min(p.weightKg, 27 * (p.heightCm / 100) ** 2) : p.weightKg);

/** Objectif du jour : dépense + écart voulu + calories brûlées par le sport du jour. */
export function dailyTargets(p: Profile, workoutKcal = 0): Macros {
  const kcal = Math.round(Math.max(baseKcal(p), kcalFloor(p)) + workoutKcal);
  const protein = Math.round(proteinKg(p) * proteinPerKg(p));
  const fat = Math.round((kcal * 0.3) / 9);            // 30 % des kcal (Anses : 35 à 40 % ; 30 % laisse les glucides hauts en prise de masse)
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

/** Date du jour dans le fuseau de l'appareil (et non en UTC : sinon « aujourd'hui » bascule à 1 h ou 2 h du matin). */
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Micronutriments suivis dès la V1 : libellé, unité, cible journalière indicative (adulte, apports de référence). */
export const MICROS: Record<MicroKey, { label: string; unit: string; target: number }> = {
  fiber: { label: 'Fibres', unit: 'g', target: 25 }, sugar: { label: 'Sucres', unit: 'g', target: 100 },
  sodium: { label: 'Sodium', unit: 'mg', target: 2000 }, calcium: { label: 'Calcium', unit: 'mg', target: 1000 },
  iron: { label: 'Fer', unit: 'mg', target: 11 }, magnesium: { label: 'Magnésium', unit: 'mg', target: 380 },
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
export const volume = (s: Session) => s.exercises.reduce((a, e) => a + e.sets.reduce((b, x) => b + (x.unit === 's' ? 0 : x.reps * x.weightKg), 0), 0);

/** Pas du curseur de grammes proportionnel à la portion : 200 g -> 10 g, 50 g -> 2 g (~5 %). */
export const gramStep = (g: number) => (g < 100 ? Math.max(1, Math.floor(g * 0.05)) : Math.max(5, Math.round((g * 0.05) / 5) * 5));
export const AUTO_ADD_CONFIDENCE = 0.8;
/** Courbe de tendance du poids (moyenne mobile exponentielle). */
export const trend = (weights: number[], alpha = 0.3) => weights.reduce<number[]>((a, w) => [...a, a.length ? a[a.length - 1] + alpha * (w - a[a.length - 1]) : w], []);
/** Proposition hebdo d'objectif calorique : vise +0,5 kg/sem d'après la tendance (à valider par l'utilisateur). */
export const proposeKcal = (current: number, trendDeltaKgPerWeek: number, goalKgPerWeek: number) =>
  Math.round(current + ((goalKgPerWeek - trendDeltaKgPerWeek) * 7700) / 7);

const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ');
const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'au', 'aux', 'en', 'et', 'a', 'cuit', 'cuite', 'cuits', 'cuites']);
/** Meilleure correspondance floue (chevauchement de mots) dans une liste d'aliments ; null si trop faible. */
export function matchFood<T extends { name: string }>(query: string, foods: T[]): T | null {
  const q = norm(query).split(/\s+/).filter((w) => w && !STOP.has(w));
  if (!q.length) return null;
  let best: T | null = null, bs = 0;
  for (const f of foods) {
    const w = norm(f.name).split(/\s+/).filter((x) => x && !STOP.has(x));
    const hit = q.filter((t) => w.some((x) => x === t || (t.length > 3 && (x.startsWith(t) || t.startsWith(x))))).length;
    const score = hit / Math.max(q.length, 1) - 0.05 * Math.abs(w.length - q.length);
    if (hit > 0 && score > bs) { bs = score; best = f; }
  }
  return bs >= 0.5 ? best : null;
}
/** Créneau de repas par défaut selon l'heure. */
export const slotForHour = (slots: { id: string }[], hour = new Date().getHours()) => {
  const want = hour < 11 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 18 ? 'snack' : 'dinner';
  return (slots.find((s) => s.id === want) ?? slots[0])?.id ?? want;
};

/** Construit une entrée de journal depuis un aliment (valeurs /100 g) et une quantité. */
export function entryFor(f: import('../types').Food, grams: number, meal: string, date = today()): Omit<import('../types').MealEntry, 'id'> {
  return { date, meal, name: f.name, grams, foodId: f.id, micros: scaleMicros(f.micros, grams), ...scale(f, grams) };
}

/** Analyse « 3x8@60 » (3 séries de 8 à 60 kg) ou « 60x8, 62.5x6 » (charge x reps, séparés par virgule/espace). */
export function parseSets(text: string): { reps: number; weightKg: number }[] {
  const t = text.trim().replace(/,/g, '.').replace(/×/g, 'x');
  const m = t.match(/^(\d+)\s*x\s*(\d+)\s*@\s*(\d+(?:\.\d+)?)$/i);
  if (m) return Array.from({ length: +m[1] }, () => ({ reps: +m[2], weightKg: +m[3] }));
  return t.split(/[\s;]+/).map((p) => p.match(/^(\d+(?:\.\d+)?)x(\d+)$/i)).filter(Boolean).map((r) => ({ weightKg: +(r as RegExpMatchArray)[1], reps: +(r as RegExpMatchArray)[2] }));
}
/** Repos conseillé (s) selon la charge de travail : lourd = plus long. */
export const restFor = (reps: number) => (reps <= 5 ? 180 : reps <= 8 ? 120 : reps <= 12 ? 90 : 60);
