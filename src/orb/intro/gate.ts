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

/** Mesure de la dernière intro (Outils développeur) : le seul moyen de juger sa fluidité sur un vrai téléphone. */
export interface IntroStats { frames: number; ms: number; slow: number; worst: number; wait: number; skipped: boolean; /** à-coups et pire image par temps du film : descente, texte HOLMOS, naissance d'Olos, retour */ ph?: { slow: number; worst: number }[] }
let stats: IntroStats | null = null;
export const saveIntroStats = (s: IntroStats) => { stats = s; };
export function introReport() {
  if (!stats || !stats.ms) return "Relance l'app pour la mesurer";
  const { frames, ms, slow, worst, wait, skipped, ph } = stats;
  const part = ph ? ` · par temps (à-coups / pire ms) : ${['descente', 'texte', 'naissance', 'retour'].map((n, i) => `${n} ${ph[i].slow}/${Math.round(ph[i].worst)}`).join(', ')}` : '';
  return `${Math.round((frames * 1000) / ms)} images/s, ${slow} à-coup${slow > 1 ? 's' : ''}, pire image ${Math.round(worst)} ms, départ après ${(wait / 1000).toFixed(1).replace('.', ',')} s${skipped ? ', écourtée' : ''}${part}`;
}
