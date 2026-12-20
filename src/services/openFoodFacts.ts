import { Food } from '../types';
import { fetchT } from './net';
const FIELDS = 'code,product_name,brands,nutriments,serving_quantity,serving_size,image_front_small_url,nutriscore_grade';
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
    portions: sv > 0 ? [{ label: p.serving_size || `1 portion (${sv} g)`, grams: sv }] : undefined };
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
