import { eachSide } from '../data/holds';
import { live } from './live';
import { startRest } from './kit';

/** Le temps de poser le téléphone et de se mettre en position. */
export const READY_SECS = 6;

/** Lance une tenue : quelques secondes pour se placer, puis le chrono (deux fois si elle se fait de chaque côté). */
export function startHold(exerciseId: string, set: number, side: 0 | 1 = 0) {
  live.set((l) => ({ ...l, hold: { exerciseId, set, side, phase: 'ready' } }));
  startRest(READY_SECS, exerciseId, 'timer');
}

const find = () => {
  const l = live.get(), h = l?.hold; if (!l || !h) return null;
  const i = l.items.findIndex((x) => x.exerciseId === h.exerciseId && x.sets[h.set] && !x.sets[h.set].done);
  return i < 0 ? null : { l, h, i, it: l.items[i], secs: l.items[i].sets[h.set].reps };
};

/**
 * Étape suivante d'une tenue, quand le chrono arrive à zéro ou quand on touche « Je suis en place » / « J'arrête là ».
 * `held` : secondes vraiment tenues si on arrête avant la fin. Renvoie ce qu'Olos annonce, ou null s'il n'y a pas de tenue en cours.
 */
export function nextHold(held?: number): string | null {
  const x = find();
  if (!x) { if (live.get()?.hold) live.set((l) => ({ ...l, hold: null })); return null; }
  const { l, h, i, it, secs } = x;
  if (h.phase === 'ready') {
    live.set((y) => ({ ...y, hold: { ...h, phase: 'go' } }));
    startRest(secs, h.exerciseId, 'timer');
    return 'C’est parti, tiens bon.';
  }
  const kept = held == null ? secs : Math.max(1, Math.min(secs, Math.round(held)));
  const patch = (done: boolean) => live.set((y) => ({ ...y, items: y.items.map((a, k) => (k !== i ? a : { ...a, sets: a.sets.map((t, m) => (m === h.set ? { ...t, reps: kept, done } : t)) })) }));
  // Le deuxième côté tient aussi longtemps que le premier.
  if (eachSide(h.exerciseId) && h.side === 0) { patch(false); startHold(h.exerciseId, h.set, 1); return 'Change de côté.'; }
  patch(true);
  const left = l.items.some((a, k) => a.sets.some((t, m) => !t.done && !(k === i && m === h.set)));
  live.set((y) => ({ ...y, hold: null, idx: i, restEnd: null }));
  const rest = it.sets[h.set].rest ?? it.restSec;
  if (left && rest > 0) startRest(rest, it.exerciseId);
  return held == null ? 'Bravo, série tenue.' : `${kept} seconde${kept > 1 ? 's' : ''} : c’est noté.`;
}
