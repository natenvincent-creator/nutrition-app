import { Food, Portion } from '../types';
import { FOODS } from '../data/foods';
import { ruleUnits } from '../data/unitRules';

/** Unité naturelle : « 1 tranche », « 2 œufs »… `grams` = poids moyen d'une unité. `step` = pas du compteur. */
export interface Unit { label: string; plural: string; grams: number; step?: number; dq?: number }
/** Question de précision : une option peut changer d'aliment (pain complet/blanc) ou le poids de l'unité (petit/gros œuf). */
export interface Question { id: string; title: string; options: { label: string; foodId?: string; unitGrams?: number; unit?: [string, string] }[]; defaultIndex?: number }
export interface QuickSpec { id: string; name: string; keywords?: string[]; foodId: string; units: Unit[]; questions?: Question[]; defaultQty?: number }

const u = (label: string, plural: string, grams: number, step?: number): Unit => ({ label, plural, grams, step });

/** Aliments courants saisis « comme à la maison », avec valeurs moyennes. Sources : portions usuelles (ordres de grandeur Ciqual / tables usuelles). */
export const QUICK: QuickSpec[] = [
  { id: 'oeuf', name: 'Œufs', keywords: ['oeuf', 'omelette'], foodId: 'uf-entier', units: [u('œuf', 'œufs', 58)], defaultQty: 2,
    questions: [{ id: 'taille', title: 'Quelle taille ?', defaultIndex: 1, options: [{ label: 'Petits', unitGrams: 48 }, { label: 'Moyens', unitGrams: 58 }, { label: 'Gros', unitGrams: 68 }] }] },
  { id: 'pain', name: 'Pain', keywords: ['tartine', 'toast', 'sandwich'], foodId: 'pain-complet', units: [u('tranche', 'tranches', 35)], defaultQty: 2,
    questions: [{ id: 'type', title: 'Quel pain ?', options: [
      { label: 'Complet', foodId: 'pain-complet', unitGrams: 35 }, { label: 'Semi-complet', foodId: 'pain-semi-complet', unitGrams: 35 },
      { label: 'Blanc (baguette)', foodId: 'pain-blanc-baguette', unitGrams: 30 }, { label: 'De mie', foodId: 'pain-de-mie', unitGrams: 25 }] }] },
  { id: 'banane', name: 'Banane', foodId: 'banane', units: [u('banane', 'bananes', 120, 1)], defaultQty: 1,
    questions: [{ id: 'taille', title: 'Quelle taille ?', defaultIndex: 1, options: [{ label: 'Petite', unitGrams: 90 }, { label: 'Moyenne', unitGrams: 120 }, { label: 'Grosse', unitGrams: 150 }] }] },
  { id: 'pomme', name: 'Pomme', foodId: 'pomme', units: [u('pomme', 'pommes', 150, 1)] },
  { id: 'riz', name: 'Riz', keywords: ['basmati'], foodId: 'riz-blanc-cuit', units: [u('petit bol', 'petits bols', 130, 0.5), u('bol', 'bols', 200, 0.5), u('grande assiette', 'grandes assiettes', 300, 0.5)], defaultQty: 1,
    questions: [{ id: 'type', title: 'Quel riz ?', options: [{ label: 'Blanc', foodId: 'riz-blanc-cuit' }, { label: 'Basmati', foodId: 'riz-basmati-cuit' }] }] },
  { id: 'pates', name: 'Pâtes', foodId: 'pates-cuites', units: [u('assiette', 'assiettes', 250, 0.5), u('petite assiette', 'petites assiettes', 160, 0.5)], defaultQty: 1 },
  { id: 'poulet', name: 'Poulet', foodId: 'blanc-de-poulet-cuit', units: [u('filet', 'filets', 150, 0.5)], defaultQty: 1,
    questions: [{ id: 'morceau', title: 'Quel morceau ?', options: [{ label: 'Blanc / filet', foodId: 'blanc-de-poulet-cuit', unitGrams: 150 }, { label: 'Cuisse', foodId: 'cuisse-de-poulet-cuite', unitGrams: 130 }] }] },
  { id: 'boeuf', name: 'Bœuf / steak', keywords: ['viande', 'steak'], foodId: 'buf-hache-5-cuit', units: [u('steak', 'steaks', 125, 1)], defaultQty: 1,
    questions: [{ id: 'type', title: 'Quelle viande ?', options: [{ label: 'Haché 5 %', foodId: 'buf-hache-5-cuit', unitGrams: 125 }, { label: 'Haché 15 %', foodId: 'buf-hache-15-cuit', unitGrams: 125 }, { label: 'Steak', foodId: 'steak-de-buf-cuit', unitGrams: 150 }] }] },
  { id: 'poisson', name: 'Poisson', foodId: 'saumon-cuit', units: [u('pavé', 'pavés', 130, 1)], defaultQty: 1,
    questions: [{ id: 'type', title: 'Quel poisson ?', options: [{ label: 'Saumon', foodId: 'saumon-cuit' }, { label: 'Cabillaud', foodId: 'cabillaud-cuit' }, { label: 'Thon (boîte)', foodId: 'thon-au-naturel', unitGrams: 110, unit: ['boîte', 'boîtes'] }] }] },
  { id: 'jambon', name: 'Jambon', foodId: 'jambon-blanc', units: [u('tranche', 'tranches', 30, 1)], defaultQty: 2 },
  { id: 'yaourt', name: 'Yaourt / laitage', keywords: ['skyr', 'fromage blanc'], foodId: 'yaourt-nature', units: [u('pot', 'pots', 125, 1)], defaultQty: 1,
    questions: [{ id: 'type', title: 'Lequel ?', options: [{ label: 'Nature', foodId: 'yaourt-nature', unitGrams: 125 }, { label: 'Grec', foodId: 'yaourt-grec', unitGrams: 150 }, { label: 'Skyr', foodId: 'skyr', unitGrams: 150 }, { label: 'Fromage blanc 0 %', foodId: 'fromage-blanc-0', unitGrams: 100 }] }] },
  { id: 'lait', name: 'Lait', foodId: 'lait-demi-ecreme', units: [u('verre', 'verres', 250, 0.5)], defaultQty: 1,
    questions: [{ id: 'type', title: 'Quel lait ?', options: [{ label: 'Demi-écrémé', foodId: 'lait-demi-ecreme' }, { label: 'Entier', foodId: 'lait-entier' }, { label: 'Soja', foodId: 'lait-de-soja' }] }] },
  { id: 'fromage', name: 'Fromage', foodId: 'fromage-emmental', units: [u('portion', 'portions', 30, 1), u('tranche', 'tranches', 20, 1)], defaultQty: 1 },
  { id: 'whey', name: 'Whey', foodId: 'whey-poudre', units: [u('dose', 'doses', 30, 1)], defaultQty: 1 },
  { id: 'flocons', name: "Flocons d'avoine", keywords: ['porridge'], foodId: 'flocons-d-avoine', units: [u('bol', 'bols', 60, 0.5), u('c. à soupe', 'c. à soupe', 10, 1)], defaultQty: 1 },
  { id: 'cacahuete', name: 'Beurre de cacahuète', foodId: 'beurre-de-cacahuete', units: [u('c. à soupe', 'c. à soupe', 16, 1), u('c. à café', 'c. à café', 6, 1)], defaultQty: 1 },
  { id: 'huile', name: "Huile d'olive", foodId: 'huile-d-olive', units: [u('c. à soupe', 'c. à soupe', 10, 1), u('c. à café', 'c. à café', 4, 1)], defaultQty: 1 },
  { id: 'beurre', name: 'Beurre', foodId: 'beurre', units: [u('noisette', 'noisettes', 10, 1), u('c. à café', 'c. à café', 5, 1)], defaultQty: 1 },
  { id: 'miel', name: 'Miel / confiture', foodId: 'miel', units: [u('c. à café', 'c. à café', 10, 1)], defaultQty: 1,
    questions: [{ id: 'type', title: 'Lequel ?', options: [{ label: 'Miel', foodId: 'miel', unitGrams: 10 }, { label: 'Confiture', foodId: 'confiture', unitGrams: 20 }] }] },
  { id: 'noix', name: 'Fruits secs', keywords: ['amande', 'noix', 'cajou'], foodId: 'amandes', units: [u('poignée', 'poignées', 30, 0.5)], defaultQty: 1,
    questions: [{ id: 'type', title: 'Lesquels ?', options: [{ label: 'Amandes', foodId: 'amandes' }, { label: 'Noix', foodId: 'noix' }, { label: 'Noix de cajou', foodId: 'noix-de-cajou' }] }] },
  { id: 'avocat', name: 'Avocat', foodId: 'avocat', units: [u('demi', 'demis', 100, 1)], defaultQty: 1 },
  { id: 'chocolat', name: 'Chocolat noir', foodId: 'chocolat-noir-70', units: [u('carré', 'carrés', 10, 1)], defaultQty: 3 },
  { id: 'barre', name: 'Barre protéinée', foodId: 'barre-proteinee', units: [u('barre', 'barres', 60, 1)], defaultQty: 1 },
  { id: 'frites', name: 'Frites', foodId: 'frites', units: [u('portion', 'portions', 150, 0.5)], defaultQty: 1 },
  { id: 'pizza', name: 'Pizza', foodId: 'pizza-margherita', units: [u('part', 'parts', 150, 1)], defaultQty: 2 },
];

export const quickFor = (q: string) => {
  const n = q.trim().toLowerCase();
  return n ? QUICK.filter((s) => s.name.toLowerCase().includes(n) || s.keywords?.some((k) => k.includes(n) || n.includes(k))) : QUICK;
};
const byId = (id: string) => FOODS.find((f) => f.id === id);
export const specFor = (id: string) => QUICK.find((s) => s.id === id) ?? QUICK.find((s) => s.foodId === id || s.questions?.some((q) => q.options.some((o) => o.foodId === id)));

/** Une portion « générique » (« 1 portion », 100 g) n'apprend rien à l'utilisateur : on lui préfère une unité naturelle déduite du nom. */
const isGeneric = (p: Portion) => /^(1 )?portion$/i.test(p.label.trim());

/** Unités proposées pour un aliment, par priorité : « quick spec » (œuf, pain…), portions précises connues (enseignes, produits scannés), règles par type d'aliment, portion générique, puis 100 g. */
export function unitsFor(food: Pick<Food, 'id' | 'portions'> & { name?: string }): Unit[] {
  const spec = specFor(food.id);
  if (spec) {
    const opt = spec.questions?.flatMap((q) => q.options).find((o) => o.foodId === food.id);
    const base = spec.units.map((x, i) => (i === 0 && opt?.unitGrams ? { ...x, grams: opt.unitGrams, ...(opt.unit ? { label: opt.unit[0], plural: opt.unit[1] } : {}) } : x));
    return base;
  }
  const ps: Portion[] = food.portions ?? [];
  const specific = ps.filter((p) => !isGeneric(p));
  const plur = (l: string) => { const [w, ...r] = l.split(' '); const pw = /[sx]$/.test(w) ? w : `${w}s`; return [pw, ...r].join(' '); };
  const fromPortions = (list: Portion[]): Unit[] => list.map((p) => { const measure = /^\d+([.,]\d+)?\s*(g|kg|mg|ml|cl|dl|l|oz)\b/i.test(p.label.trim()); const m = measure ? null : /^(\d+)\s+(.+)$/.exec(p.label); const nm = measure ? `portion de ${p.label.trim()}` : m ? m[2] : p.label; return { label: nm, plural: measure ? nm : plur(nm), grams: p.grams, step: p.grams < 80 ? 1 : 0.5 }; });
  if (specific.length) return fromPortions(specific);
  const byName = ruleUnits(food.name);
  if (byName) return byName;
  return fromPortions(ps.length ? ps : [{ label: '1 portion', grams: 100 }]);
}
export const unitStep = (un: Unit) => un.step ?? (un.grams <= 60 ? 1 : 0.5);
export const fmtQty = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
export const gramsOf = (qty: number, un: Unit) => Math.round(qty * un.grams);
/** « 2 tranches », « 1,5 bol ». */
export const describeQty = (qty: number, un: Unit) => `${fmtQty(qty)} ${qty > 1 ? un.plural : un.label}`;
/** Nombre d'unités le plus proche (au pas près) pour un poids donné : sert à la correction après photo. */
export const qtyFromGrams = (g: number, un: Unit) => { const st = unitStep(un); return Math.max(st, Math.round(g / un.grams / st) * st); };
export const foodById = byId;

/** Boisson ou liquide : on affiche des ml (1 ml ≈ 1 g) plutôt que des grammes. */
const LIQ = /^(eau|jus|nectar|smoothie|soda|cola|limonade|boisson|lait|the\b|cafe|infusion|tisane|biere|vin|cidre|sirop|bouillon|soupe|huile|cocktail|kombucha|diabolo|alcool)/;
export const isLiquid = (f: { name?: string; liquid?: boolean }) => f.liquid ?? LIQ.test((f.name ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''));
export const qtyUnit = (f: { name?: string; liquid?: boolean }) => (isLiquid(f) ? 'ml' : 'g');
/** Repères nommés pour le curseur : le poids de chaque unité, sans doublons trop proches. */
export const marksFor = (units: Unit[], max: number): { g: number; label: string }[] => {
  const out: { g: number; label: string }[] = [];
  [...units].sort((a, b) => a.grams - b.grams).forEach((u) => { if (u.grams > 0 && u.grams <= max && !out.some((m) => Math.abs(m.g - u.grams) / max < 0.1)) out.push({ g: u.grams, label: u.label.replace(/\s*\(.*\)$/, '') }); });
  return out;
};
