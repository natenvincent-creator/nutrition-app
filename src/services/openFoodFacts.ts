import { Food } from '../types';
import { fetchT } from './net';
const FIELDS = 'code,product_name,brands,nutriments,serving_quantity,serving_size,image_front_small_url,nutriscore_grade,quantity';

/** « 50 cl », « 1,5 L », « 4 x 125 g », « 330 ml » -> contenu total, taille d'un élément et liquide ou non. */
const parseQuantity = (q?: string): { total: number; each?: number; liquid: boolean } | null => {
  const m = String(q ?? '').toLowerCase().replace(',', '.').match(/^(?:(\d+)\s*[x×]\s*)?(\d+(?:\.\d+)?)\s*(kg|g|mg|ml|cl|dl|l)\b/);
  if (!m) return null;
  const k = { kg: 1000, g: 1, mg: 0.001, ml: 1, cl: 10, dl: 100, l: 1000 }[m[3] as 'g'];
  const each = +m[2] * k, n = m[1] ? +m[1] : 1;
  return { total: Math.round(each * n), each: m[1] ? Math.round(each) : undefined, liquid: ['ml', 'cl', 'dl', 'l'].includes(m[3]) };
};
const CONTAINERS: [RegExp, string, string][] = [
  [/canette|\bcan\b/i, 'canette', 'canettes'], [/yaourt|skyr|fromage blanc|dessert|creme|mousse|petit suisse|compote/i, 'pot', 'pots'],
  [/biscuit|cookie|gaufrette|galette/i, 'paquet', 'paquets'], [/tablette|chocolat/i, 'tablette', 'tablettes'], [/barre/i, 'barre', 'barres'],
  [/boisson|eau|jus|soda|cola|limonade|nectar|th[eé] glac|sirop|smoothie|lait|biere|vin|cidre/i, 'bouteille', 'bouteilles'], [/surgel|plat|salade|sandwich/i, 'barquette', 'barquettes'],
];
/** Portions « logiques » d'un produit : verre pour les boissons, contenant (bouteille, pot…), puis portion indiquée par la marque. Jamais de « 1 ml ». */
const portionsFor = (name: string, q: ReturnType<typeof parseQuantity>, sv: number, servingLabel?: string): Food['portions'] => {
  const out: NonNullable<Food['portions']> = [];
  const cont = q?.liquid ? (q.total <= 355 && /soda|cola|limonade|biere|energ|boisson|ice tea|th[eé]/i.test(name) ? CONTAINERS[0] : CONTAINERS.find(([, l]) => l === 'bouteille')!) : CONTAINERS.find(([re]) => re.test(name));
  const unit = q?.liquid ? 'ml' : 'g';
  if (q?.liquid) { out.push({ label: 'verre', grams: 200 }); }
  if (q && q.total > 0) {
    const one = q.each ?? q.total;
    if (cont && (q.each || q.total <= 2000)) out.push({ label: `${cont[1]} (${one >= 1000 ? `${one / 1000} ${q.liquid ? 'L' : 'kg'}`.replace('.', ',') : `${one} ${unit}`})`, grams: one });
    else if (q.each) out.push({ label: `unité (${one} ${unit})`, grams: one });
  }
  if (sv > 0 && !out.some((p) => Math.abs(p.grams - sv) < 3)) out.push({ label: `portion (${servingLabel && /\d/.test(servingLabel) ? servingLabel.replace(/\s+/g, ' ').trim() : `${sv} ${unit}`})`, grams: sv });
  if (q && !q.each && q.total > 0 && !cont && q.total <= 1500 && !out.some((p) => Math.abs(p.grams - q.total) < 3)) out.push({ label: `emballage entier (${q.total} ${unit})`, grams: q.total });
  return out.length ? out : undefined;
};
export const toFood = (p: any, code?: string): Food | null => {
  const n = p?.nutriments ?? {};
  const kcal = n['energy-kcal_100g'] ?? (n['energy_100g'] ? n['energy_100g'] / 4.184 : undefined);
  if (kcal == null) return null;
  const barcode = code ?? p.code;
  const sv = Number(p.serving_quantity);
  const micros: Food['micros'] = { fiber: n.fiber_100g, sugar: n.sugars_100g, sodium: n.sodium_100g != null ? n.sodium_100g * 1000 : undefined, calcium: n.calcium_100g != null ? n.calcium_100g * 1000 : undefined, iron: n.iron_100g != null ? n.iron_100g * 1000 : undefined };
  Object.keys(micros).forEach((k) => (micros as any)[k] == null && delete (micros as any)[k]);
  return { id: `off-${barcode}`, barcode, name: [p.product_name, p.brands?.split(',')[0]].filter(Boolean).join(' · ') || String(barcode), per100g: true, source: 'off', image: p.image_front_small_url || undefined, nutri: /^[a-e]$/.test(p.nutriscore_grade ?? '') ? String(p.nutriscore_grade).toUpperCase() : undefined,
    kcal: Math.round(kcal), protein: +(n.proteins_100g ?? 0), carbs: +(n.carbohydrates_100g ?? 0), fat: +(n.fat_100g ?? 0), micros,
    liquid: parseQuantity(p.quantity)?.liquid || undefined,
    portions: portionsFor(String(p.product_name ?? ''), parseQuantity(p.quantity), sv, p.serving_size) };
};
/** Recherche par code-barres (API publique Open Food Facts). */
export async function fetchByBarcode(barcode: string): Promise<Food | null> {
  const r = await fetchT(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${FIELDS}`);
  const j = await r.json();
  return j.status === 1 ? toFood(j.product, barcode) : null;
}
/** Recherche textuelle (français en priorité). */
export async function searchOff(q: string, limit = 5): Promise<Food[]> {
  const r = await fetchT(`https://fr.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=${limit}&fields=${FIELDS}`);
  const j = await r.json();
  return (j.products ?? []).map((p: any) => toFood(p)).filter(Boolean) as Food[];
}
