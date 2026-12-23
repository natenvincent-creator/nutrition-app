import { Group } from '../data/exercises';
import { liftGroup } from '../data/liftInfo';
import { ExerciseLog, Session } from '../types';
import { volume } from './nutrition';

/** Zone travaillée d'une séance : biceps et triceps comptent ensemble. */
export type Zone = 'Bras' | 'Dos' | 'Jambes' | 'Pectoraux' | 'Épaules' | 'Abdos' | 'Autre';
const zoneOf = (g: Group | undefined): Zone => (!g ? 'Autre' : g === 'Biceps' || g === 'Triceps' ? 'Bras' : (g as Zone));

/** Zone principale : celle qui a reçu le plus de séries. */
export function sessionZone(s: Session): Zone {
  const n = new Map<Zone, number>();
  s.exercises.forEach((e) => { const z = zoneOf(liftGroup(e.exerciseId) as Group | undefined); n.set(z, (n.get(z) ?? 0) + e.sets.length); });
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Autre';
}

/** Records battus par séance : charge la plus lourde, ou plus de répétitions quand l'exercice se fait sans charge. La première fois ne compte pas. */
export function sessionRecords(sessions: Session[]): Map<string, Set<string>> {
  const kg = new Map<string, number>(), reps = new Map<string, number>(), out = new Map<string, Set<string>>();
  sessions.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? 0) - (b.start ?? 0)).forEach((s) => s.exercises.forEach((e) => {
    if (!e.sets.length) return;
    const k = Math.max(...e.sets.map((t) => t.weightKg)), r = Math.max(...e.sets.map((t) => t.reps));
    const known = kg.has(e.exerciseId), oldK = kg.get(e.exerciseId) ?? 0, oldR = reps.get(e.exerciseId) ?? 0;
    // passer de « charge non notée » à une charge notée n'est pas un record
    if (known && (k > 0 ? oldK > 0 && k > oldK : oldK === 0 && r > oldR)) out.set(s.id, (out.get(s.id) ?? new Set()).add(e.exerciseId));
    kg.set(e.exerciseId, Math.max(oldK, k)); reps.set(e.exerciseId, Math.max(oldR, r));
  }));
  return out;
}

const num = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
/** « 3 × 10, 8 kg » ; `bodyweight` : exercice au poids du corps, sinon une charge à zéro veut dire qu'elle n'a pas été notée. */
export function setsText(e: ExerciseLog, bodyweight: boolean): string {
  const r = e.sets.map((t) => t.reps), k = e.sets.map((t) => t.weightKg).filter((x) => x > 0);
  const span = (a: number[]) => { const lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? num(lo) : `${num(lo)} à ${num(hi)}`; };
  return `${e.sets.length} × ${span(r)}, ${k.length ? `${span(k)} kg` : bodyweight ? 'poids du corps' : 'charge non notée'}`;
}

/** Cases d'un mois, lundi en premier : null pour les cases vides avant le 1er. */
export function monthCells(month: string): (string | null)[] {
  const [y, m] = month.split('-').map(Number), n = new Date(y, m, 0).getDate(), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  return [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
}
export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split('-').map(Number), d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Niveau du bocal : volume de la séance rapporté à la plus grosse du mois (jamais vide). */
export function fillOf(s: Session, monthSessions: Session[]) {
  const max = Math.max(1, ...monthSessions.map(volume)), v = volume(s);
  return v ? 0.25 + 0.7 * (v / max) : 0.25;
}

/** Ce qu'Olos remarque sur une séance : une seule phrase, la plus utile. */
export function sessionNote(s: Session, sessions: Session[], records: number, missing: number): string {
  const v = volume(s), z = sessionZone(s);
  if (missing > 1) return `${missing} charges ne sont pas notées : ajoute-les la prochaine fois, je pourrai suivre tes progrès.`;
  if (missing === 1) return 'Une charge n’est pas notée : ajoute-la la prochaine fois, je pourrai suivre tes progrès.';
  const prev = sessions.filter((x) => x.id !== s.id && x.date < s.date && sessionZone(x) === z && volume(x) > 0).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (prev && v) {
    const d = Math.round(((v - volume(prev)) / volume(prev)) * 100);
    if (d >= 3) return `Tu as soulevé ${d} % de plus que la séance ${zoneText(z)}d’avant.`;
    if (d <= -10) return `Volume plus léger que la séance ${zoneText(z)}d’avant, de ${-d} %. C’est normal si tu étais fatigué.`;
  }
  if (records) return records > 1 ? `${records} records dans la même séance, beau travail.` : 'Un record battu, beau travail.';
  return 'Séance solide. La régularité fait le reste.';
}
const zoneText = (z: Zone) => (z === 'Autre' ? '' : `${z.toLowerCase()} `);
