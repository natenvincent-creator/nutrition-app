import type { Food, MealEntry, ScanItem } from '../types';

type Portioned = Pick<Food, 'portions' | 'liquid' | 'kcal'>;

/** Portion proposée d'office : la première qui se mange en une fois. Jamais le paquet entier de 300 g de biscuits. */
export function basePortion(f: Portioned): { label?: string; grams: number } {
  const ok = f.portions?.find((p) => (p.grams * f.kcal) / 100 <= 600 && p.grams <= (f.liquid ? 500 : 350));
  return ok ?? { grams: f.liquid ? 200 : f.kcal >= 350 ? 50 : 100 };
}

/** « 1 pot, 150 g » ; « 2 verres, 400 ml » ; sans portion connue, juste la quantité. */
export function portionText(f: Portioned, grams: number): string {
  const q = `${Math.round(grams)} ${f.liquid ? 'ml' : 'g'}`, count = (g: number) => Math.round((grams / g) * 2) / 2;
  const base = basePortion(f), all = [...(base.label ? [{ label: base.label, grams: base.grams }] : []), ...(f.portions ?? [])];
  const fits = all.filter((x) => count(x.grams) >= 0.5 && Math.abs(count(x.grams) * x.grams - grams) <= x.grams * 0.02);
  const p = fits.find((x) => count(x.grams) === 1) ?? fits[0]; // « 1 paquet » plutôt que « 12 portions »
  if (!p) return q;
  const n = count(p.grams), label = p.label.replace(/\s*\(.*\)$/, '');
  const plural = n >= 2 ? label.replace(/^(\S*[^\sxs])(?=\s|$)/, '$1s') : label;
  return `${n === 0.5 ? '½' : String(n).replace('.', ',')} ${plural}, ${q}`;
}

/** Quantité habituelle d'un produit : la dernière notée, sinon une portion raisonnable. */
export function usualGrams(f: Food, meals: Pick<MealEntry, 'foodId' | 'grams' | 'date'>[]): number {
  for (let i = meals.length - 1; i >= 0; i--) if (meals[i].foodId === f.id && meals[i].grams > 0) return meals[i].grams;
  return basePortion(f).grams;
}

/** L'étagère : les derniers scannés, ou les mieux notés d'abord (les produits sans note à la fin). */
export const shelf = (xs: ScanItem[], by: 'recent' | 'best') =>
  [...xs].sort((a, b) => (by === 'best' ? (b.a.score ?? -1) - (a.a.score ?? -1) : 0) || b.at - a.at);

/** Texte tapé dans la page Scan : un numéro de code-barres ou un nom de produit. */
export function readQuery(t: string): { code: string } | { query: string } | null {
  const x = t.trim(), d = x.replace(/[\s-]/g, '');
  if (/^\d{8,14}$/.test(d)) return { code: d };
  return x.length > 1 && !/^\d+$/.test(d) ? { query: x } : null;
}
