import type { Macros, MealEntry } from '../types';
import { MICROS, scale, sum, sumMicros } from './nutrition';

/** Une ligne de « Dans ta journée » : ce qui est déjà mangé, ce que la portion ajoute, et la cible du jour. */
export interface DayLine { key: 'kcal' | 'protein' | 'sugar'; label: string; unit: string; eaten: number; add: number; target: number; /** vrai : pour les sucres, plus c'est haut, pire c'est */ limit?: boolean; /** sucres inconnus pour certains repas déjà mangés */ atLeast?: boolean }
export interface DayImpact { lines: DayLine[]; kcalLeft: number; verdict: { text: string; tone: 'ok' | 'warn' | 'bad' } }

/**
 * Ce que ce produit, à cette quantité, fait à la journée : calories et protéines par rapport à la cible, sucres par rapport au plafond.
 * Un sucre non renseigné sur un repas déjà mangé n'est jamais compté 0 (d'où `atLeast`).
 */
export function dayImpact(food: Macros & { micros?: MealEntry['micros'] }, grams: number, meals: Pick<MealEntry, 'kcal' | 'protein' | 'carbs' | 'fat' | 'micros'>[], target: Macros, per100Sugars?: number): DayImpact {
  const eaten = sum(meals), add = scale(food, grams);
  const sugEaten = sumMicros(meals.map((m) => m.micros)).sugar ?? 0, sugKnown = per100Sugars != null || food.micros?.sugar != null;
  const sugAdd = sugKnown ? Math.round(((per100Sugars ?? food.micros!.sugar!) * grams) / 100 * 10) / 10 : 0;
  const lines: DayLine[] = [
    { key: 'kcal', label: 'Calories', unit: 'kcal', eaten: eaten.kcal, add: add.kcal, target: target.kcal },
    { key: 'protein', label: 'Protéines', unit: 'g', eaten: Math.round(eaten.protein), add: add.protein, target: target.protein },
  ];
  if (sugKnown) lines.push({ key: 'sugar', label: 'Sucres', unit: 'g', eaten: Math.round(sugEaten), add: sugAdd, target: MICROS.sugar.target, limit: true, atLeast: meals.some((m) => m.kcal > 0 && m.micros?.sugar == null) });
  const kcalLeft = Math.round(target.kcal - eaten.kcal - add.kcal);
  const sug = lines.find((l) => l.key === 'sugar');
  let verdict: DayImpact['verdict'];
  if (sug && sug.eaten + sug.add > sug.target) verdict = { text: `Avec ça, tu dépasses ton plafond de sucres du jour (${sug.target} g).`, tone: 'bad' };
  else if (kcalLeft < 0) verdict = { text: `Ça dépasse ta cible de ${Math.abs(kcalLeft).toLocaleString('fr-FR')} kcal aujourd'hui.`, tone: 'warn' };
  else if (sug && sug.add >= sug.target * 0.25) verdict = { text: `Cette quantité prend déjà ${Math.round((sug.add / sug.target) * 100)} % de ton plafond de sucres.`, tone: 'warn' };
  else verdict = { text: `Ça tient dans ta journée : il te resterait ${kcalLeft.toLocaleString('fr-FR')} kcal.`, tone: 'ok' };
  return { lines, kcalLeft, verdict };
}

/** Points forts et à surveiller d'un produit, les plus importants d'abord : jamais plus de `n` au total, au moins un point fort si il y en a. */
export function glance<T extends { level: 'good' | 'ok' | 'bad' | 'warn' }>(pos: T[], neg: T[], n = 4): { good: boolean; p: T }[] {
  const bad = [...neg].sort((a, b) => +(b.level === 'bad') - +(a.level === 'bad'));
  const nb = Math.min(bad.length, Math.max(1, n - Math.min(pos.length, 1)));
  const out = [...bad.slice(0, nb).map((p) => ({ good: false, p })), ...pos.slice(0, n - nb).map((p) => ({ good: true, p }))];
  return out.slice(0, n);
}

/** Ce qu'il te manque : protéines restantes avant ce produit, et part que la portion en couvre. null si la cible est déjà atteinte. */
export function missing(imp: DayImpact): { left: number; covers: number; pct: number } | null {
  const p = imp.lines.find((l) => l.key === 'protein');
  if (!p) return null;
  const left = Math.round(p.target - p.eaten);
  if (left <= 0 || p.add <= 0) return null;
  return { left, covers: Math.round(p.add * 10) / 10, pct: Math.min(100, Math.round((p.add / left) * 100)) };
}

type Alt = { kcal: number; protein: number; micros?: { sugar?: number } };
/** Pourquoi une alternative est meilleure POUR TOI, en une ligne (selon ton objectif), ou null si rien de net. Valeurs pour 100 g. */
export function altReason(a: Alt & { sugars?: number }, b: Alt & { sugars?: number }, goal: 'gain' | 'keep' | 'loss'): string | null {
  const dp = Math.round(b.protein - a.protein), dk = Math.round(a.kcal - b.kcal), ds = a.sugars != null && b.sugars != null ? Math.round(a.sugars - b.sugars) : 0;
  const prot = dp >= 3 ? `${dp} g de protéines en plus pour 100 g` : null;
  const light = dk >= 40 && b.kcal <= a.kcal * 0.8 ? `${dk} kcal en moins pour 100 g` : null;
  const sug = ds >= 5 ? `${ds} g de sucres en moins pour 100 g` : null;
  return (goal === 'loss' ? light ?? prot ?? sug : goal === 'gain' ? prot ?? sug ?? null : prot ?? sug ?? light) ?? null;
}
