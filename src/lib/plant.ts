import { MealEntry, Session, WorkoutEntry } from '../types';

/**
 * La plante de régularité. Un jour compte dès qu'un repas, une séance ou un cardio est noté.
 * On additionne les jours, sans les vouloir d'affilée : une pause la fait attendre, elle ne perd jamais rien.
 */
export const LEAF_DAYS = [2, 3, 5, 8, 11, 14, 18, 22, 26];
export const FLOWER_DAYS = [30, 45, 60, 90, 120, 180];

export interface Plant { days: number; leaves: number; flowers: number; name: string; todayDone: boolean; next: { kind: 'feuille' | 'fleur'; in: number; at: number } | null }

export function plantAt(days: number, todayDone = false): Plant {
  const leaves = LEAF_DAYS.filter((d) => days >= d).length, flowers = FLOWER_DAYS.filter((d) => days >= d).length;
  const at = [...LEAF_DAYS, ...FLOWER_DAYS].find((d) => d > days);
  return {
    days, leaves, flowers, todayDone,
    name: flowers >= FLOWER_DAYS.length ? 'En pleine floraison' : flowers ? 'En fleur' : leaves ? `${leaves} feuille${leaves > 1 ? 's' : ''}` : days ? 'Une pousse' : 'Une graine à planter',
    next: at ? { kind: at >= FLOWER_DAYS[0] ? 'fleur' : 'feuille', in: at - days, at } : null,
  };
}

export function plantOf(d: { meals: MealEntry[]; sessions: Session[]; workouts: WorkoutEntry[] }, day: string): Plant {
  const set = new Set<string>();
  [d.meals, d.sessions, d.workouts].forEach((l) => l.forEach((x: { date: string }) => { const k = x.date.slice(0, 10); if (k <= day) set.add(k); }));
  return plantAt(set.size, set.has(day));
}

/** « Prochaine feuille demain » : aujourd'hui, s'il reste un seul jour à gagner et que rien n'est encore noté. */
export function nextText(p: Plant): { title: string; sub: string } | null {
  if (!p.next) return null;
  const what = p.next.kind === 'feuille' ? 'Prochaine feuille' : p.flowers ? 'Prochaine fleur' : 'Première fleur', n = p.next.in;
  if (!p.todayDone) return n === 1 ? { title: `${what} aujourd'hui`, sub: 'Note un repas ou une séance pour la gagner' } : { title: `${what} dans ${n} jours notés`, sub: 'Note un repas ou une séance : aujourd\'hui comptera' };
  return n === 1 ? { title: `${what} demain`, sub: 'Aujourd\'hui est déjà compté' } : { title: `${what} dans ${n} jours notés`, sub: 'Aujourd\'hui est déjà compté' };
}
