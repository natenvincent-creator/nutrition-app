import type { PlatResult } from '../services/plat';
/** Passage de relais entre la page « Décrire ton repas » et l'ajout d'aliments : le plat reconnu attend ici le retour sur l'ajout. */
let pending: PlatResult | null = null;
export const givePlat = (r: PlatResult) => { pending = r; };
export const takePlat = (): PlatResult | null => { const r = pending; pending = null; return r; };
