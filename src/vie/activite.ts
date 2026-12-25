import { useSyncExternalStore } from 'react';
import type { Scene } from './scenes';

/** Dernier toucher de l'écran, et ce qui occupe Olos. Rien ici ne redessine l'appli à chaque toucher. */
let last = Date.now(), playing = false, abort: (() => void) | null = null, request: ((s: Scene, line?: string) => void) | null = null, treatAt = 0;
const subs = new Set<() => void>();
export const lastTouch = () => last;
/** Un toucher, un changement de page, un retour dans l'appli : il arrête ce qu'il fait et rentre. */
export const noteActivity = () => { last = Date.now(); abort?.(); };
export const setPlaying = (v: boolean) => { if (v !== playing) { playing = v; subs.forEach((f) => f()); } };
export const viePlaying = () => playing;
/** Olos est en scène : son dessin habituel se cache pendant ce temps. */
export const useViePlaying = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, viePlaying, viePlaying);
export const wire = (a: typeof abort, r: typeof request) => { abort = a; request = r; };
/** Lance une scène tout de suite (outils développeur, gourmandise). */
export const playScene = (s: Scene, line?: string) => request?.(s, line);
/** Après une gourmandise, pas de rappel sur les calories : il vient de te taquiner, il ne te gronde pas dans la foulée. */
export const noteTreat = () => { treatAt = Date.now(); };
export const justTreated = () => Date.now() - treatAt < 60 * 60000;

/** Choix de ce qu'il fait : `idle` = temps sans toucher, `sinceAntic` et `sinceVeille` = depuis la dernière fois (ms). */
export const IDLE = { antic: 20000, antic2: 65000, veille: 120000, gap: 180000, gap2: 45000, hour: 3600000 };
export function nextMove(idle: number, sinceAntic: number, sinceVeille: number): 'ennui' | 'veille' | null {
  if (idle >= IDLE.veille && sinceVeille >= IDLE.hour) return 'veille';
  if (idle >= IDLE.antic && sinceAntic >= (idle >= IDLE.antic2 ? IDLE.gap2 : IDLE.gap)) return 'ennui';
  return null;
}
/** L'écran reste allumé le temps qu'il vienne te chercher, seulement si la veille est attendue. */
export const holdAwake = (idle: number, sinceVeille: number) => sinceVeille >= IDLE.hour && idle < IDLE.veille + 20000;

/** Fluidité de la dernière scène jouée sur ce téléphone (Outils développeur). */
let frames = '';
export const noteFrames = (s: Scene, n: number, sum: number, worst: number) => { if (n > 10) frames = `${s} : ${Math.round(1000 / (sum / n))} images par seconde, plus long arrêt ${Math.round(worst)} ms`; };
export const vieReport = () => frames || 'Joue une scène pour la mesurer';
