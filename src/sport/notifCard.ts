import type { Live } from './live';
import type { SessionCard, SessionInfo } from './session';

const kg = (v: number) => `${String(v).replace('.', ',')} kg`;
const aimOf = (s: { kg: number; reps: number; unit?: 's' }) => (s.unit === 's' ? `${s.reps} s` : s.kg ? `${kg(s.kg)} × ${s.reps}` : `${s.reps} reps`);

/** Exercice à faire maintenant : celui où l'on est s'il reste une série, sinon le premier pas fini. */
export function currentItem(l: Live): number {
  if (l.items[l.idx]?.sets.some((s) => !s.done)) return l.idx;
  const k = l.items.findIndex((x) => x.sets.some((s) => !s.done));
  return k >= 0 ? k : l.idx;
}

/** Temps restant estimé (secondes) : 40 s par série, sa durée pour une tenue, plus les repos prévus. */
function leftSecs(l: Live) {
  return l.items.reduce((t, it) => t + it.sets.filter((s) => !s.done).reduce((a, s) => a + (s.unit === 's' ? s.reps + 10 : 40) + (s.rest ?? it.restSec), 0), 0);
}

/** Ce que montre la notification de séance : textes simples (ancien APK) et carte dessinée. */
export function sessionInfo(l: Live, now: number): SessionInfo & Partial<SessionCard> {
  const k = currentItem(l), it = l.items[k], i = it ? it.sets.findIndex((x) => !x.done) : -1, set = it && i >= 0 ? it.sets[i] : null;
  const what = it ? `${it.name}${set ? ` · série ${i + 1}/${it.sets.length}` : ''}` : l.title, aim = set ? aimOf(set) : '';
  const resting = !!l.restEnd && l.restEnd > now, timer = l.restKind === 'timer';
  const info: SessionInfo = {
    title: resting ? (timer ? it?.name ?? 'Minuteur' : 'Repos') : what,
    body: resting ? (timer ? 'En cours' : `Ensuite : ${what}${aim ? ` · ${aim}` : ''}`) : aim || l.title,
    startMs: l.startedAt, endMs: resting ? l.restEnd! : 0,
    endTitle: timer ? 'Temps écoulé' : 'Repos terminé', endBody: `${what}${aim ? ` · ${aim}` : ''}`,
    canDone: !!set && set.unit !== 's' && !(it!.fin && it!.sets.length === 1),
  };
  if (!it || !set) return info;
  const min = Math.max(1, Math.round(leftSecs(l) / 60));
  return {
    ...info, restLabel: timer ? 'En cours' : 'Repos', set: set.type === 'w' ? 'série légère' : it.sets.length > 1 ? `série ${i + 1} sur ${it.sets.length}` : 'une série', aim, name: it.name,
    last: set.prevKg != null && set.prevReps ? aimOf({ kg: set.prevKg, reps: set.prevReps }) : '',
    foot: `Exercice ${k + 1} sur ${l.items.length}`, eta: `encore ${min} min environ`,
    progress: l.items.map((x) => (x.sets.length ? x.sets.filter((s) => s.done).length / x.sets.length : 0)),
  };
}
