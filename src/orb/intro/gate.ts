import { useEffect, useState } from 'react';

/**
 * L'intro a la priorité : tant qu'elle joue, l'accueil reste monté mais caché, et le travail qui peut attendre
 * (préparation des autres onglets) attend sa fin. C'est ce travail qui la faisait saccader.
 */
let playing = true;
const waiting = new Set<() => void>();
/** Où se trouve Olos sur la page de bienvenue (premier lancement) : l'intro l'y dépose au lieu de l'envoyer sur l'accueil. */
export const welcomeOlos: { measure?: (cb: (x: number, y: number, w: number) => void) => void } = {};
export const introPlaying = () => playing;
export function endIntro() { if (!playing) return; playing = false; waiting.forEach((f) => f()); waiting.clear(); }
/** Appelle `f` à la fin de l'intro (tout de suite si elle est finie). Rend de quoi annuler. */
export function afterIntro(f: () => void) { if (!playing) { f(); return () => {}; } waiting.add(f); return () => { waiting.delete(f); }; }
export function useIntroDone() {
  const [done, setDone] = useState(!playing);
  useEffect(() => afterIntro(() => setDone(true)), []);
  return done;
}
