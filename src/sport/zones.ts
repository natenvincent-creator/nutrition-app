import { ReadyZone } from '../data/readySessions';
import { LIGHT } from './capsule';

/** Couleur de lumière par zone du corps (séances prêtes). */
export const ZONE_LIGHT: Record<ReadyZone, string> = { 'Corps entier': LIGHT.teal, 'Haut du corps': LIGHT.pink, Pectoraux: LIGHT.violet, Dos: LIGHT.blue, 'Épaules': LIGHT.coral, Bras: LIGHT.pink, Jambes: LIGHT.mint, Abdos: LIGHT.coral };
