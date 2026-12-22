import { useMemo } from 'react';
import { useStore } from '../store';
import { dailyTargets, sum, today } from './nutrition';
import { Mood } from '../orb/types';
import { estSessionKcal, likelyTrainingDay } from './plan';

/** Part de la journée « normalement » écoulée pour les repas (7 h -> 22 h). */
export const expectedShare = (hour: number) => Math.max(0, Math.min(1, (hour - 7) / 15));
export const moodFor = (progress: number, hour: number): Mood => {
  const gap = expectedShare(hour) - progress;
  return gap > 0.35 ? 'angry' : gap > 0.18 ? 'late' : 'ok';
};
/** État du jour : cibles, mangé, avancement, humeur de l'orbe. */
export function useDay() {
  const { profile, meals, workouts, sessions, programs, settings } = useStore();
  const d = today();
  const hour = new Date().getHours();
  return useMemo(() => {
    const burned = workouts.filter((w) => w.date === d).reduce((a, w) => a + w.kcal, 0) + sessions.filter((x) => x.date === d).reduce((a, x) => a + x.kcal, 0);
    // jour d'entraînement : la cible monte dès le matin de la séance prévue (déjà comptée dans `burned` une fois faite)
    const training = settings.adaptiveTargets !== false && likelyTrainingDay({ sessions, programs, profile }, d);
    const planned = training ? estSessionKcal(sessions) : 0;
    const target = dailyTargets(profile, burned + planned);
    const todays = meals.filter((m) => m.date === d);
    const eaten = sum(todays);
    const progress = target.kcal ? eaten.kcal / target.kcal : 0;
    // nouvel utilisateur (aucun repas jamais noté) : Olos accueille, il ne gronde pas
    const fresh = !meals.some((m) => m.date < d) && !todays.length;
    return { target, eaten, burned, planned, trainingDay: training, todays, progress, fresh, mood: fresh ? 'ok' as Mood : moodFor(progress, hour) };
  }, [profile, meals, workouts, sessions, programs, settings.adaptiveTargets, d, hour]);
}
