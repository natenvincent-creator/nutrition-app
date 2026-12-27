import { doneText } from '../data/holds';
import { ExerciseLog, Session } from '../types';
import { e1rm, volume } from './nutrition';
import { dayShift } from './progress';

/** « Toi contre toi » : la même séance (même titre) il y a environ 4 semaines, exercice par exercice. */
export interface Round { id: string; name: string; before: string; after: string; delta: string; verdict: 'win' | 'loss' | 'draw' }
export interface Versus { date: string; wins: number; losses: number; draws: number; pct: number | null; beforeKg: number; afterKg: number; rounds: Round[]; phrase: string; best: boolean }
export interface Trajectory { id: string; name: string; pts: number[]; delta: number }

const strength = (e: ExerciseLog) => { const w = e.sets.filter((s) => s.weightKg > 0 && s.unit !== 's'); return w.length ? Math.max(...w.map((s) => e1rm(s.weightKg, s.reps))) : 0; };
const best = (e: ExerciseLog) => { const w = e.sets.filter((s) => s.weightKg > 0); return w.length ? w.reduce((b, s) => (e1rm(s.weightKg, s.reps) > e1rm(b.weightKg, b.reps) ? s : b), w[0]) : e.sets.reduce((b, s) => (s.reps > b.reps ? s : b), e.sets[0]); };
const kg = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');

/** `cur` = la séance qui vient de se terminer (déjà enregistrée dans `sessions` ou non). */
export function versus(sessions: Session[], cur: { title: string; date: string; exercises: ExerciseLog[] }): Versus | null {
  const past = sessions.filter((s) => s.title === cur.title && s.date < cur.date && s.exercises.length);
  const gap = (s: Session) => (+new Date(cur.date + 'T12:00:00') - +new Date(s.date + 'T12:00:00')) / 864e5;
  const cand = past.filter((s) => gap(s) >= 21 && gap(s) <= 56).sort((a, b) => Math.abs(gap(a) - 28) - Math.abs(gap(b) - 28));
  const ref = cand[0]; if (!ref) return null;
  const rounds: Round[] = [];
  cur.exercises.forEach((e) => {
    const o = ref.exercises.find((x) => x.exerciseId === e.exerciseId); if (!o || !e.sets.length || !o.sets.length) return;
    const a = strength(o), b = strength(e), sa = best(o), sb = best(e);
    if (sa.unit !== sb.unit) return; // anciennes répétitions contre secondes : rien à comparer
    const ratio = a > 0 && b > 0 ? b / a : sb.reps / Math.max(1, sa.reps);
    const verdict: Round['verdict'] = ratio >= 1.01 ? 'win' : ratio <= 0.99 ? 'loss' : 'draw';
    const d = sb.weightKg !== sa.weightKg ? `${sb.weightKg > sa.weightKg ? '+' : '−'}${kg(Math.abs(sb.weightKg - sa.weightKg))} kg` : sb.reps !== sa.reps ? `${sb.reps > sa.reps ? '+' : '−'}${Math.abs(sb.reps - sa.reps)} ${sb.unit === 's' ? 's' : 'rép.'}` : '=';
    rounds.push({ id: e.exerciseId, name: e.name, before: doneText(sa), after: doneText(sb), delta: d, verdict });
  });
  if (!rounds.length) return null;
  const wins = rounds.filter((r) => r.verdict === 'win').length, losses = rounds.filter((r) => r.verdict === 'loss').length;
  const beforeKg = volume(ref), afterKg = cur.exercises.reduce((t, e) => t + e.sets.reduce((u, x) => u + (x.unit === 's' ? 0 : x.weightKg * x.reps), 0), 0);
  const pct = beforeKg > 0 && afterKg > 0 ? Math.round((afterKg / beforeKg - 1) * 100) : null;
  const longAgo = past.filter((s) => gap(s) <= 120).map((s) => volume(s));
  const isBest = afterKg > 0 && longAgo.length >= 3 && afterKg > Math.max(...longAgo);
  const d = new Date(ref.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  const phrase = isBest ? `Ta meilleure séance « ${cur.title} » depuis au moins 3 mois.` : wins > losses ? `${wins} exercice${wins > 1 ? 's' : ''} sur ${rounds.length} mieux que le ${d}. Tu progresses.` : wins === losses ? `Séance au niveau du ${d}. Garde le cap.` : `Un peu en dessous du ${d} : fatigue ou charge plus lourde ailleurs ? Rien d'alarmant.`;
  return { date: ref.date, wins, losses, draws: rounds.length - wins - losses, pct, beforeKg, afterKg, rounds, phrase, best: isBest };
}

/** Force estimée (1RM) de chaque exercice de la séance sur 3 mois, une valeur par séance. */
export function trajectories(sessions: Session[], cur: { date: string; exercises: ExerciseLog[] }, days = 90): Trajectory[] {
  const from = dayShift(cur.date, -days);
  return cur.exercises.map((e) => {
    const pts = sessions.filter((s) => s.date >= from && s.date < cur.date).sort((a, b) => a.date.localeCompare(b.date)).map((s) => { const x = s.exercises.find((y) => y.exerciseId === e.exerciseId); return x ? strength(x) : 0; }).filter((v) => v > 0);
    const now = strength(e); if (now > 0) pts.push(now);
    return { id: e.exerciseId, name: e.name, pts, delta: pts.length ? now - pts[0] : 0 };
  }).filter((t) => t.pts.length >= 3);
}
