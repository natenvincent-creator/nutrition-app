import { useSyncExternalStore } from 'react';
import type { Scene } from './scenes';
import type { Args } from './moments';

/** Dernier toucher de l'écran, et ce qui occupe Olos. Rien ici ne redessine l'appli à chaque toucher. */
let last = Date.now(), stage = 0, abort: ((force?: boolean) => void) | null = null, request: ((s: Scene, args?: Args) => void) | null = null, treatAt = 0;
const subs = new Set<() => void>();
export const lastTouch = () => last;
/** Un toucher, un changement de page, un retour dans l'appli : il arrête ce qu'il fait et rentre. */
export const noteActivity = (force = false) => { last = Date.now(); abort?.(force); };
/** 0 : au repos dans la page ; 1 : passage de relais, les deux dessins se superposent ; 2 : en scène. */
export const setStage = (v: 0 | 1 | 2) => { if (v !== stage) { stage = v; subs.forEach((f) => f()); } };
export const viePlaying = () => stage > 0;
const away = () => stage === 2;
/** Olos est en scène : son dessin habituel est caché et figé pendant ce temps. */
export const useViePlaying = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, away, away);
export const wire = (a: typeof abort, r: typeof request) => { abort = a; request = r; };
/** Lance une scène tout de suite (outils développeur, gourmandise). */
export const playScene = (s: Scene, args?: Args) => request?.(s, args);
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
