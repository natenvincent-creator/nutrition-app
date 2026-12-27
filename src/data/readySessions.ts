import { ProgramExercise } from '../types';
import type { MuscleKey } from '../sport/muscles';
import { info, liftName } from './liftInfo';

/** Séances toutes prêtes pour débuter : par lieu ou matériel, puis par zone du corps. Mouvements simples, 2 à 3 séries, gros mouvements d'abord. */
export type ReadyGear = 'salle' | 'halteres' | 'corps';
export type ReadyZone = 'Corps entier' | 'Haut du corps' | 'Pectoraux' | 'Dos' | 'Épaules' | 'Bras' | 'Jambes' | 'Abdos';
export interface ReadySession { id: string; gear: ReadyGear; zone: ReadyZone; name: string; ex: [string, number, number][] }
export const READY_GEAR: { id: ReadyGear; label: string }[] = [{ id: 'salle', label: 'Salle' }, { id: 'halteres', label: 'Haltères' }, { id: 'corps', label: 'Sans matériel' }];
export const READY_ZONES: ReadyZone[] = ['Corps entier', 'Haut du corps', 'Pectoraux', 'Dos', 'Épaules', 'Bras', 'Jambes', 'Abdos'];

export const READY: ReadySession[] = [
  { id: 'salle-entier', gear: 'salle', zone: 'Corps entier', name: 'Premiers pas à la salle', ex: [['leg-press', 3, 10], ['chest-press', 3, 10], ['lat-pull', 3, 10], ['shoulder-press-m', 2, 12], ['leg-curl', 2, 12], ['crunch-machine', 2, 12]] },
  { id: 'salle-haut', gear: 'salle', zone: 'Haut du corps', name: 'Haut du corps à la salle', ex: [['chest-press', 3, 10], ['row-cable', 3, 10], ['shoulder-press-m', 3, 10], ['lat-pull', 2, 12], ['lateral-machine', 2, 15]] },
  { id: 'salle-pecs', gear: 'salle', zone: 'Pectoraux', name: 'Pectoraux aux machines', ex: [['chest-press', 3, 10], ['chest-press-inc', 3, 10], ['pec-deck', 3, 12], ['tri-ext', 2, 12]] },
  { id: 'salle-dos', gear: 'salle', zone: 'Dos', name: 'Dos aux machines', ex: [['lat-pull', 3, 10], ['seal-row', 3, 10], ['straight-arm', 2, 12], ['rear-machine', 2, 15], ['curl-machine', 2, 12]] },
  { id: 'salle-epaules', gear: 'salle', zone: 'Épaules', name: 'Épaules complètes', ex: [['shoulder-press-m', 3, 10], ['lateral-machine', 3, 15], ['rear-machine', 3, 15], ['shrug-machine', 2, 12]] },
  { id: 'salle-bras', gear: 'salle', zone: 'Bras', name: 'Biceps et triceps', ex: [['curl-machine', 3, 12], ['tri-ext', 3, 12], ['hammer-cable', 2, 12], ['tri-overhead-cable', 2, 12]] },
  { id: 'salle-jambes', gear: 'salle', zone: 'Jambes', name: 'Jambes aux machines', ex: [['leg-press', 3, 10], ['glute-drive', 2, 12], ['legcurl-seated', 3, 12], ['leg-ext', 2, 12], ['calf', 3, 12]] },
  { id: 'halt-entier', gear: 'halteres', zone: 'Corps entier', name: 'Corps entier aux haltères', ex: [['goblet', 3, 10], ['db-bench', 3, 10], ['row-db', 3, 10], ['rdl', 2, 12], ['ohp-db', 2, 12]] },
  { id: 'halt-haut', gear: 'halteres', zone: 'Haut du corps', name: 'Pecs, dos, épaules', ex: [['db-bench', 3, 10], ['row-db', 3, 10], ['ohp-db', 3, 10], ['chest-row', 2, 12], ['lat-raise', 2, 15]] },
  { id: 'halt-pecs', gear: 'halteres', zone: 'Pectoraux', name: 'Pectoraux aux haltères', ex: [['db-bench', 3, 10], ['bench-inc', 3, 10], ['fly-inc', 2, 12], ['tri-over', 2, 12]] },
  { id: 'halt-dos', gear: 'halteres', zone: 'Dos', name: 'Dos aux haltères', ex: [['row-db', 3, 10], ['chest-row', 3, 10], ['rear-fly', 2, 15], ['shrug', 2, 12], ['curl-db', 2, 12]] },
  { id: 'halt-epaules', gear: 'halteres', zone: 'Épaules', name: 'Épaules aux haltères', ex: [['ohp-db', 3, 10], ['lat-raise', 3, 15], ['rear-fly', 3, 15], ['front-raise', 2, 12]] },
  { id: 'halt-bras', gear: 'halteres', zone: 'Bras', name: 'Bras aux haltères', ex: [['curl-db', 3, 12], ['tri-over', 3, 12], ['hammer', 2, 12], ['kickback', 2, 12]] },
  { id: 'halt-jambes', gear: 'halteres', zone: 'Jambes', name: 'Jambes aux haltères', ex: [['goblet', 3, 10], ['rdl', 3, 10], ['lunge', 2, 12], ['calf-uni', 3, 12]] },
  { id: 'corps-entier', gear: 'corps', zone: 'Corps entier', name: 'Corps entier à la maison', ex: [['pushup', 3, 10], ['lunge-rev', 3, 10], ['glute-bridge', 3, 15], ['crunch', 2, 15], ['dead-bug', 2, 10]] },
  { id: 'corps-haut', gear: 'corps', zone: 'Haut du corps', name: 'Pompes et abdos', ex: [['pushup', 3, 10], ['pushup-close', 2, 8], ['crunch', 3, 15], ['bicycle', 2, 20]] },
  { id: 'corps-jambes', gear: 'corps', zone: 'Jambes', name: 'Jambes à la maison', ex: [['lunge-rev', 3, 10], ['glute-bridge', 3, 15], ['lunge-side', 2, 10], ['calf-uni', 3, 15]] },
  // Abdos : un gainage se compte en secondes (le nombre est alors une durée).
  { id: 'salle-abdos', gear: 'salle', zone: 'Abdos', name: 'Abdos à la salle', ex: [['cable-crunch', 3, 12], ['roman-raise', 3, 10], ['torso-rot', 2, 12], ['plank', 3, 30], ['side-plank', 2, 20]] },
  { id: 'halt-abdos', gear: 'halteres', zone: 'Abdos', name: 'Abdos aux haltères', ex: [['crunch', 3, 15], ['russian', 3, 16], ['dead-bug', 2, 10], ['plank', 3, 30], ['side-plank', 2, 20]] },
  { id: 'corps-abdos', gear: 'corps', zone: 'Abdos', name: 'Abdos pour débuter', ex: [['dead-bug', 3, 10], ['crunch', 3, 12], ['bicycle', 2, 16], ['plank', 3, 20], ['side-plank', 2, 20]] },
  { id: 'corps-abdos-fort', gear: 'corps', zone: 'Abdos', name: 'Abdos solides', ex: [['hollow', 2, 20], ['crunch-rev', 3, 12], ['v-up', 2, 10], ['mountain', 2, 30], ['plank', 2, 40]] },
];
/** Zone des séances prêtes qui correspond à un muscle. */
export const zoneOfMuscle = (m: MuscleKey): ReadyZone => (m === 'pecs' ? 'Pectoraux' : m === 'delts' ? 'Épaules' : ['biceps', 'triceps', 'forearms'].includes(m) ? 'Bras' : ['abs', 'obliques'].includes(m) ? 'Abdos' : ['lats', 'traps', 'lombaires'].includes(m) ? 'Dos' : 'Jambes');
export const readySession = (id?: string) => READY.find((x) => x.id === id);
export const readyPlan = (r: ReadySession): ProgramExercise[] => r.ex.map(([exerciseId, sets, reps]) => ({ exerciseId, name: liftName(exerciseId), sets, reps, restSec: info(exerciseId).rest }));
