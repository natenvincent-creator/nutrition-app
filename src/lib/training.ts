import { Group, GROUPS } from '../data/exercises';
import { liftGroup } from '../data/liftInfo';
import { ExerciseLog, Program, Session } from '../types';
import { volume } from './nutrition';

const DAY = 864e5;
/** Les séances n'ont qu'une date (AAAA-MM-JJ) : on les place en fin de journée. */
const t = (d: string) => new Date(d.length === 10 ? `${d}T18:00:00` : d).getTime();

/** Lundi 00:00 de la semaine qui contient `now`. */
export function weekStart(now = Date.now()) {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  return d.getTime() - ((d.getDay() + 6) % 7) * DAY;
}

/** Les 7 jours de la semaine en cours : séances faites chaque jour. */
export function weekDays(sessions: Session[], now = Date.now()) {
  const start = weekStart(now), today = Math.floor((now - start) / DAY);
  return Array.from({ length: 7 }, (_, i) => {
    const day = sessions.filter((s) => { const x = t(s.date); return x >= start + i * DAY && x < start + (i + 1) * DAY; });
    return { letter: 'LMMJVSD'[i], sessions: day, today: i === today, future: i > today };
  });
}

/** Totaux d'une période [from, to[ : nombre, volume (kg), minutes, kcal. */
export function totals(sessions: Session[], from: number, to: number) {
  const w = sessions.filter((s) => t(s.date) >= from && t(s.date) < to);
  return { n: w.length, vol: w.reduce((a, s) => a + volume(s), 0), min: w.reduce((a, s) => a + s.minutes, 0), kcal: w.reduce((a, s) => a + (s.kcal || 0), 0) };
}

/** Semaines consécutives (jusqu'à celle-ci) avec au moins une séance. */
export function weekStreak(sessions: Session[], now = Date.now()) {
  let n = 0, start = weekStart(now);
  if (!totals(sessions, start, start + 7 * DAY).n) start -= 7 * DAY; // la semaine en cours n'est pas finie
  while (totals(sessions, start, start + 7 * DAY).n) { n++; start -= 7 * DAY; }
  return n;
}

/** Dernière fois qu'un exercice a été fait : la meilleure série, et l'écart avec la fois d'avant. */
export function lastPerf(sessions: Session[], exerciseId: string) {
  const all: ExerciseLog[] = [];
  sessions.slice().sort((a, b) => b.date.localeCompare(a.date)).forEach((s) => s.exercises.forEach((e) => { if (e.exerciseId === exerciseId && e.sets.length) all.push(e); }));
  // les séances allégées ne comptent que s'il n'y a rien d'autre
  const logs = all.some((e) => !e.eased) ? all.filter((e) => !e.eased) : all;
  if (!logs.length) return null;
  const top = (e: ExerciseLog) => e.sets.reduce((b, x) => (x.weightKg > b.weightKg || (x.weightKg === b.weightKg && x.reps > b.reps) ? x : b), e.sets[0]);
  const a = top(logs[0]), b = logs[1] ? top(logs[1]) : null;
  return { sets: logs[0].sets.length, reps: a.reps, kg: a.weightKg, dKg: b ? a.weightKg - b.weightKg : 0, dReps: b && a.weightKg === b.weightKg ? a.reps - b.reps : 0 };
}

/** Heures de récupération conseillées par groupe (les gros groupes récupèrent plus lentement). */
const NEED: Record<Group, number> = { Pectoraux: 48, Dos: 60, 'Épaules': 48, Biceps: 40, Triceps: 40, Jambes: 72, Abdos: 24 };

export type Recovery = { group: Group; sets: number; hoursLeft: number; last?: number };
/**
 * Récupération par groupe musculaire, d'après la dernière séance qui l'a travaillé.
 * Plus il y a eu de séries, plus il faut de temps (jusqu'à +30 %).
 */
export function recovery(sessions: Session[], now = Date.now()): Recovery[] {
  return GROUPS.map((g) => {
    const s = sessions.filter((x) => x.exercises.some((e) => liftGroup(e.exerciseId) === g)).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!s) return { group: g, sets: 0, hoursLeft: 0 };
    const sets = s.exercises.filter((e) => liftGroup(e.exerciseId) === g).reduce((a, e) => a + e.sets.length, 0);
    const need = NEED[g] * (1 + Math.min(0.3, Math.max(0, sets - 6) * 0.05));
    const since = (now - t(s.date)) / 36e5;
    return { group: g, sets, hoursLeft: Math.max(0, Math.round(need - since)), last: t(s.date) };
  });
}

/** Séries par groupe musculaire sur la semaine en cours. */
export function setsByGroup(sessions: Session[], now = Date.now()) {
  const from = weekStart(now), m = new Map<Group, number>(GROUPS.map((g) => [g, 0]));
  sessions.filter((s) => t(s.date) >= from).forEach((s) => s.exercises.forEach((e) => { const g = liftGroup(e.exerciseId); if (g) m.set(g, (m.get(g) ?? 0) + e.sets.length); }));
  return GROUPS.map((g) => ({ group: g, sets: m.get(g) ?? 0 }));
}

/** Évolution du volume d'une séance type entre ses deux dernières fois (en %). */
export function programTrend(sessions: Session[], p: Program) {
  const done = sessions.filter((s) => s.title === p.name).sort((a, b) => b.date.localeCompare(a.date));
  const last = done[0], prev = done[1];
  return { last, minutes: last?.minutes, pct: last && prev && volume(prev) ? Math.round(((volume(last) - volume(prev)) / volume(prev)) * 100) : null };
}

/** Records battus récemment : meilleure charge d'un exercice battue dans les `days` derniers jours. */
export function recentRecords(sessions: Session[], days = 30, now = Date.now()) {
  const best = new Map<string, number>(), out: { id: string; name: string; kg: number; reps: number; gain: number; date: string }[] = [];
  sessions.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((s) => s.exercises.forEach((e) => {
    const top = e.sets.reduce((b, x) => (x.weightKg > b.weightKg ? x : b), { weightKg: 0, reps: 0 });
    if (!top.weightKg) return;
    const old = best.get(e.exerciseId);
    if (old != null && top.weightKg > old && now - t(s.date) < days * DAY) {
      const i = out.findIndex((r) => r.id === e.exerciseId);
      const rec = { id: e.exerciseId, name: e.name, kg: top.weightKg, reps: top.reps, gain: top.weightKg - (i >= 0 ? out[i].kg - out[i].gain : old), date: s.date };
      if (i >= 0) out[i] = rec; else out.push(rec);
    }
    best.set(e.exerciseId, Math.max(old ?? 0, top.weightKg));
  }));
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** Groupes travaillés par une séance type. */
export const programGroups = (p: Program) => Array.from(new Set(p.exercises.map((e) => liftGroup(e.exerciseId)).filter(Boolean))) as Group[];
