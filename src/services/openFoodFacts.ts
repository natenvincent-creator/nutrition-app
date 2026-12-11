import { Food } from '../types';
/** Recherche par code-barres (API publique Open Food Facts). */
export async function fetchByBarcode(barcode: string): Promise<Food | null> {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=product_name,nutriments`);
  const j = await r.json();
  if (j.status !== 1) return null;
  const n = j.product.nutriments ?? {};
  return { id: `off-${barcode}`, barcode, name: j.product.product_name || barcode, per100g: true, source: 'off',
    kcal: Math.round(n['energy-kcal_100g'] ?? 0), protein: n.proteins_100g ?? 0, carbs: n.carbohydrates_100g ?? 0, fat: n.fat_100g ?? 0 };
}
