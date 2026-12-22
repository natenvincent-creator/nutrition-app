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
