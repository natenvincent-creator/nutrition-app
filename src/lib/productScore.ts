import { GoalKind } from './goal';
/**
 * Note Holmos d'un produit, sur 100 : plus c'est haut, mieux c'est. Calcul pur (testé dans tests/productScore.test.ts).
 * Quatre familles de points, toutes montrées à l'écran : qualité nutritionnelle 40, transformation 20, additifs 20, ton objectif de poids 20.
 * Une famille non renseignée est retirée du total au lieu d'être devinée ; sans qualité nutritionnelle, pas de note.
 */
export type ScoreKey = 'nutrition' | 'nova' | 'additives' | 'bulk';
export interface ScorePart { key: ScoreKey; label: string; pts: number | null; max: number; why: string }
export interface ProductScore { score: number | null; parts: ScorePart[]; known: number; cap?: string }
export interface ScoreInput {
  nutri?: 'a' | 'b' | 'c' | 'd' | 'e'; nutriEstimated?: boolean; nova?: number;
  /** undefined : liste inconnue ; [] : aucun additif. */
  additives?: { code: string; risk: 0 | 1 | 2 | 3 }[];
  kcal: number; protein: number; liquid?: boolean; goal?: GoalKind;
}
const NUTRI = { a: 40, b: 33, c: 23, d: 12, e: 3 } as const;
const NOVA: Record<number, [number, string]> = { 1: [20, 'Aliment brut ou presque'], 2: [17, 'Ingrédient de cuisine'], 3: [12, 'Transformé'], 4: [4, 'Ultra-transformé'] };
const MALUS = [0, 1, 4, 9];
const cl = (x: number) => Math.max(0, Math.min(1, x));
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

const GOAL_LABEL: Record<GoalKind, string> = { gain: 'Ta prise de masse', keep: 'Ton maintien', loss: 'Ta perte de poids' };
/** Utile pour ton objectif : part de protéines d'abord ; sinon, si la qualité suit, énergie dense en prise et aliment léger en perte. */
function bulkPart(x: ScoreInput): ScorePart {
  const goal = x.goal ?? 'gain';
  const base = { key: 'bulk' as const, label: GOAL_LABEL[goal], max: 20 };
  if (x.kcal < 5) return { ...base, pts: null, why: 'Sans calories : ne compte pas' };
  const share = (x.protein * 4) / x.kcal;
  const prot = 20 * cl(share / 0.3);
  const good = !x.nutri || 'abc'.includes(x.nutri);
  if (goal !== 'gain') {
    const fit = x.liquid || !good ? 0 : goal === 'loss' ? 16 * cl((300 - x.kcal) / 220) : 12;
    return { ...base, pts: Math.round(Math.max(prot, fit)), why: share >= 0.3 ? 'Très riche en protéines' : prot >= fit && share >= 0.15 ? 'Bonne part de protéines' : fit >= 6 ? (goal === 'loss' ? 'Peu de calories pour sa quantité' : 'Convient à un poids stable') : goal === 'loss' ? 'Beaucoup de calories, peu de protéines' : 'Peu de protéines pour ses calories' };
  }
  const energy = x.liquid || !good ? 0 : 12 * cl((x.kcal - 100) / 250);
  const pts = Math.round(Math.max(prot, energy));
  const why = share >= 0.3 ? 'Très riche en protéines' : prot >= energy && share >= 0.15 ? 'Bonne part de protéines' : energy >= 6 ? 'Énergie utile pour ton surplus' : 'Peu de protéines pour ses calories';
  return { ...base, pts, why };
}

export function scoreProduct(x: ScoreInput): ProductScore {
  const adds = x.additives, worst = adds?.filter((a) => a.risk === 3) ?? [], watch = adds?.filter((a) => a.risk >= 2).length ?? 0;
  const parts: ScorePart[] = [
    { key: 'nutrition', label: 'Qualité nutritionnelle', max: 40, pts: x.nutri ? NUTRI[x.nutri] : null, why: x.nutri ? `Nutri-Score ${x.nutri.toUpperCase()}${x.nutriEstimated ? ', estimé par Holmos' : ''}` : 'Non renseignée' },
    { key: 'nova', label: 'Transformation', max: 20, pts: x.nova && NOVA[x.nova] ? NOVA[x.nova][0] : null, why: x.nova && NOVA[x.nova] ? NOVA[x.nova][1] : 'Non renseignée' },
    { key: 'additives', label: 'Additifs', max: 20, pts: adds ? Math.max(0, 20 - adds.reduce((s, a) => s + MALUS[a.risk], 0)) : null,
      why: !adds ? 'Non renseignés' : !adds.length ? 'Aucun additif' : watch ? `${plural(adds.length, 'additif', 'additifs')}, dont ${watch} à limiter` : `${plural(adds.length, 'additif', 'additifs')} sans gros souci` },
    bulkPart(x),
  ];
  const on = parts.filter((p) => p.pts != null), known = on.reduce((s, p) => s + p.max, 0);
  if (!x.nutri) return { score: null, parts, known };
  let score = Math.round((on.reduce((s, p) => s + p.pts!, 0) / known) * 100), cap: string | undefined;
  if (worst.length && score > 49) { score = 49; cap = `Note plafonnée à 49 : contient ${worst.map((a) => a.code).join(', ')}, à éviter.`; }
  return { score, parts, known, cap };
}

export interface Tier { verdict: string; color: string; line: string }
export const tierFor = (s: number | null): Tier =>
  s == null ? { verdict: 'Note indisponible', color: '#B9B4C8', line: 'Il manque des informations sur ce produit pour le noter honnêtement.' }
    : s >= 75 ? { verdict: 'Excellent choix', color: '#8FD9B6', line: 'Tu peux en faire une base de tes repas.' }
      : s >= 50 ? { verdict: 'Bon choix', color: '#C6DC8E', line: 'Il a sa place dans ta semaine.' }
        : s >= 25 ? { verdict: 'De temps en temps', color: '#E9B872', line: 'Pour le plaisir, pas pour tous les jours.' }
          : { verdict: 'À limiter', color: '#F08A6C', line: 'Garde-le pour une vraie occasion.' };

/** Ce qu'Olos retient : le point qui porte la note, puis celui qui la freine. */
export function scoreSentence(s: ProductScore): string {
  const t = tierFor(s.score);
  if (s.score == null) return t.line;
  const on = s.parts.filter((p) => p.pts != null).map((p) => ({ p, k: p.pts! / p.max })).sort((a, b) => b.k - a.k);
  const low = (x: string) => (/^Nutri/.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1));
  const bad = on[on.length - 1], best = on.find(({ p }) => p.key !== 'additives' || p.why === 'Aucun additif') ?? on[0]; // « 3 additifs » n'est jamais un point fort
  if (bad.k >= 0.75) return `${best.p.why}. ${t.line}`;
  if (best.k < 0.5) return `Ce qui le freine : ${low(bad.p.why)}. ${t.line}`;
  return `Son point fort : ${low(best.p.why)}. Son point faible : ${low(bad.p.why)}.`;
}

/** Repères pour 100 g (faible, moyen, élevé), seuils des feux nutritionnels britanniques (FSA) ; moitié pour les boissons. */
const BANDS = { sugars: [5, 22.5], satFat: [1.5, 5], salt: [0.3, 1.5] } as const;
export type BandKey = keyof typeof BANDS;
export function bandFor(k: BandKey, v: number, liquid?: boolean): { level: 0 | 1 | 2; label: string; at: number } {
  const [a, b] = BANDS[k].map((x) => (liquid ? x / 2 : x));
  const level = v <= a ? 0 : v <= b ? 1 : 2;
  const at = level === 0 ? (v / a) / 3 : level === 1 ? (1 + (v - a) / (b - a)) / 3 : (2 + cl((v - b) / b)) / 3; // place sur la jauge, 0 à 1
  return { level, label: ['Faible', 'Moyen', 'Élevé'][level], at: Math.min(0.98, Math.max(0.02, at)) };
}
