import { DetectedItem, Food } from '../types';
import { AUTO_ADD_CONFIDENCE, matchFood } from '../lib/nutrition';
import { allFoods, loadFoodCache, rememberFoods, searchFoods } from '../lib/foodSearch';
import { searchOff } from './openFoodFacts';
import { getApiKey } from './secrets';
import { HAS_BACKEND, SUPABASE_URL, SUPABASE_ANON } from '../config';
import { getClient } from './cloud';
import { fetchT, isOnline, OfflineError } from './net';

export interface AnalyzedItem extends DetectedItem { confidence: number; box?: [number, number, number, number]; food: Food | null } // box = x,y,w,h normalisés 0..1
export interface PhotoAnalysis { items: AnalyzedItem[]; confidence: number; autoAdd: boolean }

// Modèle rapide et économique par défaut ; Sonnet seulement quand la requête contient une image (photo de plat).
const MODEL_FAST = 'claude-haiku-5-5', MODEL_VISION = 'claude-sonnet-5-5';
const PROMPT = `Tu analyses la photo d'un repas. Réponds UNIQUEMENT par un JSON, sans texte autour :
{"items":[{"name":"nom d'aliment simple en français (ex. riz blanc cuit, blanc de poulet cuit)","grams":nombre estimé en grammes,"confidence":0..1,"box":[x,y,largeur,hauteur]}]}
box = rectangle approximatif de l'aliment dans l'image, valeurs normalisées 0..1. Un élément par aliment distinct (sauce, huile visible incluses). Ne donne AUCUNE valeur nutritionnelle.`;

/** Appel Claude vision (clé de l'utilisateur) : détecte aliments + grammes. Les valeurs nutritionnelles viennent ensuite des bases, jamais du modèle. */
/** Appel Claude (clé de l'utilisateur, stockée en trousseau) ; retourne le premier objet JSON de la réponse. */
export async function claudeText(content: any[], maxTokens = 800, system?: string): Promise<string> {
  const hasImage = content.some((b) => b?.type === 'image');
  const messages = [{ role: 'user', content }];
  if (!isOnline()) throw new OfflineError("Olos a besoin du réseau pour ça. Tout le reste fonctionne hors-ligne.");
  let r: Response;
  if (HAS_BACKEND) {
    // Production : proxy Supabase (clé Claude côté serveur, quota par utilisateur).
    const cl = await getClient();
    let session = (await cl?.auth.getSession())?.data.session;
    if (!session || (session.user as any)?.is_anonymous) throw Object.assign(new Error('Connecte-toi pour utiliser Olos.'), { status: 401 });
    const call = (token: string) => fetchT(`${SUPABASE_URL}/functions/v1/ia`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, apikey: SUPABASE_ANON },
      body: JSON.stringify({ max_tokens: maxTokens, ...(system ? { system } : {}), messages }),
    }, 60000);
    r = await call(session.access_token);
    // Jeton expiré ou refusé : on rafraîchit la session une fois et on réessaie avant de conclure.
    if (r.status === 401) {
      const ref = await cl?.auth.refreshSession().catch(() => null);
      if (ref?.data.session) { session = ref.data.session; r = await call(session.access_token); }
    }
    // Connecté mais refusé par la passerelle Supabase (« Invalid JWT ») : réglage serveur, pas un problème de compte.
    if (r.status === 401) {
      const e = await r.clone().json().catch(() => null);
      if (/invalid jwt|legacy_jwt/i.test(`${e?.code ?? ''} ${e?.message ?? ''}`)) throw Object.assign(new Error('Erreur IA (401) : jeton refusé par le serveur.'), { status: 503, detail: 'gateway_jwt' });
      if (/invalid_token/i.test(String(e?.why ?? ''))) throw Object.assign(new Error(`Erreur IA (401) : ${String(e.why).slice(0, 100)}`), { status: 503, detail: 'gateway_jwt', why: e.why });
    }
    if (!r.ok) { const e = await r.json().catch(() => null); const detail = typeof e?.error === 'string' ? e.error : (e?.error?.message ?? e?.message ?? e?.msg); const fr = typeof e?.error === 'string'; throw Object.assign(new Error(fr ? detail : `Erreur IA (${r.status})${detail ? ` : ${String(detail).slice(0, 120)}` : '.'}`), { status: r.status, detail }); }
  } else {
    // Secours : clé personnelle de l'utilisateur, stockée dans le trousseau.
    const key = await getApiKey();
    if (!key) throw new Error("Ajoute ta clé API Claude dans Profil > Clé API.");
    r = await fetchT('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: hasImage ? MODEL_VISION : MODEL_FAST, max_tokens: maxTokens, ...(system ? { system } : {}), messages }),
    }, 60000);
    if (!r.ok) throw new Error(r.status === 401 ? 'Clé API refusée (401).' : `Erreur API Claude (${r.status}).`);
  }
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
  await loadFoodCache();
  const found = searchFoods(name, 1)[0] ?? matchFood(name, allFoods());
  if (found) return found;
  try { const off = await searchOff(name, 8); rememberFoods(off); return matchFood(name, off) ?? null; } catch { return null; }
}

export async function analyzePhoto(base64: string): Promise<PhotoAnalysis> {
  const det = await detectItems(base64);
  const items: AnalyzedItem[] = await Promise.all(det.map(async (d) => ({ ...d, grams: Math.round(d.grams), food: await resolveFood(d.name), foodId: undefined })));
  const confidence = items.length ? Math.min(...items.map((i) => (i.food ? i.confidence : 0))) : 0;
  return { items, confidence, autoAdd: items.length > 0 && confidence >= AUTO_ADD_CONFIDENCE };
}
