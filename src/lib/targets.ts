import { Macros, Profile, Session, WorkoutEntry } from '../types';
import { dailyTargets } from './nutrition';
import { estSessionKcal } from './plan';

/**
 * Objectifs de calories : une seule source pour toute l'app.
 * - jour de repos : `dailyTargets(profile)` ;
 * - un jour donné : repos + calories brûlées ce jour-là (séances et sport) ;
 * - jour de séance « type » : repos + moyenne des dernières séances ;
 * - moyenne d'une période : moyenne des objectifs de chaque jour, pour comparer un jour à SON objectif.
 */
export const burnedOn = (date: string, sessions: Session[], workouts: WorkoutEntry[] = []) =>
  workouts.filter((w) => w.date === date).reduce((a, w) => a + w.kcal, 0) + sessions.filter((s) => s.date === date).reduce((a, s) => a + (s.kcal || 0), 0);

export const targetOn = (profile: Profile, date: string, sessions: Session[], workouts: WorkoutEntry[] = []): Macros =>
  dailyTargets(profile, burnedOn(date, sessions, workouts));

export function targetAvg(profile: Profile, days: string[], sessions: Session[], workouts: WorkoutEntry[] = []): Macros {
  const list = days.map((d) => targetOn(profile, d, sessions, workouts)), n = Math.max(1, list.length);
  const mean = (k: keyof Macros) => Math.round(list.reduce((a, t) => a + t[k], 0) / n);
  return { kcal: mean('kcal'), protein: mean('protein'), carbs: mean('carbs'), fat: mean('fat') };
}

/** Les deux chiffres de « Mon plan » : jour de repos et jour de séance (null sans séance connue). */
export function planTargets(profile: Profile, sessions: Session[], adaptive = true): { rest: Macros; training: Macros | null } {
  return { rest: dailyTargets(profile), training: adaptive && sessions.length ? dailyTargets(profile, estSessionKcal(sessions)) : null };
}
