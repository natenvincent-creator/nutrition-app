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

/** Mots de bruit retirés pour comparer deux noms (« cru » et « cuit » restent : ils changent les valeurs). */
const NOISE = /\b(prepare|preemballe[es]?|appertise[es]?|en conserve|conserve|sans sel ajoute|pasteurise[es]?|bio|rayon frais|standard|moyenne?|aliment moyen|a la coupe|emballe[es]?|en boite|en vrac|libre service|marque nationale|marque de distributeur|premier prix|sans additif|artisanal[es]?|industriel[les]*|maison|surgele[es]?|egoutte[es]?)\b/g;
const core = (n: string) => norm(n.replace(/\([^)]*\)/g, ' ')).replace(NOISE, ' ').replace(/\s+/g, ' ').trim();
const close = (a: Food, b: Food) => Math.abs(a.kcal - b.kcal) <= Math.max(8, 0.05 * Math.max(a.kcal, b.kcal)) && Math.abs(a.protein - b.protein) <= 1 && Math.abs(a.carbs - b.carbs) <= 2 && Math.abs(a.fat - b.fat) <= 1;
/** Retire les doublons et quasi-doublons (même nom épuré et mêmes valeurs). L'ordre de la liste fixe lequel reste : base locale d'abord. */
export function dedupeFoods(list: Food[]): Food[] {
  const seen = new Map<string, Food[]>();
  return list.filter((f) => {
    const k = core(f.name), g = seen.get(k);
    if (g?.some((x) => close(x, f))) return false;
    if (g) g.push(f); else seen.set(k, [f]);
    return true;
  });
}

/** Café moulu, thé en feuilles, poudre de chicorée ou lait en poudre : des aliments secs, pas la boisson qu'on boit (341 kcal/100 g contre 2). */
export const isDryDrink = (name: string) => /^(cafe|the|chicoree|tisane|infusion|lait)\b/.test(norm(name)) && /\b(moulu|poudre|soluble|feuille)/.test(norm(name));

/** Les aliments du quotidien (bases locales et chaînes), à l'opposé du détail de la table Ciqual. */
let everyday: Map<string, number> | null = null;
function everydayRank(f: Food): number {
  everyday ??= new Map([...CHAIN_FOODS.map((x) => [x.id, 0.2] as const), ...extraFoods().map((x) => [x.id, 0.6] as const), ...FOODS.map((x) => [x.id, 2] as const)]);
  return everyday.get(f.id) ?? -1;
}

/**
 * Sépare des résultats en « les plus courants » (quelques lignes) et le reste.
 * Passent devant : ce que tu as déjà noté, puis les aliments du quotidien. Un aliment cru passe après le cuit, sauf si tu écris « cru ».
 */
export function splitCommon(query: string, found: Food[], history: Map<string, number>, limit = 5): { top: Food[]; rest: Food[] } {
  const raw = /\bcru/.test(norm(query));
  const qw = words(query);
  const rank = (f: Food, i: number) => {
    // « oeuf » ne doit pas remonter « boeuf » : un courant doit avoir chaque mot tapé au début d'un des siens.
    const fw = words(f.name);
    if (!qw.every((t) => fw.some((w) => w.startsWith(t)))) return null;
    const n = history.get(f.id) ?? 0, base = everydayRank(f);
    if (!n && base < 0) return null;
    const penalty = !raw && /\bcrue?s?\b/.test(norm(f.name)) && f.kcal > 80 ? 3 : 0;
    return (n ? 6 + Math.min(n, 20) / 10 : 0) + Math.max(0, base) - penalty - Math.min(i, 40) * 0.03;
  };
  const common = found.map((f, i) => ({ f, r: rank(f, i) })).filter((x): x is { f: Food; r: number } => x.r !== null).sort((a, b) => b.r - a.r).slice(0, limit).map((x) => x.f);
  // Rien de courant (produit rare, code-barres) : les meilleurs résultats tels quels.
  const top = common.length ? common : found.slice(0, limit), ids = new Set(top.map((f) => f.id));
  return { top, rest: found.filter((f) => !ids.has(f.id)) };
}

const build = () => {
  index = dedupeFoods([...FOODS, ...extraFoods(), ...CHAIN_FOODS, ...ciqualFoods(), ...cached]).map((f) => ({ f, n: norm(f.name), w: words(f.name) }));
  return index;
};
/** Prépare l'index en arrière-plan, quand l'appli est au repos : sinon la première recherche (3 800 aliments à normaliser) gèle l'écran à l'ouverture de « Ajouter un aliment ». */
export function warmFoodIndex() { loadFoodCache().then(() => { index ??= build(); }).catch(() => {}); }
export const allFoods = () => (index ?? build()).map((x) => x.f);

/** Chaque mot tapé commence un des mots du nom (sert à retrouver tes habitudes même quand la base les classe mal). */
export function matchesQuery(query: string, name: string): boolean {
  const qw = words(query), fw = words(name);
  return qw.length > 0 && qw.every((t) => fw.some((w) => w.startsWith(t)));
}

/** Recherche tolérante : accents, pluriels, mots dans le désordre ; classe les meilleurs résultats d'abord. */
export function searchFoods(query: string, limit = 60): Food[] {
  const qw = words(query);
  if (!qw.length) return [];
  const dryQ = /moulu|poudre|soluble|feuille|sec\b/.test(norm(query));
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
    if (!dryQ && isDryDrink(x.f.name)) s -= 4; // « café » doit donner la boisson avant le café moulu
    res.push({ f: x.f, s });
  }
  return res.sort((a, b) => b.s - a.s).slice(0, limit).map((r) => r.f);
}
