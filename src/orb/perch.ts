import { useSyncExternalStore } from 'react';

/**
 * Le perchoir d'Olos : quand une page le dessine dans son décor (à côté de sa phrase sur l'accueil, sur la ligne du temps
 * des Progrès, au pied de la capsule du Sport), il quitte son coin. Dès qu'on défile plus bas, il y revient. Jamais deux Olos à la fois.
 */
export interface Perch { cx: number; cy: number; route: string }
let cur: Perch | null = null;
const subs = new Set<() => void>();
export const getPerch = () => cur;
export function setPerch(p: Perch | null) { if (p === cur || (p && cur && p.route === cur.route && p.cx === cur.cx && Math.abs(p.cy - cur.cy) < 2)) return; cur = p; subs.forEach((f) => f()); }
/** Une page qui se cache ne retire que son propre perchoir (la suivante a pu déjà poser le sien). */
export const leavePerch = (route: string) => { if (cur?.route === route) setPerch(null); };
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const where = () => cur?.route ?? '';
/** La page où Olos est perché ('' s'il est dans son coin). */
export const usePerched = () => useSyncExternalStore(sub, where, where);
