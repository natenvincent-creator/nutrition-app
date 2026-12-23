import { Kitchen, Leftover, Macros, MealEntry, MealSlot, MicroKey, Micros } from '../types';
import { DISHES, Dish, Kind } from '../data/recipes';
import { Ingredient, PANTRY } from '../data/pantry';
import { norm } from './foodSearch';

/** La Cuisine, partie calculs : quelle recette proposer, dans quelle quantité, avec quels remplacements. Rien ne passe par l'IA. */
export const dish = (id: string) => DISHES.find((d) => d.id === id);
export type Swaps = Record<string, string>; // ingrédient d'origine -> remplaçant
export interface Line { key: string; /** ingrédient réellement utilisé (après échange) */ use: string; g: number }
export interface Portion extends Macros { lines: Line[]; grams: number; micros: Micros }

const addDays = (d: string, n: number) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const between = (a: string, b: string) => Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 864e5);

// ───────────── Régimes et échanges ─────────────
const DIET: Record<string, string> = { 'Végétarien': 'mkw', 'Végétalien': 'mkwleh', 'Sans porc': 'k', 'Halal': 'k', 'Sans lactose': 'l', 'Sans gluten': 'g' };
export const banned = (diet?: string[]) => (diet ?? []).map((d) => DIET[d] ?? '').join('');
const allowed = (key: string, ban: string, no: string[]) => !no.includes(key) && ![...(PANTRY[key].diet ?? '')].some((x) => ban.includes(x));
/** Échanges nécessaires pour que le plat convienne ; null : aucun remplaçant possible, on ne le propose pas. */
export function adapt(d: Dish, ban: string, no: string[] = []): Swaps | null {
  const out: Swaps = {};
  for (const [k] of d.ing) {
    if (allowed(k, ban, no)) continue;
    const alt = (PANTRY[k].alt ?? []).find((a) => allowed(a, ban, no) && !d.ing.some(([x]) => x === a));
    if (alt) out[k] = alt; else return null;
  }
  return out;
}

// ───────────── Portions ─────────────
/** Part de chaque rôle dans l'ajustement : les féculents bougent le plus, les légumes et l'assaisonnement peu. */
const FLEX = { c: 1.45, p: 0.85, f: 0.8, v: 0.45, s: 0.5 };
/** Ingrédients qui s'achètent à l'unité : on ne demande pas un œuf et quart. */
const WHOLE: Record<string, number> = { oeuf: 1, wrap: 1, pita: 1, bun: 1, pain: 1, jambon: 1, dindon: 1, thon: 0.5 };
function round(key: string, g: number, base: number) {
  const u = PANTRY[key].unit, w = WHOLE[key];
  if (u && w && base >= u[0] * 0.6) return Math.max(w, Math.round(g / u[0] / w) * w) * u[0];
  if (g < 10) return Math.max(1, Math.round(g));
  const step = g < 60 ? 5 : 10;
  return Math.max(step, Math.round(g / step) * step);
}
export function nutrition(lines: { use: string; g: number }[]): Macros & { grams: number; micros: Micros } {
  const o = { kcal: 0, protein: 0, carbs: 0, fat: 0, grams: 0, micros: {} as Micros };
  for (const { use, g } of lines) {
    const i: Ingredient = PANTRY[use], k = g / 100;
    o.kcal += i.kcal * k; o.protein += i.protein * k; o.carbs += i.carbs * k; o.fat += i.fat * k; o.grams += g;
    (Object.keys(i.micros) as MicroKey[]).forEach((m) => { o.micros[m] = (o.micros[m] ?? 0) + (i.micros[m] ?? 0) * k; });
  }
  return o;
}
/**
 * Une portion réglée sur un nombre de calories. Une préparation à parts égales (muffins…) garde ses proportions : on renvoie alors une part.
 * L'ajustement est borné : au-delà, ce ne serait plus la même recette.
 */
export function portion(d: Dish, goal?: number, swaps: Swaps = {}): Portion {
  const base = d.ing.map(([key, g]) => ({ key, use: swaps[key] ?? key, g }));
  if (d.batch) {
    const n = nutrition(base), p = d.batch.parts;
    const micros = Object.fromEntries(Object.entries(n.micros).map(([k, v]) => [k, (v as number) / p])) as Micros;
    return { lines: base, kcal: n.kcal / p, protein: n.protein / p, carbs: n.carbs / p, fat: n.fat / p, grams: n.grams / p, micros };
  }
  let k = 1;
  if (goal) {
    // calories = fixe + k × variable : on résout directement
    const kc = base.map((x) => ({ e: (PANTRY[x.use].kcal * x.g) / 100, w: FLEX[PANTRY[x.use].role] }));
    const all = kc.reduce((a, x) => a + x.e, 0), flex = kc.reduce((a, x) => a + x.e * x.w, 0);
    k = Math.min(1.7, Math.max(0.55, 1 + (goal - all) / flex));
  }
  const lines = base.map((x) => ({ ...x, g: goal ? round(x.use, x.g * Math.max(0.2, 1 + (k - 1) * FLEX[PANTRY[x.use].role]), x.g) : x.g }));
  return { lines, ...nutrition(lines) };
}

// ───────────── Affichage ─────────────
const FR = (n: number) => { const w = Math.floor(n), r = n - w; const q = r > 0.87 ? null : r > 0.62 ? '¾' : r > 0.37 ? '½' : r > 0.12 ? '¼' : ''; return q === null ? String(w + 1) : `${w || !q ? w : ''}${q}`; };
/** Quantité principale, et la même en unités de cuisine quand elle est plus parlante. */
export function amount(key: string, g: number): { main: string; also?: string } {
  const u = PANTRY[key].unit, grams = g >= 1000 ? `${(g / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} kg` : `${Math.round(g).toLocaleString('fr-FR')} g`;
  if (!u) return { main: grams };
  // au-delà d'un, on arrondit à la moitié : « 2½ steaks » se découpe, « 2¾ » non
  const n = g / u[0] > 1.12 ? Math.round((g / u[0]) * 2) / 2 : g / u[0]; if (n < 0.2) return { main: grams };
  const t = `${FR(n)} ${n > 1.12 ? u[2] : u[1]}`;
  return WHOLE[key] ? { main: t, also: grams } : { main: grams, also: t };
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** Texte d'une étape avec les vrais noms (« Coupe la dinde en dés »). */
/** « de » + « le riz » donne « du riz ». */
export const withDe = (art: string) => (/^les /.test(art) ? `des ${art.slice(4)}` : /^le /.test(art) ? `du ${art.slice(3)}` : `de ${art}`);
export const stepText = (d: string, swaps: Swaps = {}) => d.replace(/\bde \{(\w+)\}/g, (_, k) => withDe(PANTRY[swaps[k] ?? k].art)).replace(/(^|[.!?:] )?\{(\w+)\}/g, (_, start, k) => { const a = PANTRY[swaps[k] ?? k].art; return start === undefined ? a : start + (start.startsWith(':') ? a : cap(a)); });
export const KINDS_ALL: Kind[] = ['matin', 'plat', 'encas'];
export const kindOf = (id: string, name: string): Kind => {
  if (id === 'breakfast') return 'matin'; if (id === 'snack') return 'encas'; if (id === 'lunch' || id === 'dinner') return 'plat';
  const n = norm(name);
  return /petit dej|matin|breakfast|brunch/.test(n) ? 'matin' : /collation|gouter|encas|snack|training|seance|entrainement/.test(n) ? 'encas' : 'plat';
};

// ───────────── Ce qu'il reste à manger ─────────────
const SHARE: Record<Kind, number> = { matin: 1, plat: 1.4, encas: 0.55 };
const RANGE: Record<Kind, [number, number]> = { matin: [350, 950], plat: [450, 1200], encas: [200, 750] };
/** Calories et protéines à viser pour ce repas : ce qui reste du jour, partagé avec les repas pas encore pris. */
export function mealGoal(o: { target: Macros; eaten: Macros; slots: MealSlot[]; meals: MealEntry[]; slot: string; kind?: Kind }): { kcal: number; protein: number; left: number; leftP: number } {
  const at = Math.max(0, o.slots.findIndex((x) => x.id === o.slot)), kinds = o.slots.map((x) => kindOf(x.id, x.name));
  const kind = o.kind ?? kinds[at] ?? 'plat';
  const rest = o.slots.map((x, i) => (i > at && !o.meals.some((m) => m.meal === x.id) ? SHARE[kinds[i]] : 0)).reduce((a, b) => a + b, 0);
  const left = Math.max(0, o.target.kcal - o.eaten.kcal), leftP = Math.max(0, o.target.protein - o.eaten.protein), part = SHARE[kind] / (SHARE[kind] + rest);
  const [lo, hi] = RANGE[kind];
  return { kcal: Math.round(Math.min(hi, Math.max(lo, left * part)) / 10) * 10, protein: Math.round(leftP * part), left: Math.round(left), leftP: Math.round(leftP) };
}

// ───────────── Choix ─────────────
/** Ingrédients qu'il faut vraiment avoir (sel, huile, épices : supposés au placard). */
export const needed = (d: Dish, swaps: Swaps = {}) => d.ing.map(([k]) => swaps[k] ?? k).filter((k) => PANTRY[k].shop !== 'base');
export const missing = (d: Dish, have: string[], swaps: Swaps = {}) => needed(d, swaps).filter((k) => !have.includes(k));
export interface Pick { d: Dish; p: Portion; swaps: Swaps; miss: string[]; score: number; why: string }
export interface Ctx { goal: { kcal: number; protein: number; left?: number; leftP?: number }; kitchen?: Kitchen; ban: string; day: string; trained?: boolean; training?: boolean; hurry?: boolean }
const jitter = (x: string) => { let h = 7; for (const ch of x) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (h % 100) / 100; };
/** Les recettes possibles, la plus utile d'abord. `why` : la raison principale, toujours vérifiable. */
export function picks(o: Ctx, kind?: Kind): Pick[] {
  const k = o.kitchen ?? {}, have = k.have ?? [], out: Pick[] = [];
  for (const d of DISHES) {
    if (kind && d.kind !== kind) continue;
    const swaps = adapt(d, o.ban, k.no); if (!swaps) continue;
    const p = portion(d, o.goal.kcal, swaps), miss = missing(d, have, swaps), n = needed(d, swaps).length;
    const last = (k.done ?? []).filter((x) => x.dish === d.id).reduce((a, x) => (x.date > a ? x.date : a), ''), ago = last ? between(last, o.day) : 99;
    const off = d.batch ? 0.35 : Math.abs(p.kcal - o.goal.kcal) / o.goal.kcal, prot = o.goal.protein ? Math.min(1, p.protein / o.goal.protein) : 0.6;
    let score = 3 - off * 4 + prot * 2.2 + jitter(d.id + o.day) * 0.9;
    if (have.length) score += (1 - miss.length / n) * 3.2;
    if (ago < 4) score -= (4 - ago) * 0.9;
    if (k.fav?.includes(d.id)) score += 0.5;
    score += (k.opinion?.[d.id] ?? 0) * (k.opinion?.[d.id] === -1 ? 6 : 0.7);
    if (o.hurry && d.busy > 20) score -= 0.8;
    if (o.trained) score += Math.min(1, p.protein / 45) * 0.6 + Math.min(1, p.carbs / 90) * 0.6;
    if (o.training && !o.trained) score -= Math.max(0, p.fat - 22) * 0.05;
    const P = Math.round(p.protein), leftP = o.goal.leftP ?? 0;
    const why = have.length && !miss.length ? 'Tu as déjà tout ce qu\'il faut.'
      : o.trained && P >= 30 && p.carbs >= 60 ? `Après ta séance : ${P} g de protéines et ${Math.round(p.carbs)} g de glucides.`
      : leftP >= 25 && P >= 20 ? `Il te manque ${leftP} g de protéines aujourd'hui, ce plat en apporte ${P}.`
      : have.length && miss.length <= 2 ? `Il ne te manque que ${miss.map((x) => PANTRY[x].art).join(' et ')}.`
      : d.busy <= 10 ? `${d.busy} minutes de travail, pas plus.`
      : `Réglée sur les ${Math.round(p.kcal).toLocaleString('fr-FR')} kcal de ce repas.`;
    out.push({ d, p, swaps, miss, score, why });
  }
  return out.sort((a, b) => b.score - a.score);
}
export type Filter = 'rapide' | 'proteines' | 'vege' | 'avance' | 'frigo' | 'favoris';
export function filterPicks(xs: Pick[], fs: Filter[], q: string, kitchen?: Kitchen): Pick[] {
  const words = norm(q).split(' ').filter(Boolean);
  return xs.filter((x) => fs.every((f) => f === 'rapide' ? x.d.min <= 15 && !x.d.rest : f === 'proteines' ? x.p.protein * 4 >= x.p.kcal * 0.24
    : f === 'vege' ? !x.p.lines.some((l) => /[mkw]/.test(PANTRY[l.use].diet ?? '')) : f === 'avance' ? x.d.keep >= 3
    : f === 'frigo' ? x.miss.length <= 2 : !!kitchen?.fav?.includes(x.d.id))
    && (!words.length || (() => { const t = norm(`${x.d.name} ${x.p.lines.map((l) => PANTRY[l.use].name).join(' ')}`); return words.every((w) => t.includes(w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w)); })()));
}

// ───────────── Restes et journal ─────────────
const r1 = (x: number) => Math.round(x * 10) / 10;
const tidy = (m: Micros, n: number) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.round((v as number) * n * 100) / 100])) as Micros;
/** Ce qu'on note dans le journal : un seul aliment, le plat, avec ses vraies valeurs. */
export const entryOf = (name: string, p: Macros & { grams: number; micros?: Micros }, n: number, meal: string, date: string): Omit<MealEntry, 'id'> =>
  ({ date, meal, name, grams: Math.round(p.grams * n), portions: n, kcal: Math.round(p.kcal * n), protein: r1(p.protein * n), carbs: r1(p.carbs * n), fat: r1(p.fat * n), micros: p.micros ? tidy(p.micros, n) : undefined });
export const leftover = (id: string, d: Dish, p: Portion, parts: number, date: string): Leftover =>
  ({ id, dish: d.id, date, until: addDays(date, d.keep), parts, grams: Math.round(p.grams), kcal: Math.round(p.kcal), protein: r1(p.protein), carbs: r1(p.carbs), fat: r1(p.fat), micros: tidy(p.micros, 1) });
/** Restes encore bons, les plus urgents d'abord ; ceux qui sont dépassés sont signalés à part. */
export function fridge(k: Kitchen | undefined, day: string) {
  const xs = (k?.left ?? []).filter((x) => x.parts > 0 && dish(x.dish)).sort((a, b) => a.until.localeCompare(b.until));
  return { ok: xs.filter((x) => x.until >= day), old: xs.filter((x) => x.until < day) };
}
export const untilText = (until: string, day: string) => { const n = between(day, until); return n <= 0 ? 'à finir aujourd\'hui' : n === 1 ? 'à finir demain' : `jusqu'à ${new Date(until + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long' })}`; };
/** Liste à envoyer (message, notes) : ce qui manque, rangé par rayon. */
export function listText(d: Dish, lines: Line[], parts: number, have: string[]) {
  const name = { fl: 'Fruits et légumes', frais: 'Frais', sec: 'Épicerie' } as const, k = d.batch ? 1 : parts;
  const xs = lines.filter((l) => PANTRY[l.use].shop !== 'base' && !have.includes(l.use));
  const body = (Object.keys(name) as (keyof typeof name)[]).map((s) => { const y = xs.filter((l) => PANTRY[l.use].shop === s); return y.length ? `${name[s]}\n${y.map((l) => { const a = amount(l.use, l.g * k); return `- ${PANTRY[l.use].name} : ${a.main}${a.also ? ` (${a.also})` : ''}`; }).join('\n')}` : ''; }).filter(Boolean).join('\n\n');
  return `${d.name}${d.batch ? '' : `, ${parts} portion${parts > 1 ? 's' : ''}`}\n\n${body}`;
}
