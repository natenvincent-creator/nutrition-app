import { ProgramExercise } from '../types';
import { setsPerMuscle } from '../lib/sessionReview';
import { BACK_KEYS, MuscleKey } from './muscles';

const BACK_ONLY = BACK_KEYS.filter((m) => !['traps', 'delts', 'forearms', 'calves'].includes(m));
/** Muscles à allumer sur la carte du corps : pleins pour les principaux, atténués pour les autres. */
export function litMuscles(ex: ProgramExercise[], col: string) {
  const l = setsPerMuscle(ex), max = l[0]?.[1] ?? 1;
  return Object.fromEntries(l.map(([m, n]) => [m, n >= max * 0.45 ? col : `${col}80`])) as Partial<Record<MuscleKey, string>>;
}
/** Face du corps qui montre le mieux la séance. */
export function bestSide(ex: ProgramExercise[]): 'face' | 'dos' {
  let b = 0, f = 0;
  for (const [m, n] of setsPerMuscle(ex)) { if (BACK_ONLY.includes(m)) b += n; else if (!BACK_KEYS.includes(m)) f += n; }
  return b > f ? 'dos' : 'face';
}
