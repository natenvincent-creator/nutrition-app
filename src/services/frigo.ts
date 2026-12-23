import { PANTRY } from '../data/pantry';
import { claudeJson } from './vision';

/** Photo du frigo ou du placard : l'IA ne fait que reconnaître des ingrédients, dans la liste de la Cuisine. Les recettes, elles, sont déjà écrites. */
const KEYS = Object.keys(PANTRY).filter((k) => PANTRY[k].shop !== 'base');
export async function readFridge(base64: string): Promise<string[]> {
  const list = KEYS.map((k) => `${k} = ${PANTRY[k].name}`).join('\n');
  const j = await claudeJson([{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64 } }, { type: 'text', text: `Voici la photo d'un frigo, d'un placard ou de courses. Quels ingrédients de cette liste vois-tu ?
${list}
Réponds UNIQUEMENT par un JSON : {"keys":["cle1","cle2"]}. N'utilise que les clés de la liste (la partie avant le signe =). N'ajoute un ingrédient que si tu le vois vraiment ou si son emballage est lisible.` }], 700);
  return Array.from(new Set((Array.isArray(j.keys) ? j.keys : []).filter((k: unknown): k is string => typeof k === 'string' && KEYS.includes(k))));
}
