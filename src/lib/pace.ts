import { GoalKind } from './goal';
import { Mood } from '../orb/types';

/** Part de la journée « normalement » écoulée pour les repas et l'eau (7 h -> 22 h). */
export const expectedShare = (hour: number) => Math.max(0, Math.min(1, (hour - 7) / 15));
/** En perte, manger moins n'est pas un retard : Olos ne s'inquiète que d'un vrai dépassement. En maintien, il ne se fâche pas. */
export const moodFor = (progress: number, hour: number, kind: GoalKind = 'gain'): Mood => {
  if (kind !== 'gain' && progress > 1.1) return 'late';
  if (kind === 'loss') return 'ok';
  const gap = expectedShare(hour) - progress;
  return gap > 0.35 && kind === 'gain' ? 'angry' : gap > 0.18 ? 'late' : 'ok';
};
