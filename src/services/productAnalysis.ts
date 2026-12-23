import { Food } from '../types';
import { toFood } from './openFoodFacts';
import { additiveFor, Additive } from '../data/additives';
import { claudeJson } from './vision';
import { fetchT } from './net';
import { GoalKind } from '../lib/goal';
import { ProductScore, scoreProduct, tierFor } from '../lib/productScore';

const FIELDS = 'code,product_name,brands,quantity,image_front_small_url,image_front_url,nutriments,nutriscore_grade,nova_group,additives_tags,ingredients_text_fr,ingredients_text,allergens_tags,labels_tags,categories_tags,serving_quantity,serving_size,ecoscore_grade';
export type Grade = 'a' | 'b' | 'c' | 'd' | 'e';
export interface Point { text: string; detail: string; level: 'good' | 'ok' | 'bad' | 'warn' }
export interface ProductAnalysis {
  food: Food; code?: string; image?: string; brand?: string; quantity?: string;
  nutri?: Grade; nutriEstimated?: boolean; nova?: number; eco?: string;
  /** null : informations insuffisantes pour noter. */
  score: number | null; verdict: string; color: string; detail: ProductScore; category?: string;
  positives: Point[]; negatives: Point[]; additives: Additive[];
  ingredients?: string; allergens: string[]; labels: string[];
  maxDaily: { grams: number | null; text: string; why: string };
  bulk: { ok: boolean; text: string };
  per100: { sugars?: number; satFat?: number; salt?: number; fiber?: number; protein: number; fat: number; carbs: number; kcal: number };
}
export interface Candidate { code?: string; name: string; brand?: string; image?: string; nutri?: Grade }

const GRADE_COLOR: Record<string, string> = { a: '#2FBF71', b: '#8BC34A', c: '#F5C518', d: '#F28C28', e: '#E5484D' };
export const gradeColor = (g?: string) => (g ? GRADE_COLOR[g] : '#6B6880');
const num = (x: any) => (x == null || x === '' || isNaN(+x) ? undefined : +x);
const grade = (g: any): Grade | undefined => (typeof g === 'string' && /^[a-e]$/.test(g) ? (g as Grade) : undefined);

/** Nutri-Score estimé (algorithme 2017, aliments solides) quand Open Food Facts ne le fournit pas. Fruits/légumes/noix non connus : comptés 0. */
function estimateNutri(n: any): Grade | undefined {
  const kj = num(n['energy_100g']) ?? (num(n['energy-kcal_100g']) != null ? n['energy-kcal_100g'] * 4.184 : undefined);
  const sugars = num(n.sugars_100g), sat = num(n['saturated-fat_100g']), prot = num(n.proteins_100g);
  const sodium = num(n.sodium_100g) ?? (num(n.salt_100g) != null ? n.salt_100g / 2.5 : undefined);
  if (kj == null || sugars == null || sat == null || sodium == null || prot == null) return undefined;
  const fiber = num(n.fiber_100g) ?? 0;
  const pts = (v: number, steps: number[]) => steps.filter((t) => v > t).length;
  const neg = pts(kj, [335, 670, 1005, 1340, 1675, 2010, 2345, 2680, 3015, 3350]) + pts(sugars, [4.5, 9, 13.5, 18, 22.5, 27, 31, 36, 40, 45]) + pts(sat, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) + pts(sodium * 1000, [90, 180, 270, 360, 450, 540, 630, 720, 810, 900]);
  const posFiber = pts(fiber, [0.9, 1.9, 2.8, 3.7, 4.7]), posProt = pts(prot, [1.6, 3.2, 4.8, 6.4, 8]);
  const score = neg >= 11 ? neg - posFiber : neg - posFiber - posProt;
  return score <= -1 ? 'a' : score <= 2 ? 'b' : score <= 10 ? 'c' : score <= 18 ? 'd' : 'e';
}

export function analyse(p: any, kcalTarget = 3000, goal: GoalKind = 'gain'): ProductAnalysis | null {
  const food = toFood(p, p.code);
  if (!food) return null;
  const n = p.nutriments ?? {};
  const sugars = num(n.sugars_100g), satFat = num(n['saturated-fat_100g']);
  const salt = num(n.salt_100g) ?? (num(n.sodium_100g) != null ? n.sodium_100g * 2.5 : undefined);
  const fiber = num(n.fiber_100g);
  let nutri = grade(p.nutriscore_grade), nutriEstimated = false;
  if (!nutri && !(p.categories_tags ?? []).some((t: string) => /beverage|boisson|water|eau/.test(t))) { nutri = estimateNutri(n); nutriEstimated = !!nutri; }
  const nova = num(p.nova_group);
  const additives: Additive[] = (p.additives_tags ?? []).map(additiveFor).sort((a: Additive, b: Additive) => b.risk - a.risk);
  const labels: string[] = (p.labels_tags ?? []).map((t: string) => t.replace(/^[a-z]{2}:/, ''));
  const organic = labels.some((l) => /^organic|^bio|^eu-organic|^ab-agriculture/.test(l));
  const per100 = { sugars, satFat, salt, fiber, protein: food.protein, fat: food.fat, carbs: food.carbs, kcal: food.kcal };

  const positives: Point[] = [], negatives: Point[] = [];
  const pt = (arr: Point[], text: string, detail: string, level: Point['level']) => arr.push({ text, detail, level });
  if (food.kcal > 400) pt(negatives, 'Très calorique', `${food.kcal} kcal pour 100 g`, 'warn'); else if (food.kcal <= 100) pt(positives, 'Léger en calories', `${food.kcal} kcal pour 100 g`, 'good');
  if (sugars != null) { if (sugars > 22.5) pt(negatives, 'Trop de sucres', `${sugars} g pour 100 g`, 'bad'); else if (sugars > 12) pt(negatives, 'Assez sucré', `${sugars} g pour 100 g`, 'warn'); else if (sugars <= 5) pt(positives, 'Peu de sucres', `${sugars} g pour 100 g`, 'good'); }
  if (satFat != null) { if (satFat > 5) pt(negatives, 'Trop de graisses saturées', `${satFat} g pour 100 g`, 'bad'); else if (satFat > 2.5) pt(negatives, 'Graisses saturées moyennes', `${satFat} g pour 100 g`, 'warn'); else if (satFat <= 1.5) pt(positives, 'Peu de graisses saturées', `${satFat} g pour 100 g`, 'good'); }
  if (salt != null) { if (salt > 1.5) pt(negatives, 'Trop de sel', `${+salt.toFixed(2)} g pour 100 g`, 'bad'); else if (salt > 0.9) pt(negatives, 'Assez salé', `${+salt.toFixed(2)} g pour 100 g`, 'warn'); else if (salt <= 0.3) pt(positives, 'Peu de sel', `${+salt.toFixed(2)} g pour 100 g`, 'good'); }
  if (fiber != null && fiber >= 3) pt(positives, 'Riche en fibres', `${fiber} g pour 100 g`, 'good');
  if (food.protein >= 12) pt(positives, 'Riche en protéines', `${food.protein} g pour 100 g`, 'good'); else if (food.protein >= 8) pt(positives, 'Bonne source de protéines', `${food.protein} g pour 100 g`, 'good');
  if (nova === 4) pt(negatives, 'Ultra-transformé', 'NOVA 4 : recette industrielle', 'bad'); else if (nova === 1) pt(positives, 'Aliment brut', 'NOVA 1 : peu ou pas transformé', 'good');
  const bad = additives.filter((a) => a.risk >= 2);
  if (!additives.length && p.additives_tags) pt(positives, 'Aucun additif', 'Liste d\'ingrédients simple', 'good');
  else if (bad.length) pt(negatives, bad.length > 1 ? `${bad.length} additifs à limiter` : 'Additif à limiter', bad.map((a) => a.code).join(', '), bad.some((a) => a.risk === 3) ? 'bad' : 'warn');
  if (organic) pt(positives, 'Label bio', 'Agriculture biologique', 'good');

  const detail = scoreProduct({ nutri, nutriEstimated, nova, additives: p.additives_tags ? additives : undefined, kcal: food.kcal, protein: food.protein, liquid: food.liquid, goal });
  const score = detail.score, v = tierFor(score);

  // Quantité maximale conseillée : un produit ne doit pas consommer plus de 30 % du plafond du jour pour chaque nutriment limité.
  const limits: { name: string; per100?: number; day: number }[] = [
    { name: 'sucres', per100: sugars, day: Math.max(50, (kcalTarget * 0.1) / 4) }, { name: 'graisses saturées', per100: satFat, day: (kcalTarget * 0.1) / 9 }, { name: 'sel', per100: salt, day: 5 },
  ];
  let grams: number | null = null, why = 'Aucun plafond nutritionnel dépassé.';
  for (const l of limits) if (l.per100 && l.per100 > 0) { const g = (l.day * 0.3 * 100) / l.per100; if (grams == null || g < grams) { grams = g; why = `Pour ne pas dépasser 30 % de ton plafond quotidien de ${l.name} (${Math.round(l.day)} g).`; } }
  let text: string;
  const occasional = nutri === 'e' || nutri === 'd' || nova === 4 || additives.some((a) => a.risk === 3);
  if (grams != null) { const g = Math.max(10, Math.round(grams / 5) * 5); grams = g; text = g >= 500 ? 'Pas de limite particulière' : `Jusqu'à ${g} g par jour`; } else text = 'Pas de limite particulière';
  if (occasional && (nutri === 'e' || additives.some((a) => a.risk === 3))) { text = 'Occasionnel : 1 fois par semaine maximum'; why = nutri === 'e' ? 'Nutri-Score E : à réserver aux plaisirs.' : 'Contient un additif à éviter.'; }
  else if (occasional) { text += ' · pas tous les jours'; why = 'Produit de qualité moyenne : à alterner avec des aliments bruts.'; }

  const prot100 = food.protein, kcal = food.kcal;
  const bulk = goal === 'loss' ? (prot100 >= 12 ? { ok: true, text: `Bon allié de ta perte de poids : ${prot100} g de protéines pour 100 g, ça cale et ça protège le muscle.` }
      : kcal >= 250 ? { ok: false, text: 'Beaucoup de calories dans une petite quantité : pèse ta portion.' }
      : food.liquid && kcal >= 20 ? { ok: false, text: 'Des calories à boire : elles calent peu.' }
      : kcal <= 100 ? { ok: true, text: 'Peu de calories pour sa quantité : pratique pour manger à ta faim.' } : { ok: true, text: 'Calories modérées : associe-le à une source de protéines.' })
    : goal === 'keep' ? (prot100 >= 12 ? { ok: true, text: `Bonne source de protéines : ${prot100} g pour 100 g, utile pour garder ton muscle.` } : { ok: kcal < 250, text: kcal < 250 ? 'S\'intègre facilement dans tes calories du jour.' : 'Dense en calories : surveille la portion pour garder ton poids.' })
    : prot100 >= 12 ? { ok: true, text: `Bon allié de ta prise de masse : ${prot100} g de protéines pour 100 g.` }
    : kcal >= 250 && prot100 < 6 ? { ok: false, text: 'Beaucoup de calories mais peu de protéines : utile en complément, pas en base.' }
    : kcal >= 150 ? { ok: true, text: 'Apporte des calories utiles pour ton surplus, à associer à une source de protéines.' }
    : { ok: false, text: 'Peu de calories : il ne t\'aidera pas à atteindre ton surplus.' };

  return {
    food, code: p.code, image: p.image_front_url ?? p.image_front_small_url, brand: p.brands?.split(',')[0], quantity: p.quantity, nutri, nutriEstimated, nova, eco: grade(p.ecoscore_grade),
    score, verdict: v.verdict, color: v.color, detail, category: [...(p.categories_tags ?? [])].reverse().find((t: string) => /^en:/.test(t)), positives, negatives, additives, ingredients: p.ingredients_text_fr || p.ingredients_text, allergens: (p.allergens_tags ?? []).map((t: string) => t.replace(/^[a-z]{2}:/, '')),
    labels, maxDaily: { grams, text, why }, bulk, per100,
  };
}

export async function fetchAnalysis(code: string, kcalTarget?: number, goal?: GoalKind): Promise<ProductAnalysis | null> {
  const r = await fetchT(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  const j = await r.json();
  return j.status === 1 ? analyse(j.product, kcalTarget, goal) : null;
}
/** « Mieux dans le même rayon » : produits courants en France, de la même catégorie, mieux notés par Holmos. */
export async function betterThan(a: ProductAnalysis, kcalTarget?: number, goal?: GoalKind): Promise<ProductAnalysis[]> {
  if (!a.category || a.score == null) return [];
  const r = await fetchT(`https://world.openfoodfacts.org/api/v2/search?categories_tags=${encodeURIComponent(a.category)}&countries_tags=en:france&sort_by=unique_scans_n&page_size=24&fields=${FIELDS}`);
  const j = await r.json(), seen = new Set<string>([a.food.name.toLowerCase()]);
  return ((j.products ?? []) as any[]).map((p) => (p.product_name ? analyse(p, kcalTarget, goal) : null))
    .filter((x): x is ProductAnalysis => !!x && !!x.code && x.code !== a.code && x.score != null && x.score >= a.score! + 8)
    .sort((x, y) => y.score! - x.score!)
    .filter((x) => { const k = x.food.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
}
/** Recherche textuelle -> liste de produits à choisir. */
export async function searchCandidates(q: string): Promise<Candidate[]> {
  const r = await fetchT(`https://fr.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=10&sort_by=unique_scans_n&fields=code,product_name,brands,image_front_small_url,nutriscore_grade`);
  const j = await r.json();
  return (j.products ?? []).filter((p: any) => p.product_name).map((p: any) => ({ code: p.code, name: p.product_name, brand: p.brands?.split(',')[0], image: p.image_front_small_url, nutri: grade(p.nutriscore_grade) }));
}
/** Photo d'un produit (face avant ou code-barres lisible) -> code-barres ou nom pour la recherche. */
export async function identifyProduct(base64: string): Promise<{ barcode?: string; query?: string }> {
  const j = await claudeJson([{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64 } }, { type: 'text', text: 'Photo d\'un produit alimentaire emballé. Réponds UNIQUEMENT en JSON : {"barcode":"chiffres du code-barres s\'il est lisible sinon null","query":"marque + nom exact du produit tel qu\'écrit sur l\'emballage, sinon null"}' }], 200);
  const b = typeof j.barcode === 'string' ? j.barcode.replace(/\D/g, '') : '';
  return { barcode: b.length >= 8 ? b : undefined, query: j.query || undefined };
}
