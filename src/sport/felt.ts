import { isHold } from '../data/holds';
import { gearCat } from '../data/liftGuide';
import { LiveItem, stepFor } from './live';

/** Ressenti donné juste après une série : 1 trop facile, 0 bien, -1 trop dur. */
export type Felt = -1 | 0 | 1;

/** Jamais fait avant : aucune série de référence. Seulement pour un vrai exercice, pas un mouvement guidé ni un finisher. */
export const firstTime = (it: LiveItem) => !it.drill && !it.fin && it.sets.every((t) => t.prevReps == null);

const kgText = (v: number) => `${String(v).replace('.', ',')} kg`;

/**
 * Règle les séries restantes d'après le ressenti : la charge si elle est notée, sinon les répétitions ou les secondes.
 * On monte d'environ 15 % (une première charge est souvent trop légère), on descend d'environ 10 %.
 */
export function applyFelt(it: LiveItem, set: number, felt: Felt): LiveItem {
  const ref = it.sets[set], hold = isHold(it.exerciseId), next = it.sets.find((t, k) => k > set && !t.done);
  if (!ref || !next) return it;
  const todo = (f: (t: LiveItem['sets'][number]) => LiveItem['sets'][number]) => it.sets.map((t, k) => (k > set && !t.done && (t.type ?? 'n') !== 'w' ? f(t) : t));
  const say = (sets: LiveItem['sets'], text: string): LiveItem => ({ ...it, sets, felt: { set, text } });
  if (felt === 0) return say(it.sets, 'Parfait, on garde le même réglage.');
  if (!hold && ref.kg > 0) {
    const step = stepFor(it, ref.kg), raw = ref.kg * (felt > 0 ? 0.15 : 0.1), delta = felt * Math.max(step, Math.round(raw / step) * step);
    if (ref.kg + delta <= 0) return say(it.sets, 'Garde cette charge et arrête-toi dès que le geste se dégrade.');
    const sets = todo((t) => ({ ...t, kg: Math.max(step, Math.round((t.kg + delta) * 100) / 100) }));
    return say(sets, `Je règle la suite sur ${kgText(sets.find((t, k) => k > set && !t.done)!.kg)}.`);
  }
  if (!hold && gearCat(it.exerciseId) !== 'Poids du corps') return say(it.sets, felt > 0 ? 'Monte d’un cran, et note ta charge pour la prochaine fois.' : 'Descends d’un cran, et note ta charge pour la prochaine fois.');
  const sets = todo((t) => ({ ...t, reps: hold ? Math.max(10, t.reps + felt * 5) : Math.max(3, t.reps + (felt > 0 ? 3 : -2)) }));
  const n = sets.find((t, k) => k > set && !t.done)!.reps;
  return say(sets, hold ? `Je règle la suite sur ${n} s.` : `Je règle la suite sur ${n} répétitions.`);
}

/** Consigne en mots simples : « 3 fois 10 répétitions, avec 1 min 30 de repos entre chaque. » */
export function plainAim(it: LiveItem, side: boolean): string {
  const n = it.sets.filter((t) => (t.type ?? 'n') !== 'w').length, s = it.sets.find((t) => (t.type ?? 'n') !== 'w') ?? it.sets[0], r = it.restSec;
  const rest = r >= 60 ? `${Math.floor(r / 60)} min${r % 60 ? ` ${r % 60}` : ''}` : `${r} s`;
  return `${n} fois ${s?.reps ?? it.reps} ${s?.unit === 's' ? 'secondes' : 'répétitions'}${side ? ' de chaque côté' : ''}${n > 1 && r > 0 ? `, avec ${rest} de repos entre chaque` : ''}.`;
}

/** Par quelle charge commencer quand on n'a aucun repère. */
export function firstLoad(id: string): string | null {
  const g = gearCat(id);
  if (g === 'Barre') return 'Commence avec la barre à vide, le temps d’apprendre le geste.';
  if (g === 'Haltères') return 'Prends léger. Après la série, dis-moi si c’était facile et je règle la suite.';
  if (g === 'Machine' || g === 'Poulie') return 'Mets la broche sur l’un des premiers crans. Après la série, je règle la suite avec toi.';
  return null;
}
