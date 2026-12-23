import { Profile } from '../types';

/**
 * Perdre, maintenir ou prendre. L'objectif se lit dans le rythme visé (`gainKgPerWeek`) : négatif, nul ou positif.
 * Une seule source, donc jamais un plan « prise » avec des calories de perte.
 */
export type GoalKind = 'gain' | 'keep' | 'loss';
export const kindOfRate = (r: number): GoalKind => (r > 0.01 ? 'gain' : r < -0.01 ? 'loss' : 'keep');
export const kindOf = (p: Pick<Profile, 'gainKgPerWeek'>): GoalKind => kindOfRate(p.gainKgPerWeek);
export const GOAL_NAME: Record<GoalKind, string> = { gain: 'Prise de masse', keep: 'Maintien', loss: 'Perte de poids' };

const f2 = (n: number) => String(Math.round(Math.abs(n) * 100) / 100).replace('.', ',');
/** « +0,5 », « −0,25 », « 0 ». */
export const signedRate = (r: number) => `${r > 0 ? '+' : r < 0 ? '−' : ''}${f2(r)}`;

export interface Pace { rate: number; title: string; sub: string }
const PACES: Record<GoalKind, Pace[]> = {
  gain: [{ rate: 0.25, title: 'Doux', sub: '+0,25 kg/sem. · le plus sec' }, { rate: 0.5, title: 'Modéré', sub: '+0,5 kg/sem. · le bon équilibre' }, { rate: 0.75, title: 'Rapide', sub: '+0,75 kg/sem. · plus de gras' }],
  keep: [],
  loss: [{ rate: -0.25, title: 'Doux', sub: '−0,25 kg/sem. · le plus facile à tenir' }, { rate: -0.5, title: 'Modéré', sub: '−0,5 kg/sem. · le bon équilibre' }, { rate: -0.75, title: 'Rapide', sub: '−0,75 kg/sem. · plus de faim, plus de fatigue' }],
};
/** Rythmes proposés. En perte, jamais plus de 1 % du poids par semaine, pour garder le muscle (Helms et al., 2014). */
export const pacesFor = (kind: GoalKind, weightKg: number) => PACES[kind].filter((p) => p.rate > 0 || -p.rate <= weightKg * 0.01);
export const defaultRate = (kind: GoalKind, weightKg: number) => (kind === 'keep' ? 0 : pacesFor(kind, weightKg).filter((p) => Math.abs(p.rate) <= 0.5).pop()?.rate ?? PACES[kind][0].rate);

export const MIN_BMI = 18.5, ADULT = 18;
/** Poids le plus bas proposé pour une taille (IMC 18,5), arrondi au demi-kilo supérieur. */
export const lowestKg = (heightCm: number) => Math.ceil(MIN_BMI * (heightCm / 100) ** 2 * 2) / 2;
export const canLose = (p: Pick<Profile, 'age' | 'heightCm' | 'weightKg'>) => p.age >= ADULT && p.weightKg > lowestKg(p.heightCm);
export const noLossReason = (p: Pick<Profile, 'age' | 'heightCm' | 'weightKg'>) => (p.age < ADULT ? 'Avant 18 ans, on ne perd pas de poids sans l\'avis d\'un médecin.' : `À ${p.heightCm} cm, ton poids est déjà au plus bas conseillé.`);

/** Poids visé proposé quand on choisit un objectif : l'ancien s'il va dans le bon sens, sinon 5 kg plus loin. */
export function targetFor(kind: GoalKind, p: Pick<Profile, 'weightKg' | 'heightCm' | 'targetKg'>): number {
  if (kind === 'keep') return p.weightKg;
  if (kind === 'gain') return p.targetKg > p.weightKg ? p.targetKg : p.weightKg + 5;
  const low = lowestKg(p.heightCm);
  return p.targetKg < p.weightKg && p.targetKg >= low ? p.targetKg : Math.max(low, p.weightKg - 5);
}

/** Ce qui empêche d'enregistrer un plan ; null s'il se tient. */
export function goalIssue(p: Pick<Profile, 'age' | 'heightCm' | 'weightKg' | 'targetKg' | 'gainKgPerWeek'>): string | null {
  const k = kindOf(p);
  if (k === 'gain' && p.targetKg <= p.weightKg) return 'Pour prendre du poids, ton poids visé doit être au-dessus de ton poids actuel.';
  if (k !== 'loss') return null;
  if (!canLose(p)) return noLossReason(p);
  if (p.targetKg >= p.weightKg) return 'Pour perdre du poids, ton poids visé doit être sous ton poids actuel.';
  if (p.targetKg < lowestKg(p.heightCm)) return `Ce poids visé est trop bas pour ta taille. Reste à ${String(lowestKg(p.heightCm)).replace('.', ',')} kg ou plus.`;
  return null;
}
