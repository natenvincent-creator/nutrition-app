import { MealEntry } from '../types';
import { describeQty, foodById, qtyFromGrams, unitsFor } from './portions';
import { sum } from './nutrition';
import { isDryDrink } from './foodSearch';

/** Aliments habituels d'un repas : on retient la quantité médiane de tes ajouts passés, pas une portion standard. */
export interface Habit { key: string; name: string; label: string; grams: number; kcal: number; count: number; entry: Omit<MealEntry, 'id' | 'date'> }

const keyOf = (m: MealEntry) => m.foodId ?? m.name.toLowerCase();
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };

/** Libellé naturel (« 2 œufs », « 150 g ») d'une quantité. */
export function qtyLabel(m: Pick<MealEntry, 'foodId' | 'name' | 'grams'>): string {
  const f = m.foodId ? foodById(m.foodId) : undefined;
  const un = f ? unitsFor(f)[0] : undefined;
  if (f && un && un.grams > 0 && un.label !== 'portion' && m.grams >= un.grams * 0.5) { const q = qtyFromGrams(m.grams, un); if (Math.abs(q * un.grams - m.grams) / m.grams < 0.12) return describeQty(q, un); }
  return `${Math.round(m.grams)} g`;
}

/** Repas où l'on mange le même genre de choses : jamais de riz-poulet proposé au petit-déjeuner. */
const KIN: Record<string, string[]> = { breakfast: ['snack'], snack: ['breakfast'], lunch: ['dinner'], dinner: ['lunch'] };

/** Les plus fréquents pour ce repas (au moins 2 ajouts), complétés par ceux du repas le plus proche. */
export function habitsFor(meals: MealEntry[], slotId: string, limit = 5, skip: Set<string> = new Set()): Habit[] {
  const build = (src: MealEntry[]) => {
    const by = new Map<string, MealEntry[]>();
    src.forEach((m) => { const k = keyOf(m); by.set(k, [...(by.get(k) ?? []), m]); });
    return [...by.entries()].filter(([, l]) => l.length >= 2 && !skip.has(l[0].name.toLowerCase()) && !(isDryDrink(l[0].name) && median(l.map((x) => x.grams)) >= 30)).sort((a, b) => b[1].length - a[1].length).slice(0, limit).map(([k, l]) => {
      const med = median(l.map((x) => x.grams));
      const pick = l.reduce((best, x) => (Math.abs(x.grams - med) < Math.abs(best.grams - med) ? x : best), l[0]);
      const { id, date, ...entry } = pick;
      return { key: k, name: pick.name, label: qtyLabel(pick), grams: pick.grams, kcal: Math.round(pick.kcal), count: l.length, entry } as Habit;
    });
  };
  const here = build(meals.filter((m) => m.meal === slotId));
  return here.length >= 3 ? here : [...here, ...build(meals.filter((m) => !KIN[slotId] || KIN[slotId].includes(m.meal))).filter((h) => !here.some((x) => x.key === h.key))].slice(0, limit);
}

/** Repas habituel : le même ensemble d'aliments pris au moins 2 jours à ce créneau. On propose la dernière version. */
export function habitualMeal(meals: MealEntry[], slotId: string, day: string): { items: MealEntry[]; kcal: number; protein: number } | null {
  const byDay = new Map<string, MealEntry[]>();
  meals.filter((m) => m.meal === slotId && m.date !== day).forEach((m) => byDay.set(m.date, [...(byDay.get(m.date) ?? []), m]));
  const sets = new Map<string, string[]>();
  for (const [d, l] of byDay) { if (l.length < 2) continue; const k = l.map(keyOf).sort().join('|'); sets.set(k, [...(sets.get(k) ?? []), d]); }
  let best: string[] | null = null;
  for (const ds of sets.values()) if (ds.length >= 2 && (!best || ds.length > best.length || (ds.length === best.length && ds.sort().pop()! > best.sort().pop()!))) best = ds;
  if (!best) return null;
  const items = byDay.get([...best].sort().pop()!)!;
  const t = sum(items);
  return { items, kcal: Math.round(t.kcal), protein: Math.round(t.protein) };
}

/** Pas du − / + après un ajout rapide : une unité (œuf, tranche) ou 5 % du poids. */
export function stepFor(m: Pick<MealEntry, 'foodId' | 'grams'>): number {
  const f = m.foodId ? foodById(m.foodId) : undefined; const un = f ? unitsFor(f)[0] : undefined;
  if (un && un.grams > 0 && un.grams <= 80) return un.grams;
  return m.grams < 100 ? 5 : m.grams < 300 ? 10 : 25;
}
