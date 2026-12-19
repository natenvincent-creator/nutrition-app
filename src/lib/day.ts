import { useMemo } from 'react';
import { useStore } from '../store';
import { dailyTargets, sum, today } from './nutrition';
import { Mood } from '../orb/types';

/** Part de la journée « normalement » écoulée pour les repas (7 h -> 22 h). */
export const expectedShare = (hour: number) => Math.max(0, Math.min(1, (hour - 7) / 15));
export const moodFor = (progress: number, hour: number): Mood => {
  const gap = expectedShare(hour) - progress;
  return gap > 0.35 ? 'angry' : gap > 0.18 ? 'late' : 'ok';
};
/** État du jour : cibles, mangé, avancement, humeur de l'orbe. */
export function useDay() {
  const { profile, meals, workouts, sessions } = useStore();
  const d = today();
  const hour = new Date().getHours();
  return useMemo(() => {
    const burned = workouts.filter((w) => w.date === d).reduce((a, w) => a + w.kcal, 0) + sessions.filter((x) => x.date === d).reduce((a, x) => a + x.kcal, 0);
    const target = dailyTargets(profile, burned);
    const todays = meals.filter((m) => m.date === d);
    const eaten = sum(todays);
    const progress = target.kcal ? eaten.kcal / target.kcal : 0;
    // nouvel utilisateur (aucun repas jamais noté) : Olos accueille, il ne gronde pas
    const fresh = !meals.some((m) => m.date < d) && !todays.length;
    return { target, eaten, burned, todays, progress, fresh, mood: fresh ? 'ok' as Mood : moodFor(progress, hour) };
  }, [profile, meals, workouts, sessions, d, hour]);
}
