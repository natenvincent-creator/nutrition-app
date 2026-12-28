import { Food } from '../types';
import { foodCategory } from '../foodIcons';
import { unitsFor } from './portions';

/** « Échange malin » : un aliment du même type, aux mêmes calories, avec plus de protéines (ou moins de sucres) pour ton objectif. */
export interface Swap { food: Food; grams: number; kcal: number; protein: number; dProtein: number; dSugar: number | null; label: string }

const norm = (t: string) => t.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Aliments exotiques ou peu courants : jamais proposés comme échange. */
const ODD = /grenouille|cabillaud|lump|tripes?|abats?|foie|langue|cervelle|rognon|insecte|escargot|cheval|lapin|gibier|canard|oie\b|\bpate\b|surimi|caviar|saumon fume/;
/** Un échange parle de nourriture que l'on connaît. */
const sensible = (_a: Food, b: Food) => !ODD.test(norm(b.name)) && b.name.length <= 38;
const round = (g: number) => (g >= 60 ? Math.round(g / 5) * 5 : Math.max(1, Math.round(g)));

export function smartSwap(food: Food, grams: number, pool: Food[]): Swap | null {
  const cat = foodCategory(food.name);
  if (cat === 'defaut' || cat === 'plat' || food.kcal < 20 || grams <= 0) return null;
  const kcal = (food.kcal * grams) / 100, protein = (food.protein * grams) / 100;
  const sugar = food.micros?.sugar != null ? (food.micros.sugar * grams) / 100 : null;
  let best: { s: Swap; score: number } | null = null;
  for (const f of pool) {
    if (f.id === food.id || f.name === food.name || f.kcal < 20 || foodCategory(f.name) !== cat || !sensible(food, f)) continue;
    const g = round((kcal / f.kcal) * 100);
    if (g < grams * 0.5 || g > grams * 2) continue;
    const p = (f.protein * g) / 100, dP = p - protein;
    const sg = f.micros?.sugar != null ? (f.micros.sugar * g) / 100 : null, dS = sg != null && sugar != null ? sg - sugar : null;
    if (dP < 4 || p < protein * 1.25) continue;
    const score = dP - (dS != null && dS > 0 ? dS * 0.5 : 0) + (f.source === 'ciqual' ? 1 : 0);
    if (!best || score > best.score) {
      const un = unitsFor(f)[0];
      const label = un && un.grams > 0 && un.label !== 'portion' && Math.abs(g / un.grams - Math.round(g / un.grams * 2) / 2) < 0.15 ? `${String(Math.round((g / un.grams) * 2) / 2).replace('.', ',')} ${g / un.grams > 1 ? un.plural : un.label}` : `${g} g`;
      best = { score, s: { food: f, grams: g, kcal: Math.round((f.kcal * g) / 100), protein: Math.round(p), dProtein: Math.round(dP), dSugar: dS != null ? Math.round(dS) : null, label } };
    }
  }
  return best ? best.s : null;
}
