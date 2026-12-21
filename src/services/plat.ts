import { claudeJson, resolveFood } from './vision';
import { searchFoods } from '../lib/foodSearch';
import { Food } from '../types';
import { Plat, PlatPart, platFor } from '../data/plats';
import { SavedLine } from '../lib/mesPlats';

export interface PlatResult { lines: SavedLine[]; extras: { name: string; grams: number }[] }
const unit = (p: PlatPart) => ({ label: p.label, plural: p.plural, grams: p.unitG });

/** Plat type (raclette…) : composition habituelle, sans IA. */
export function fromTemplate(plat: Plat): PlatResult {
  const lines: SavedLine[] = [];
  for (const part of plat.parts) { const food = searchFoods(part.q, 1)[0]; if (food) lines.push({ food, grams: part.qty * part.unitG, unit: unit(part) }); }
  const extras = (plat.extras ?? []).map((e) => ({ name: e.q, grams: e.unitG * e.qty }));
  return { lines, extras };
}

/** Description libre : « raclette, 6 fromages, 4 patates, 3 œufs, du pain » -> lignes en unités concrètes, à relire. */
export async function describePlat(text: string): Promise<PlatResult> {
  const j = await claudeJson([{ type: 'text', text: `Un utilisateur décrit un repas complet en français : « ${text} ». Décompose-le en aliments avec des quantités en UNITÉS concrètes. Réponds UNIQUEMENT en JSON : {"items":[{"name":"aliment simple pour une base de données (ex. fromage à raclette, pomme de terre cuite, œuf cuit, pain)","qty":nombre d'unités,"unit":"nom de l'unité au singulier (ex. tranche, pièce, part, verre)","unitG":grammes d'une unité}],"extras":["ajouts souvent oubliés et plausibles pour ce repas (ex. charcuterie, beurre, vin, dessert), 3 maximum"]}. Poids d'une unité : tranche de fromage à raclette 30 g, pomme de terre moyenne cuite 100 g, œuf 60 g, tranche de pain 35 g, tranche de jambon 40 g, tranche de saucisson 12 g, verre de vin 125 g, part de pizza 120 g, cuillère à soupe d'huile 10 g. Si une quantité n'est pas dite, prends celle d'un adulte actif. Si seul un plat est nommé (ex. « raclette »), donne sa composition habituelle pour une personne. Pas de valeurs nutritionnelles. Garde la description telle quelle, n'invente pas d'aliments non évoqués dans items.` }], 900);
  const items = (j.items ?? []).filter((i: any) => i.name && i.qty > 0 && i.unitG > 0);
  const lines: SavedLine[] = [];
  for (const i of items) {
    const food: Food | null = await resolveFood(String(i.name));
    if (!food) continue;
    const u = String(i.unit || 'unité');
    lines.push({ food, grams: Math.round(i.qty * i.unitG), unit: { label: u, plural: u.endsWith('s') ? u : `${u}s`, grams: Math.round(i.unitG) } });
  }
  return { lines, extras: (j.extras ?? []).slice(0, 3).map((n: string) => ({ name: n, grams: 0 })) };
}
export { platFor };
