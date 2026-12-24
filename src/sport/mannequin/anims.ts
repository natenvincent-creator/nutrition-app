import { Anim } from './engine';
import { BICEPS } from './ex/biceps';
import { PECS } from './ex/pecs';
import { DOS } from './ex/dos';
import { EPAULES } from './ex/epaules';
import { TRICEPS } from './ex/triceps';
import { JAMBES } from './ex/jambes';
import { ABDOS } from './ex/abdos';
export { BASE } from './base';

/** Animation propre à chaque exercice (id de la bibliothèque). */
export const ANIMS: Record<string, Anim> = { ...BICEPS, ...PECS, ...DOS, ...EPAULES, ...TRICEPS, ...JAMBES, ...ABDOS };

/**
 * Image de la contraction maximale (le muscle le plus serré) : donne le rythme effort rapide / retour lent et fait briller le muscle à ce moment-là.
 * Lot d'essai : les autres exercices gardent un rythme symétrique tant que ce tableau n'est pas étendu.
 */
const PEAKS: Record<string, 'A' | 'B'> = { 'curl-bar': 'A', bench: 'A', 'row-bar': 'A', squat: 'B', 'lat-pull': 'A', pushup: 'A' };
for (const [id, pk] of Object.entries(PEAKS)) {
  if (ANIMS[id]) ANIMS[id] = { ...ANIMS[id], peak: pk };
}
/** Exercices dont le mouvement a été revu à la main et que le contrôle automatique (tests/mannequinCheck.test.ts) doit garder sans défaut. */
export const CONTROLES = Object.keys(PEAKS);
