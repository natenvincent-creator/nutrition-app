import { Food } from '../types';
import raw from './ciqual.json';
/** Table Ciqual complète (Anses, licence ouverte Etalab 2.0), générée par scripts/import-ciqual.js. Vide tant que l'import n'a pas été lancé. */
export const CIQUAL_ATTRIBUTION = 'Source : Anses. Table de composition nutritionnelle des aliments Ciqual. ciqual.anses.fr';
type Row = (string | number | null)[];
let cache: Food[] | null = null;
export function ciqualFoods(): Food[] {
  if (cache) return cache;
  cache = (raw as Row[]).map((r) => {
    const micros: Food['micros'] = { fiber: r[6] as number, sugar: r[7] as number, sodium: r[8] as number, calcium: r[9] as number, iron: r[10] as number, magnesium: r[11] as number, zinc: r[12] as number, potassium: r[13] as number, vitD: r[14] as number, b12: r[15] as number };
    Object.keys(micros).forEach((k) => (micros as any)[k] == null && delete (micros as any)[k]);
    return { id: `ciqual-${r[0]}`, name: String(r[1]), per100g: true, source: 'ciqual', kcal: Math.round((r[2] as number) ?? 0), protein: (r[3] as number) ?? 0, carbs: (r[4] as number) ?? 0, fat: (r[5] as number) ?? 0, micros };
  });
  return cache;
}
