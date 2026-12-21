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

/** Mots de bruit retirés pour comparer deux noms (on garde « cru » et « cuit », qui changent vraiment les valeurs). */
const NOISE = /\b(prepare|preemballe[es]?|appertise[es]?|en conserve|conserve|sans sel ajoute|pasteurise[es]?|bio|rayon frais|standard|moyenne?|aliment moyen|a la coupe|emballe[es]?|en boite|en vrac|libre service|marque nationale|marque de distributeur|premier prix|sans additif|artisanal[es]?|industriel[les]*|maison|surgele[es]?|egoutte[es]?)\b/g;
const core = (n: string) => norm(n.replace(/\([^)]*\)/g, ' ')).replace(NOISE, ' ').replace(/\s+/g, ' ').trim();
const close = (a: Food, b: Food) => Math.abs(a.kcal - b.kcal) <= Math.max(8, 0.05 * Math.max(a.kcal, b.kcal)) && Math.abs(a.protein - b.protein) <= 1 && Math.abs(a.carbs - b.carbs) <= 2 && Math.abs(a.fat - b.fat) <= 1;
/** Retire les doublons et quasi-doublons (même nom épuré ET mêmes valeurs) ; l'ordre de la liste fixe qui est gardé (base locale d'abord). */
export function dedupeFoods(list: Food[]): Food[] {
  const seen = new Map<string, Food[]>();
  return list.filter((f) => {
    const k = core(f.name), g = seen.get(k);
    if (g?.some((x) => close(x, f))) return false;
    (g ?? seen.set(k, []).get(k)!).push(f);
    return true;
  });
}

const build = () => {
  index = dedupeFoods([...FOODS, ...extraFoods(), ...CHAIN_FOODS, ...ciqualFoods(), ...cached]).map((f) => ({ f, n: norm(f.name), w: words(f.name) }));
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
