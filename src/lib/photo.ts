/**
 * Page photo : calculs purs (testés dans tests/photo.test.ts).
 * Placement des cadres sur l'image affichée, étiquettes reliées aux aliments, question sur la matière grasse, correction en une phrase.
 */
export type Box = [number, number, number, number]; // x, y, largeur, hauteur, normalisés 0..1 dans la photo
export interface Size { w: number; h: number }
export interface Point { x: number; y: number }

/** Rectangle à l'écran d'un cadre détecté, quand la photo remplit la vue (« cover ») : mêmes bords coupés que l'image. */
export function boxOnScreen(box: Box, img: Size, view: Size) {
  const k = Math.max(view.w / img.w, view.h / img.h);
  const dx = (view.w - img.w * k) / 2, dy = (view.h - img.h * k) / 2;
  return { x: dx + box[0] * img.w * k, y: dy + box[1] * img.h * k, w: box[2] * img.w * k, h: box[3] * img.h * k };
}

/** Cadre exploitable renvoyé par le modèle ? (4 nombres, dans l'image, non vide) */
export const validBox = (b: unknown): b is Box =>
  Array.isArray(b) && b.length === 4 && b.every((n) => typeof n === 'number' && isFinite(n)) && b[2] > 0 && b[3] > 0 && b[0] >= -0.05 && b[1] >= -0.05 && b[0] < 1 && b[1] < 1;

/** De combien remonter la photo pour que les aliments soient au milieu de la zone libre, sans jamais découvrir le bas de l'image. */
export function liftFor(ys: { y: number; h: number }[], top: number, bottom: number, viewH: number) {
  if (!ys.length) return 0;
  const a = Math.min(...ys.map((b) => b.y)), z = Math.max(...ys.map((b) => b.y + b.h));
  return Math.round(Math.max(0, Math.min((a + z) / 2 - (top + bottom) / 2, viewH - bottom)));
}

export interface Label { i: number; side: 'l' | 'r'; left: number; top: number; w: number; anchor: Point }
export const LABEL = { w: 136, h: 48, gap: 8, margin: 12, max: 5 };
/** Nom court pour l'étiquette : « Blanc de poulet cuit » devient « Blanc de poulet ». */
export const shortName = (name: string) => name.replace(/\s+cuite?s?$/i, '') || name;
/** Largeur juste suffisante pour le texte, pour cacher le moins possible la photo. */
export const labelWidth = (text: string) => Math.round(Math.max(78, Math.min(LABEL.w, 28 + text.length * 7.3)));
/**
 * Étiquettes sur deux colonnes, de part et d'autre de l'assiette : chacune du côté de son aliment,
 * la première un peu au-dessus de lui, les suivantes à sa hauteur, sans jamais se recouvrir ni sortir de la zone libre. Ce qui ne tient pas passe dans la liste.
 */
export function placeLabels(anchors: { i: number; x: number; y: number; w?: number }[], zone: { w: number; top: number; bottom: number }): Label[] {
  const { w: LW, h: LH, gap, margin, max } = LABEL;
  const perSide = Math.max(0, Math.min(3, Math.floor((zone.bottom - zone.top + gap) / (LH + gap))));
  const cols: Record<'l' | 'r', typeof anchors> = { l: [], r: [] };
  // les plus à gauche et les plus à droite choisissent leur côté d'abord
  [...anchors].sort((a, b) => Math.abs(b.x - zone.w / 2) - Math.abs(a.x - zone.w / 2)).slice(0, max).forEach((a) => {
    // aliment presque au milieu : la colonne la moins remplie
    const mid = Math.abs(a.x - zone.w / 2) < 32 && cols.l.length !== cols.r.length;
    const want = mid ? (cols.l.length < cols.r.length ? 'l' : 'r') : a.x < zone.w / 2 ? 'l' : 'r', other = want === 'l' ? 'r' : 'l';
    const side = cols[want].length < perSide ? want : cols[other].length < perSide ? other : null;
    if (side) cols[side].push(a);
  });
  return (['l', 'r'] as const).flatMap((side) => {
    const col = cols[side].sort((a, b) => a.y - b.y);
    const tops: number[] = [];
    col.forEach((a, k) => { tops[k] = Math.max(k ? tops[k - 1] + LH + gap : zone.top, a.y - (k ? LH / 2 : LH + 26)); });
    // débordement en bas : on remonte la colonne depuis la dernière étiquette
    for (let k = col.length - 1; k >= 0; k--) tops[k] = Math.min(tops[k], (k === col.length - 1 ? zone.bottom : tops[k + 1] - gap) - LH);
    return col.map((a, k) => ({ i: a.i, side, w: a.w ?? LW, left: side === 'l' ? margin : zone.w - margin - (a.w ?? LW), top: tops[k], anchor: { x: a.x, y: a.y } }));
  });
}

const norm = (t: string) => t.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const FAT = /\b(huile|beurre|margarine|creme|mayonnaise|vinaigrette|sauce|pesto|ghee|saindoux)\b/;
/** Déjà gras ou cuit sans matière grasse : la question n'apprendrait rien. */
const DRY = /\b(vapeur|bouilli\w*|poche\w*|dur|durs|coque|mollet|cru|crue|crus|crues|fume\w*|jambon|tartare|frite?s?|nuggets?|pane\w*|naturel|boite|soupe|salade|carottes? rapees?)\b/;
const COOKED: [RegExp, string][] = [
  [/\bpoulet\b/, 'le poulet'], [/\bdinde\b/, 'la dinde'], [/\bsteaks?\b/, 'le steak'], [/\bboeuf\b/, 'le bœuf'], [/\bveau\b/, 'le veau'], [/\bporc\b/, 'le porc'],
  [/\bcanard\b/, 'le canard'], [/\bagneau\b/, "l'agneau"], [/\bsaumon\b/, 'le saumon'], [/\bcabillaud\b/, 'le cabillaud'], [/\bcolin\b/, 'le colin'], [/\bthon\b/, 'le thon'],
  [/\bcrevettes?\b/, 'les crevettes'], [/\bpoisson\b/, 'le poisson'], [/\bomelette\b/, "l'omelette"], [/\boeufs?\b/, 'les œufs'], [/\btofu\b/, 'le tofu'],
  [/\bchampignons?\b/, 'les champignons'], [/\bcourgettes?\b/, 'les courgettes'], [/\baubergines?\b/, 'les aubergines'], [/\bpoivrons?\b/, 'les poivrons'], [/\bpommes? de terre\b/, 'les pommes de terre'],
];
/** L'aliment dont la cuisson peut cacher du gras (« le poulet »), ou null si la question est inutile. */
export function fatQuestion(items: { name: string }[]): string | null {
  const names = items.map((i) => norm(i.name));
  if (names.some((n) => FAT.test(n))) return null;
  for (const [re, label] of COOKED) if (names.some((n) => re.test(n) && !DRY.test(n))) return label;
  return null;
}

export interface Corrected<T> { item: T | null; name: string; grams: number; changed: boolean }
/**
 * Applique la réponse d'Olos à une correction (« c'est de la dinde, avec de l'huile »).
 * `from` = numéro de l'ancien aliment (1, 2, 3…), absent pour un ajout. Un aliment gardé conserve sa fiche et sa place sur la photo.
 */
export function mergeCorrection<T extends { name: string; grams: number }>(prev: T[], parsed: any): Corrected<T>[] {
  if (!Array.isArray(parsed?.items)) throw new Error('Réponse illisible, réessaie.');
  const used = new Set<number>();
  return parsed.items.flatMap((r: any) => {
    const name = typeof r?.name === 'string' ? r.name.trim() : '', grams = Math.round(Number(r?.grams));
    if (!name || !(grams > 0)) return [];
    const k = Number(r.from) - 1;
    const item = Number.isInteger(k) && prev[k] && !used.has(k) ? prev[k] : null;
    if (item) used.add(k);
    return [{ item, name, grams: Math.min(grams, 3000), changed: !item || norm(item.name) !== norm(name) }];
  });
}

/** « Ajouter au déjeuner », « Ajouter à la collation »… selon le nom du créneau. */
export function addTitle(slot: string) {
  const n = norm(slot);
  if (/^(petit|dej|din|gout|brunch|souper)/.test(n)) return `Ajouter au ${slot.charAt(0).toLowerCase()}${slot.slice(1)}`;
  if (/^collation/.test(n)) return `Ajouter à la ${slot.toLowerCase()}`;
  return `Ajouter (${slot})`;
}
