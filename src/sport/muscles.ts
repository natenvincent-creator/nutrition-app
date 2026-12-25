import { Group } from '../data/exercises';
import { animOf } from './mannequin';
import { NEW_MUSCLES, PENDING_ANIM } from '../data/libraryPlan';

/** Les 15 muscles suivis (carte du corps, récupération, filtre de la bibliothèque). */
export type MuscleKey = 'pecs' | 'delts' | 'traps' | 'biceps' | 'triceps' | 'forearms' | 'abs' | 'obliques' | 'lats' | 'lombaires' | 'glutes' | 'quads' | 'ischios' | 'adductors' | 'calves';
export const MUSCLE_KEYS: MuscleKey[] = ['pecs', 'delts', 'traps', 'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'lats', 'lombaires', 'glutes', 'quads', 'ischios', 'adductors', 'calves'];
export const MUSCLE_LABEL: Record<MuscleKey, string> = {
  pecs: 'Pectoraux', delts: 'Épaules', traps: 'Trapèzes', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Avant-bras', abs: 'Abdominaux', obliques: 'Obliques',
  lats: 'Dorsaux', lombaires: 'Lombaires', glutes: 'Fessiers', quads: 'Quadriceps', ischios: 'Ischio-jambiers', adductors: 'Adducteurs', calves: 'Mollets',
};
/** Libellé court (cartes, puces). */
export const MUSCLE_SHORT: Record<MuscleKey, string> = { ...MUSCLE_LABEL, abs: 'Abdos', ischios: 'Ischios' };

/** Muscles du mannequin (moteur) vers la carte du corps. */
const FROM_ENGINE: Record<string, MuscleKey> = { pec: 'pecs', delt: 'delts', forearm: 'forearms', abs: 'abs', obliques: 'obliques', glutes: 'glutes', lombaires: 'lombaires', lats: 'lats', traps: 'traps', biceps: 'biceps', triceps: 'triceps', quads: 'quads', ischios: 'ischios', calves: 'calves', adductors: 'adductors' };

/** Muscles d'un exercice : le principal d'abord, puis les secondaires. */
export function liftMuscles(id: string): { primary: MuscleKey; secondary: MuscleKey[] } {
  const n = NEW_MUSCLES[id];
  if (n && PENDING_ANIM.has(id)) return { primary: n[0], secondary: n.slice(1) };
  const ms = Array.from(new Set(animOf(id).mus.map((m) => FROM_ENGINE[m]).filter(Boolean)));
  return { primary: ms[0] ?? 'pecs', secondary: ms.slice(1) };
}
export const liftTouches = (id: string, m: MuscleKey) => { const x = liftMuscles(id); return x.primary === m || x.secondary.includes(m); };

/** Groupes de la bibliothèque vers les muscles de la carte. */
export const GROUP_MUSCLES: Record<Group, MuscleKey[]> = {
  Pectoraux: ['pecs'], Dos: ['lats', 'traps', 'lombaires'], 'Épaules': ['delts'], Biceps: ['biceps', 'forearms'], Triceps: ['triceps'],
  Jambes: ['quads', 'ischios', 'glutes', 'adductors', 'calves'], Abdos: ['abs', 'obliques'],
};

/** Muscles visibles de face, de dos. */
export const FRONT_KEYS: MuscleKey[] = ['traps', 'delts', 'pecs', 'biceps', 'forearms', 'abs', 'obliques', 'quads', 'adductors', 'calves'];
export const BACK_KEYS: MuscleKey[] = ['traps', 'delts', 'lats', 'lombaires', 'triceps', 'forearms', 'glutes', 'ischios', 'calves'];
