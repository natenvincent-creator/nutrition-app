import { ProgramExercise } from '../types';
import { ReadyGear } from './readySessions';
import { info, liftName } from './liftInfo';

/**
 * Programmes complets : des séances qui se répondent sur la semaine, selon le matériel et le nombre de jours.
 * Repères (ACSM 2026) : chaque grand muscle au moins deux fois par semaine, autour de dix séries par semaine quand le temps le permet.
 */
export type DaysPerWeek = 2 | 3 | 4 | 5;
type Ex = [id: string, sets: number, reps: number];
export interface PlanSession { id: string; name: string; ex: Ex[] }

const S = (id: string, name: string, ...ex: Ex[]): PlanSession => ({ id, name, ex });
const SESSIONS: Record<ReadyGear, Record<string, PlanSession>> = {
  salle: {
    a: S('a', 'Corps entier A', ['squat', 3, 8], ['bench', 3, 8], ['row-cable', 3, 10], ['leg-curl', 3, 12], ['lat-raise', 3, 15], ['crunch-machine', 2, 12]),
    b: S('b', 'Corps entier B', ['rdl', 3, 8], ['ohp-db', 3, 10], ['lat-pull', 3, 10], ['leg-press', 3, 10], ['chest-press', 3, 10], ['curl-db', 2, 12], ['tri-ext', 2, 12]),
    c: S('c', 'Corps entier C', ['leg-press', 3, 10], ['bench-inc', 3, 10], ['seal-row', 3, 10], ['legcurl-seated', 3, 12], ['lat-raise', 3, 15], ['calf', 3, 12]),
    h1: S('h1', 'Haut du corps A', ['bench', 4, 8], ['row-cable', 4, 10], ['ohp-db', 3, 10], ['lat-pull', 3, 10], ['tri-ext', 3, 12], ['curl-db', 3, 12]),
    b1: S('b1', 'Bas du corps A', ['squat', 4, 8], ['leg-curl', 4, 12], ['leg-press', 3, 10], ['calf', 4, 12], ['crunch-machine', 3, 12]),
    h2: S('h2', 'Haut du corps B', ['bench-inc', 4, 10], ['lat-pull', 4, 10], ['chest-press', 3, 10], ['seal-row', 3, 10], ['lat-raise', 4, 15], ['hammer', 2, 12]),
    b2: S('b2', 'Bas du corps B', ['rdl', 4, 8], ['leg-press', 4, 10], ['hip-thrust', 3, 10], ['legcurl-seated', 3, 12], ['calf', 4, 12]),
    p: S('p', 'Poussée', ['bench', 4, 8], ['ohp-db', 3, 10], ['chest-press-inc', 3, 10], ['lat-raise', 3, 15], ['tri-ext', 3, 12]),
    t: S('t', 'Tirage', ['lat-pull', 4, 10], ['row-cable', 4, 10], ['seal-row', 2, 12], ['rear-machine', 3, 15], ['curl-db', 3, 12]),
    j: S('j', 'Jambes', ['squat', 4, 8], ['rdl', 3, 8], ['leg-ext', 3, 12], ['leg-curl', 3, 12], ['calf', 4, 12]),
  },
  halteres: {
    a: S('a', 'Corps entier A', ['goblet', 4, 10], ['db-bench', 3, 10], ['row-db', 3, 10], ['rdl', 3, 10], ['lat-raise', 3, 15], ['crunch', 2, 15]),
    b: S('b', 'Corps entier B', ['lunge', 3, 10], ['ohp-db', 3, 10], ['chest-row', 3, 10], ['bench-inc', 3, 10], ['rdl', 3, 10], ['curl-db', 2, 12], ['tri-over', 2, 12]),
    c: S('c', 'Corps entier C', ['goblet', 3, 12], ['db-bench', 3, 10], ['row-db', 3, 10], ['rdl', 3, 12], ['lat-raise', 3, 15], ['calf-uni', 3, 12]),
    h1: S('h1', 'Haut du corps A', ['db-bench', 4, 10], ['row-db', 4, 10], ['ohp-db', 3, 10], ['chest-row', 3, 10], ['tri-over', 3, 12], ['curl-db', 3, 12]),
    b1: S('b1', 'Bas du corps A', ['goblet', 4, 10], ['rdl', 4, 10], ['lunge', 3, 10], ['calf-uni', 4, 12], ['crunch', 3, 15]),
    h2: S('h2', 'Haut du corps B', ['bench-inc', 4, 10], ['chest-row', 4, 10], ['fly', 3, 12], ['row-db', 3, 10], ['lat-raise', 4, 15], ['hammer', 2, 12]),
    b2: S('b2', 'Bas du corps B', ['rdl', 4, 10], ['bulgarian', 4, 10], ['hipthrust-uni', 3, 12], ['goblet', 3, 12], ['calf-uni', 4, 12]),
    p: S('p', 'Poussée', ['db-bench', 4, 10], ['ohp-db', 3, 10], ['bench-inc', 3, 10], ['lat-raise', 3, 15], ['tri-over', 3, 12]),
    t: S('t', 'Tirage', ['row-db', 4, 10], ['chest-row', 4, 10], ['rear-fly', 3, 15], ['shrug', 2, 12], ['curl-db', 3, 12]),
    j: S('j', 'Jambes', ['goblet', 4, 10], ['rdl', 4, 10], ['lunge', 3, 10], ['calf-uni', 4, 12]),
  },
  corps: {
    a: S('a', 'Corps entier A', ['pushup', 4, 10], ['lunge-rev', 4, 10], ['glute-bridge', 3, 15], ['pushup-close', 3, 8], ['crunch', 3, 15]),
    b: S('b', 'Corps entier B', ['lunge', 4, 10], ['pushup-feet', 4, 8], ['glute-bridge', 3, 15], ['calf-uni', 3, 15], ['side-plank', 2, 30]),
    c: S('c', 'Corps entier C', ['pushup', 4, 10], ['lunge-rev', 4, 10], ['mountain', 3, 20], ['glute-bridge', 3, 15], ['dead-bug', 3, 10]),
  },
};
/** Jour de la semaine (0 = lundi) et séance. Jamais les mêmes grands muscles deux jours de suite. */
const WEEK: Record<DaysPerWeek, [day: number, session: string][]> = {
  2: [[0, 'a'], [3, 'b']],
  3: [[0, 'a'], [2, 'b'], [4, 'c']],
  4: [[0, 'h1'], [1, 'b1'], [3, 'h2'], [4, 'b2']],
  5: [[0, 'p'], [1, 't'], [2, 'j'], [4, 'h1'], [5, 'b2']],
};
/** Sans matériel, quatre ou cinq jours n'apporteraient que de la répétition : trois séances suffisent. */
export const daysFor = (g: ReadyGear): DaysPerWeek[] => (g === 'corps' ? [2, 3] : [2, 3, 4, 5]);
export interface PlanDay { day: number; session: PlanSession }
export const readyProgram = (gear: ReadyGear, days: DaysPerWeek): PlanDay[] => WEEK[daysFor(gear).includes(days) ? days : 3].map(([day, k]) => ({ day, session: SESSIONS[gear][k] }));
export const planExercises = (x: PlanSession): ProgramExercise[] => x.ex.map(([exerciseId, sets, reps]) => ({ exerciseId, name: liftName(exerciseId), sets, reps, restSec: info(exerciseId).rest }));
