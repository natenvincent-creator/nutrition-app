import { Session, Sex } from '../types';
import { epley } from './suivi';

/**
 * Niveau de force selon le poids du corps et le sexe.
 * Repères : tables publiques de Strength Level (1RM par poids du corps, relevées le 23/12/2026), en livres.
 * Débutant, novice, intermédiaire, avancé, élite = plus fort que 5, 20, 50, 80 et 95 % des pratiquants qui y notent leurs charges.
 */
export type LiftKey = 'bench' | 'squat' | 'deadlift' | 'row-bar' | 'ohp';
export const STRENGTH_LIFTS: { id: LiftKey; name: string; the: string }[] = [
  { id: 'bench', name: 'Développé couché', the: 'au développé couché' }, { id: 'squat', name: 'Squat', the: 'au squat' }, { id: 'deadlift', name: 'Soulevé de terre', the: 'au soulevé de terre' },
  { id: 'row-bar', name: 'Rowing barre', the: 'au rowing barre' }, { id: 'ohp', name: 'Développé militaire', the: 'au développé militaire' },
];
export const LEVELS = ['Départ', 'Initié', 'Confirmé', 'Avancé', 'Élite'] as const;
const PCT = [5, 20, 50, 80, 95], LB = 0.45359237;
/** [poids du corps, débutant, novice, intermédiaire, avancé, élite] */
type Line = [number, number, number, number, number, number];
const TABLE: Record<Sex, Record<LiftKey, Line[]>> = {
  male: {
    bench: [[110, 60, 90, 128, 172, 221], [140, 89, 125, 170, 221, 276], [170, 118, 158, 208, 264, 324], [200, 144, 189, 243, 303, 367], [240, 177, 227, 285, 350, 419], [310, 229, 285, 351, 422, 497]],
    squat: [[110, 79, 120, 172, 234, 301], [140, 119, 168, 229, 300, 376], [170, 157, 213, 282, 359, 442], [200, 193, 255, 329, 413, 501], [240, 238, 307, 387, 477, 572], [310, 309, 387, 477, 576, 680]],
    deadlift: [[110, 101, 150, 211, 283, 361], [140, 146, 203, 274, 355, 442], [170, 188, 252, 330, 419, 513], [200, 227, 297, 382, 476, 576], [240, 275, 352, 443, 545, 652], [310, 351, 437, 538, 650, 766]],
    'row-bar': [[110, 50, 78, 115, 159, 207], [140, 76, 110, 153, 203, 257], [170, 100, 140, 187, 242, 302], [200, 124, 167, 219, 278, 341], [240, 153, 201, 257, 321, 389], [310, 199, 253, 316, 387, 460]],
    ohp: [[110, 33, 53, 79, 111, 147], [140, 51, 76, 107, 144, 183], [170, 69, 97, 132, 172, 216], [200, 86, 117, 155, 199, 245], [240, 107, 142, 183, 230, 280], [310, 141, 180, 227, 279, 333]],
  },
  female: {
    bench: [[90, 23, 44, 73, 110, 152], [120, 36, 61, 95, 137, 183], [150, 48, 77, 114, 159, 209], [180, 59, 91, 131, 179, 232], [220, 73, 107, 151, 202, 258], [260, 85, 122, 168, 222, 280]],
    squat: [[90, 44, 76, 118, 170, 228], [120, 63, 100, 148, 206, 269], [150, 80, 121, 174, 235, 303], [180, 95, 140, 196, 261, 332], [220, 114, 162, 222, 291, 366], [260, 130, 182, 245, 318, 396]],
    deadlift: [[90, 59, 97, 146, 205, 270], [120, 80, 123, 178, 242, 313], [150, 99, 146, 205, 274, 349], [180, 115, 166, 228, 301, 379], [220, 135, 189, 256, 332, 414], [260, 153, 210, 280, 359, 445]],
    'row-bar': [[90, 27, 48, 75, 108, 145], [120, 36, 59, 89, 125, 165], [150, 44, 69, 101, 139, 180], [180, 51, 77, 111, 150, 194], [220, 59, 87, 122, 164, 209], [260, 66, 96, 133, 176, 223]],
    ohp: [[90, 16, 30, 49, 73, 100], [120, 24, 41, 63, 89, 118], [150, 32, 50, 74, 102, 134], [180, 38, 58, 84, 114, 147], [220, 46, 68, 95, 127, 162], [260, 53, 76, 105, 139, 175]],
  },
};

/** Les cinq seuils (kg) à ce poids du corps : entre deux lignes on interpole, hors table on garde la ligne du bord. */
export function thresholds(lift: LiftKey, sex: Sex, bodyKg: number): number[] {
  const t = TABLE[sex][lift], bw = Math.max(t[0][0], Math.min(t[t.length - 1][0], bodyKg / LB));
  const i = Math.max(1, t.findIndex((l) => l[0] >= bw)), a = t[i - 1], b = t[i], k = (bw - a[0]) / (b[0] - a[0]);
  return [1, 2, 3, 4, 5].map((n) => (a[n] + (b[n] - a[n]) * k) * LB);
}

/** Au-delà de 12 répétitions, l'estimation d'une répétition maximale n'est plus fiable. */
export const MAX_REPS = 12;
/** Meilleure répétition maximale estimée sur un mouvement, et la série d'où elle vient. */
export function bestLift(sessions: Session[], id: string): { kg: number; weightKg: number; reps: number; date: string } | null {
  let best: { kg: number; weightKg: number; reps: number; date: string } | null = null;
  sessions.forEach((s) => s.exercises.forEach((e) => { if (e.exerciseId === id) e.sets.forEach((x) => {
    if (!(x.weightKg > 0) || x.reps < 1 || x.reps > MAX_REPS) return;
    const kg = epley(x.weightKg, x.reps);
    if (!best || kg > best.kg) best = { kg, weightKg: x.weightKg, reps: x.reps, date: s.date };
  }); }));
  return best;
}

export interface StrengthLevel { level: number; at: number; pct: number; next: { level: number; kg: number; missing: number; five: number } | null; marks: number[] }
/** Niveau (0 à 4), place sur l'échelle (0 à 5), part des pratiquants dépassés, et ce qu'il manque pour le niveau suivant. */
export function strengthLevel(lift: LiftKey, sex: Sex, bodyKg: number, oneRm: number): StrengthLevel {
  const m = thresholds(lift, sex, bodyKg), shown = m.map(Math.round), kg = Math.round(oneRm);
  // on compare les kilos arrondis, ceux qui sont affichés : « 113 sur 113 » est bien atteint
  const level = shown.slice(1).filter((x) => kg >= x).length;
  const lo = level ? shown[level] : 0, hi = level < 4 ? shown[level + 1] : shown[4] * 1.25;
  const at = level + Math.max(0, Math.min(0.98, (kg - lo) / (hi - lo)));
  const i = shown.filter((x) => kg >= x).length;
  const pct = i === 0 ? 0 : i === 5 ? 95 : Math.round(PCT[i - 1] + ((PCT[i] - PCT[i - 1]) * (kg - shown[i - 1])) / (shown[i] - shown[i - 1]));
  const goal = shown[level + 1];
  return { level, at, pct, marks: shown, next: level < 4 ? { level: level + 1, kg: goal, missing: goal - kg, five: Math.ceil(goal / (1 + 5 / 30) / 2.5) * 2.5 } : null };
}
