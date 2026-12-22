import { useSyncExternalStore } from 'react';

/** Réglages du mannequin, diffusés comme un signal (les vignettes s'y abonnent sans dépendre du store). */
export interface MannequinPrefs { sex: 'h' | 'f'; color: string; anim: boolean }
let prefs: MannequinPrefs = { sex: 'h', color: '#C9B8FF', anim: true };
const subs = new Set<() => void>();
export function setMannequinPrefs(p: MannequinPrefs) {
  if (p.sex === prefs.sex && p.color === prefs.color && p.anim === prefs.anim) return;
  prefs = p; subs.forEach((f) => f());
}
export const getMannequinPrefs = () => prefs;
export function useMannequinPrefs() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => prefs, () => prefs);
}
/** Couleurs proposées pour le muscle travaillé. */
export const MUSCLE_COLORS = ['#C9B8FF', '#8FD9B6', '#BCD9F5', '#E8A1C4'];
