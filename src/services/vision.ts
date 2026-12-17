import { DetectedItem, Food } from '../types';
import { AUTO_ADD_CONFIDENCE, matchFood } from '../lib/nutrition';
import { FOODS } from '../data/foods';
import { ciqualFoods } from '../data/ciqual';
import { searchOff } from './openFoodFacts';
import { getApiKey } from './secrets';

export interface AnalyzedItem extends DetectedItem { confidence: number; box?: [number, number, number, number]; food: Food | null } // box = x,y,w,h normalisés 0..1
export interface PhotoAnalysis { items: AnalyzedItem[]; confidence: number; autoAdd: boolean }

const MODEL = 'claude-sonnet-5-5';
const PROMPT = `Tu analyses la photo d'un repas. Réponds UNIQUEMENT par un JSON, sans texte autour :
{"items":[{"name":"nom d'aliment simple en français (ex. riz blanc cuit, blanc de poulet cuit)","grams":nombre estimé en grammes,"confidence":0..1,"box":[x,y,largeur,hauteur]}]}
box = rectangle approximatif de l'aliment dans l'image, valeurs normalisées 0..1. Un élément par aliment distinct (sauce, huile visible incluses). Ne donne AUCUNE valeur nutritionnelle.`;

/** Appel Claude vision (clé de l'utilisateur) : détecte aliments + grammes. Les valeurs nutritionnelles viennent ensuite des bases, jamais du modèle. */
/** Appel Claude (clé de l'utilisateur, stockée en trousseau) ; retourne le premier objet JSON de la réponse. */
export async function claudeText(content: any[], maxTokens = 800, system?: string): Promise<string> {
  const key = await getApiKey();
  if (!key) throw new Error("Ajoute ta clé API Claude dans Profil > Clé API.");
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, ...(system ? { system } : {}), messages: [{ role: 'user', content }] }),
  });
  if (!r.ok) throw new Error(r.status === 401 ? 'Clé API refusée (401).' : `Erreur API Claude (${r.status}).`);
  const j = await r.json();
  return j.content?.find((b: any) => b.type === 'text')?.text ?? '';
}
export async function claudeJson(content: any[], maxTokens = 800): Promise<any> {
  const text = await claudeText(content, maxTokens);
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('Réponse illisible, réessaie.');
  return JSON.parse(m[0]);
}
export async function detectItems(base64: string): Promise<{ name: string; grams: number; confidence: number; box?: [number, number, number, number] }[]> {
  const parsed = await claudeJson([{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64 } }, { type: 'text', text: PROMPT }]);
  return (parsed.items ?? []).filter((i: any) => i.name && i.grams > 0);
}

/** Résout un nom d'aliment dans la base locale (Ciqual) puis Open Food Facts. null = introuvable -> validation manuelle. */
export async function resolveFood(name: string): Promise<Food | null> {
  const local = matchFood(name, FOODS);
  if (local) return local;
  const cq = matchFood(name, ciqualFoods());
  if (cq) return cq;
  try { return matchFood(name, await searchOff(name, 6)) ?? null; } catch { return null; }
}

export async function analyzePhoto(base64: string): Promise<PhotoAnalysis> {
  const det = await detectItems(base64);
  const items: AnalyzedItem[] = await Promise.all(det.map(async (d) => ({ ...d, grams: Math.round(d.grams), food: await resolveFood(d.name), foodId: undefined })));
  const confidence = items.length ? Math.min(...items.map((i) => (i.food ? i.confidence : 0))) : 0;
  return { items, confidence, autoAdd: items.length > 0 && confidence >= AUTO_ADD_CONFIDENCE };
}
