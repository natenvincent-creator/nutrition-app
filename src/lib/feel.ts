import { Session } from '../types';

/** Ton ressenti sur une séance : 1 facile, 0 juste bien, -1 trop dure. */
export type Feel = -1 | 0 | 1;
/** Charge proposée la fois suivante. `hit` : toutes les répétitions visées étaient faites. Un ressenti « trop dure » empêche la hausse, ou baisse un peu. */
export function nextKg(base: number, hit: boolean, feel?: Feel): number {
  if (base <= 0) return base;
  if (feel === -1) return hit || base < 20 ? base : base - 2.5;
  return hit || feel === 1 ? base + 2.5 : base;
}
/** Ressenti de la dernière séance (non allégée) qui contient cet exercice. */
export function feelOf(sessions: Session[], id: string): Feel | undefined {
  for (let i = sessions.length - 1; i >= 0; i--) if (sessions[i].exercises.some((x) => x.exerciseId === id && x.sets.length && !x.eased)) return sessions[i].feel;
  return undefined;
}
