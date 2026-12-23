import { useSyncExternalStore } from 'react';

/**
 * Le perchoir d'Olos sur l'accueil : quand sa bulle est à l'écran, il s'y tient (dessiné dans la page) et quitte son coin.
 * Dès qu'on défile plus bas, il revient en bas à gauche. Jamais deux Olos à la fois.
 */
export interface Perch { cx: number; cy: number }
let cur: Perch | null = null;
const subs = new Set<() => void>();
export const getPerch = () => cur;
export function setPerch(p: Perch | null) { if (p === cur || (p && cur && p.cx === cur.cx && Math.abs(p.cy - cur.cy) < 2)) return; cur = p; subs.forEach((f) => f()); }
export const usePerched = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => !!cur, () => !!cur);
