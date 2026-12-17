import AsyncStorage from '@react-native-async-storage/async-storage';
import { Food } from '../types';
import { FOODS } from '../data/foods';
import { CHAIN_FOODS } from '../data/chains';
import { ciqualFoods } from '../data/ciqual';
import { extraFoods } from '../data/foodsExtra';

const KEY = 'holmos.foodcache.v1';
const MAX_CACHE = 3000;
let cached: Food[] = [];
let loaded: Promise<void> | null = null;
let index: { f: Food; n: string; w: string[] }[] | null = null;

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9% ]+/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'au', 'aux', 'a', 'et', 'en', 'd', 'l']);
const stem = (w: string) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);
const words = (s: string) => norm(s).split(' ').filter((w) => w && !STOP.has(w)).map(stem);

/** Charge les aliments déjà trouvés en ligne ou estimés par Olos (conservés sur le téléphone). */
export function loadFoodCache(): Promise<void> {
  loaded ??= AsyncStorage.getItem(KEY).then((v) => { if (v) cached = JSON.parse(v); index = null; }).catch(() => {});
  return loaded;
}
export async function rememberFoods(foods: Food[]) {
  await loadFoodCache();
  const ids = new Set(foods.map((f) => f.id));
  cached = [...foods, ...cached.filter((f) => !ids.has(f.id))].slice(0, MAX_CACHE);
  index = null;
  AsyncStorage.setItem(KEY, JSON.stringify(cached)).catch(() => {});
}
export const cachedFoods = () => cached;

const build = () => {
  index = [...FOODS, ...extraFoods(), ...CHAIN_FOODS, ...ciqualFoods(), ...cached].map((f) => ({ f, n: norm(f.name), w: words(f.name) }));
  return index;
};
export const allFoods = () => (index ?? build()).map((x) => x.f);

/** Recherche tolérante : accents, pluriels, mots dans le désordre ; classe les meilleurs résultats d'abord. */
export function searchFoods(query: string, limit = 60): Food[] {
  const qw = words(query);
  if (!qw.length) return [];
  const res: { f: Food; s: number }[] = [];
  for (const x of index ?? build()) {
    let s = 0, hit = 0;
    for (const t of qw) {
      if (x.w.includes(t)) { s += 3; hit++; } else if (x.w.some((w) => w.startsWith(t))) { s += 2; hit++; } else if (t.length > 2 && x.n.includes(t)) { s += 1; hit++; }
    }
    if (hit < qw.length) continue; // tous les mots doivent être trouvés
    s -= (x.w.length - qw.length) * 0.15;
    if (x.n === norm(query)) s += 5;
    if (x.n.startsWith(norm(query))) s += 1.5;
    if (x.f.source === 'ciqual') s += 0.2;
    res.push({ f: x.f, s });
  }
  return res.sort((a, b) => b.s - a.s).slice(0, limit).map((r) => r.f);
}
