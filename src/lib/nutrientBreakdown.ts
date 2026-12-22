import { MealEntry, MealSlot, MicroKey } from '../types';
import { MICROS } from './nutrition';
import { NutrientKey, NUTRIENTS } from './nutrientInfo';

export interface Source { id: string; name: string; meal: string; amount: number }
export interface Breakdown {
  total: number;
  sources: Source[];
  /** Aliments de la journée sans donnée pour ce nutriment (jamais comptés comme zéro). */
  unknown: MealEntry[];
  /** Part des aliments notés qui ont une donnée, de 0 à 1. */
  coverage: number;
}
export type Status = 'none' | 'sparse' | 'reached' | 'almost' | 'low' | 'ongoing' | 'ok' | 'near' | 'over';

const round = (v: number) => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10);

export function breakdown(todays: MealEntry[], key: NutrientKey, slots: MealSlot[]): Breakdown {
  const slotName = (id: string) => slots.find((s) => s.id === id)?.name ?? 'Repas';
  const sources: Source[] = [], unknown: MealEntry[] = [];
  let total = 0;
  for (const m of todays) {
    const v = key === 'protein' || key === 'carbs' || key === 'fat' ? m[key] : m.micros?.[key as MicroKey];
    if (v == null) { unknown.push(m); continue; }
    total += v;
    if (v > 0) sources.push({ id: m.id, name: m.name, meal: slotName(m.meal), amount: v });
  }
  sources.sort((a, b) => b.amount - a.amount);
  return { total: round(total), sources, unknown, coverage: todays.length ? (todays.length - unknown.length) / todays.length : 1 };
}

/** Cible d'un nutriment (macros : objectif du jour ; micros : repère de l'app). */
export const targetOf = (key: NutrientKey, macroTarget: { protein: number; carbs: number; fat: number }) =>
  key === 'protein' || key === 'carbs' || key === 'fat' ? macroTarget[key] : MICROS[key as MicroKey].target;

/**
 * État d'un nutriment. `pace` = part de la journée en calories déjà mangée : tant que la journée
 * est peu avancée, on ne dit pas « à compléter » (ce serait faux dès le matin).
 */
export function statusOf(key: NutrientKey, b: Breakdown, target: number, pace: number, mealCount: number): Status {
  if (!mealCount) return 'none';
  if (b.coverage < 0.5) return 'sparse';
  const r = target ? b.total / target : 0;
  if (NUTRIENTS[key].limit) return r > 1 ? 'over' : r >= 0.8 ? 'near' : 'ok';
  if (r >= 1) return 'reached';
  if (pace < 0.5) return 'ongoing';
  return r >= 0.8 ? 'almost' : 'low';
}
export const STATUS_LABEL: Record<Status, string> = { none: '', sparse: 'Peu de données', reached: 'Atteint', almost: 'Presque', low: 'À compléter', ongoing: 'En cours', ok: 'OK', near: 'Limite proche', over: 'Dépassé' };
