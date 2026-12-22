import { Food, Macros, MealEntry, Session } from '../types';
import { FOODS } from '../data/foods';
import { LIFTS } from '../data/exercises';
import { info } from '../data/liftInfo';
import { GearCat, gearCat, guide } from '../data/liftGuide';
import { liftMuscles } from '../sport/muscles';
import { e1rm, entryFor } from './nutrition';
import { Habit, habitsFor } from './habits';
import { describeQty, foodById, qtyFromGrams, unitsFor } from './portions';
import { foodCategory, FoodCat } from '../foodIcons';

/* ---------- Aliments candidats (Il te reste… / Sauve ma journée) ---------- */

export type Kind = 'sale' | 'sucre' | 'boisson';
export interface Cand { key: string; foodId?: string; name: string; label: string; grams: number; kind: Kind; habit: boolean; macros: Macros; entry: Omit<MealEntry, 'id' | 'date' | 'meal'> }

/** Portions usuelles d'un catalogue court d'aliments faciles à noter (repli quand l'historique est mince). */
const CATALOG: { id: string; grams: number; kind: Kind }[] = [
  { id: 'uf-entier', grams: 116, kind: 'sale' }, { id: 'banane', grams: 120, kind: 'sucre' }, { id: 'skyr', grams: 150, kind: 'sucre' },
  { id: 'fromage-blanc-0', grams: 150, kind: 'sucre' }, { id: 'yaourt-grec', grams: 150, kind: 'sucre' }, { id: 'jambon-blanc', grams: 60, kind: 'sale' },
  { id: 'thon-au-naturel', grams: 110, kind: 'sale' }, { id: 'blanc-de-poulet-cuit', grams: 100, kind: 'sale' }, { id: 'amandes', grams: 30, kind: 'sale' },
  { id: 'pain-complet', grams: 70, kind: 'sale' }, { id: 'lait-demi-ecreme', grams: 250, kind: 'boisson' }, { id: 'whey-poudre', grams: 30, kind: 'boisson' },
  { id: 'barre-proteinee', grams: 60, kind: 'sucre' }, { id: 'fromage-emmental', grams: 30, kind: 'sale' }, { id: 'pomme', grams: 150, kind: 'sucre' },
  { id: 'riz-blanc-cuit', grams: 200, kind: 'sale' }, { id: 'flocons-d-avoine', grams: 60, kind: 'sucre' }, { id: 'blanc-d-uf', grams: 100, kind: 'sale' },
  { id: 'dinde-escalope-cuite', grams: 100, kind: 'sale' }, { id: 'lait-de-soja', grams: 250, kind: 'boisson' },
];
const DRINK: FoodCat[] = ['lait', 'jus', 'soda', 'proteine', 'cafe', 'eau'];
const SWEET: FoodCat[] = ['pomme', 'banane', 'agrume', 'baies', 'tropical', 'yaourt', 'gateau', 'chocolat', 'biscuit', 'bonbon', 'confiture', 'compote', 'cereale', 'barre', 'glace', 'viennoiserie'];
const kindOf = (name: string): Kind => { const c = foodCategory(name); return DRINK.includes(c) ? 'boisson' : SWEET.includes(c) ? 'sucre' : 'sale'; };

const qty = (f: Pick<Food, 'id' | 'portions'> & { name?: string }, grams: number) => {
  const un = unitsFor(f)[0];
  if (un && un.grams > 0 && un.label !== 'portion' && grams >= un.grams * 0.5) { const q = qtyFromGrams(grams, un); if (Math.abs(q * un.grams - grams) / grams < 0.12) return describeQty(q, un); }
  return `${Math.round(grams)} g`;
};
const m = (e: { kcal: number; protein: number; carbs: number; fat: number }): Macros => ({ kcal: Math.round(e.kcal), protein: Math.round(e.protein * 10) / 10, carbs: Math.round(e.carbs), fat: Math.round(e.fat) });

/** Candidats : tes habitudes d'abord (quantité habituelle), puis le catalogue pour compléter. */
export function candidates(meals: MealEntry[], slotId: string): Cand[] {
  const out: Cand[] = [];
  const seen = new Set<string>();
  habitsFor(meals, slotId, 12).forEach((h: Habit) => {
    if (h.entry.kcal < 20 || seen.has(h.name)) return;
    seen.add(h.name);
    out.push({ key: h.key, foodId: h.entry.foodId, name: h.name, label: h.label, grams: h.grams, kind: kindOf(h.name), habit: true, macros: m(h.entry), entry: h.entry });
  });
  CATALOG.forEach((c) => {
    const f = foodById(c.id); if (!f || seen.has(f.name)) return;
    seen.add(f.name);
    const e = entryFor(f, c.grams, slotId);
    const { date, meal, ...rest } = e;
    out.push({ key: f.id, foodId: f.id, name: f.name, label: qty(f, c.grams), grams: c.grams, kind: c.kind, habit: false, macros: m(e), entry: rest });
  });
  return out;
}

const tot = (xs: Cand[]) => xs.reduce((a, x) => ({ kcal: a.kcal + x.macros.kcal, protein: a.protein + x.macros.protein }), { kcal: 0, protein: 0 });

/** « Il te reste… = quoi ? » : combinaisons de 1 à 3 aliments dont les calories collent au reste, en couvrant les protéines. */
export function restEquivalents(left: { kcal: number; protein: number }, cands: Cand[], n = 5): Cand[][] {
  const pool = cands.filter((c) => c.macros.kcal <= left.kcal * 1.02).slice(0, 24);
  const out: { s: number; c: Cand[] }[] = [];
  const score = (c: Cand[]) => {
    const t = tot(c);
    const kc = 1 - Math.abs(t.kcal - left.kcal * 0.96) / Math.max(1, left.kcal);
    const pr = left.protein > 0 ? Math.min(1, t.protein / left.protein) : 0.5;
    const kinds = new Set(c.map((x) => x.kind)).size / c.length;
    return kc * 1.2 + pr * 1 + c.filter((x) => x.habit).length * 0.12 + kinds * 0.1 - (t.kcal > left.kcal * 1.05 ? 1 : 0);
  };
  const add = (c: Cand[]) => { out.push({ s: score(c), c }); };
  for (let i = 0; i < pool.length; i++) {
    add([pool[i]]);
    for (let j = i + 1; j < pool.length; j++) {
      add([pool[i], pool[j]]);
      for (let k = j + 1; k < pool.length; k++) add([pool[i], pool[j], pool[k]]);
    }
  }
  out.sort((a, b) => b.s - a.s);
  const picked: Cand[][] = [];
  for (const o of out) { if (picked.every((p) => p.filter((x) => o.c.includes(x)).length < Math.min(p.length, o.c.length))) picked.push(o.c); if (picked.length >= n) break; }
  return picked;
}

/** « Sauve ma journée » : un en-cas salé, un sucré, une boisson, qui comblent le manque sans dépasser les calories. */
export function rescueSnacks(left: { kcal: number; protein: number }, cands: Cand[]): Cand[][] {
  const cap = left.kcal * 1.1;
  const best = (kind: Kind): Cand[] | null => {
    const pool = cands.filter((c) => c.kind === kind && c.macros.protein >= 5 && c.macros.kcal <= cap);
    let top: { s: number; c: Cand[] } | null = null;
    const eval_ = (c: Cand[]) => { const t = tot(c); if (t.kcal > cap) return; const s = Math.min(t.protein, left.protein) - t.kcal / 40 + c.filter((x) => x.habit).length * 1.5; if (!top || s > top.s) top = { s, c }; };
    pool.forEach((a, i) => { eval_([a]); pool.slice(i + 1).forEach((b) => eval_([a, b])); });
    return top ? (top as { c: Cand[] }).c : null;
  };
  const used = new Set<string>();
  const out: Cand[][] = [];
  (['sale', 'sucre', 'boisson'] as Kind[]).forEach((k) => { const b = best(k); if (b && !b.some((x) => used.has(x.key))) { b.forEach((x) => used.add(x.key)); out.push(b); } });
  return out;
}
const bare = (w: string) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/s$/, '');
/** « 2 œufs », « 1 pot de skyr », « 150 g de poulet » : quantité naturelle + nom, sans répéter l'unité. */
export function candText(x: Cand): string {
  const name = x.name.toLowerCase(), first = bare(name.split(/[\s(]/)[0]);
  if (first && x.label.split(' ').some((w) => bare(w) === first)) return `${x.label} ${name.replace(/\s*\(.*\)/, '').split(' ').slice(1).join(' ').replace(/^entier$/, '')}`.trim();
  return `${x.label} ${/^[aeiouyhàâéèêîïôœ]/.test(name) ? "d'" : 'de '}${name.replace(/\s*\(.*\)/, '')}`;
}
export const snackTitle = (c: Cand[]) => c.map(candText).join(' + ');
export const snackTotal = tot;

/* ---------- Machine prise : exercices équivalents ---------- */

export interface Equivalent { id: string; name: string; score: number; gear: GearCat; kg: number; reps: number; fromHistory: boolean }
const RATIO: Record<GearCat, Record<GearCat, number>> = {
  Barre: { Barre: 1, Haltères: 0.38, Poulie: 0.6, Machine: 0.8, 'Poids du corps': 0 },
  Haltères: { Barre: 2.4, Haltères: 1, Poulie: 1.5, Machine: 1.9, 'Poids du corps': 0 },
  Poulie: { Barre: 1.5, Haltères: 0.65, Poulie: 1, Machine: 1.2, 'Poids du corps': 0 },
  Machine: { Barre: 1.2, Haltères: 0.5, Poulie: 0.8, Machine: 1, 'Poids du corps': 0 },
  'Poids du corps': { Barre: 0.6, Haltères: 0.3, Poulie: 0.4, Machine: 0.5, 'Poids du corps': 0 },
};
const lastTop = (sessions: Session[], id: string) => { for (let i = sessions.length - 1; i >= 0; i--) { const e = sessions[i].exercises.find((x) => x.exerciseId === id && x.sets.length); if (e) return e.sets.reduce((b, s) => (s.weightKg > b.weightKg ? s : b), e.sets[0]); } return null; };

/** Équivalents d'un exercice (même muscle, même mouvement), classés par ressemblance, avec une charge conseillée convertie. */
export function equivalents(id: string, reps: number, sessions: Session[], refKg: number, limit = 3): Equivalent[] {
  const g = guide(id), mu = liftMuscles(id), cat = gearCat(id);
  const ref = refKg > 0 ? e1rm(refKg, reps) : (lastTop(sessions, id) ? e1rm(lastTop(sessions, id)!.weightKg, lastTop(sessions, id)!.reps) : 0);
  return LIFTS.filter((l) => l.id !== id && liftMuscles(l.id).primary === mu.primary).map((l) => {
    const gg = guide(l.id), lm = liftMuscles(l.id), lc = gearCat(l.id);
    const overlap = mu.secondary.length ? lm.secondary.filter((x) => mu.secondary.includes(x)).length / mu.secondary.length : 0.5;
    const score = Math.round(Math.min(99, 38 + (gg.pattern === g.pattern ? 36 : 0) + overlap * 14 + (gg.compound === g.compound ? 9 : 0) + (lc !== cat ? 2 : 0)));
    const hist = lastTop(sessions, l.id);
    let kg = 0;
    if (hist) kg = hist.weightKg;
    else if (ref > 0) { const k = RATIO[cat][lc] * (g.compound && !gg.compound ? 0.55 : !g.compound && gg.compound ? 1.6 : 1); const raw = (ref / (1 + reps / 30)) * k; kg = lc === 'Poids du corps' ? 0 : lc === 'Haltères' ? Math.max(2, Math.round(raw)) : Math.max(2.5, Math.round(raw / 2.5) * 2.5); }
    return { id: l.id, name: l.name, score, gear: lc, kg, reps, fromHistory: !!hist };
  }).sort((a, b) => b.score - a.score).slice(0, limit);
}
