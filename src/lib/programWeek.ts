import { Program, Session, Settings } from '../types';
import { DaysPerWeek, planExercises, readyProgram } from '../data/readyPrograms';
import { ReadyGear } from '../data/readySessions';
import { monday, newCycle } from './cycle';
import { today } from './nutrition';
import { dayShift } from './progress';

/**
 * Programme complet : ses séances ont chacune leur jour. Une séance manquée glisse au jour suivant, dans l'ordre,
 * et la semaine repart à neuf le lundi : on ne cumule jamais deux séances pour rattraper.
 */
export const dowOf = (d: string) => (new Date(`${d}T12:00:00`).getDay() + 6) % 7;
export const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
type Week = (Program & { plan: NonNullable<Program['plan']> })[];

/** Séances du programme pour la semaine de `d`, dans l'ordre. Vide tant qu'il n'a pas commencé. */
export function planWeek(programs: Program[], d = today()): Week {
  const m = monday(d);
  return (programs.filter((p) => p.plan && p.plan.from <= d && dayShift(m, p.plan.day) >= p.plan.from) as Week).sort((a, b) => a.plan.day - b.plan.day);
}
/** Le programme en place, même s'il commence plus tard. */
export const activePlan = (programs: Program[]) => programs.find((p) => p.plan)?.plan;
export const planOn = (programs: Program[], d = today()) => programs.some((p) => p.plan && p.plan.from <= d);

/** Séances de la semaine pas encore faites. */
const left = (programs: Program[], sessions: Session[], d: string) => {
  const m = monday(d);
  return planWeek(programs, d).filter((p) => !sessions.some((s) => s.title === p.name && s.date >= m && s.date >= p.plan.from && s.date <= d));
};
/** Séance prévue ce jour-là, manquées comprises. Pour un jour à venir, celle d'aujourd'hui est supposée faite. */
export function dueOn(programs: Program[], sessions: Session[], d = today()): Program | undefined {
  if (sessions.some((s) => s.date === d)) return undefined;
  const now = today();
  if (d > now) {
    const t = dueOn(programs, sessions, now);
    if (t) sessions = [...sessions, { id: 'prevu', date: now, title: t.name, minutes: 0, kcal: 0, exercises: [] }];
  }
  return left(programs, sessions, d).find((p) => p.plan.day <= dowOf(d));
}
/** Prochaine séance du programme : due aujourd'hui, sinon la suivante de la semaine, sinon la première. */
export function nextInPlan(programs: Program[], sessions: Session[], d = today()): { program: Program; day: number } | undefined {
  const due = dueOn(programs, sessions, d);
  if (due) return { program: due, day: dowOf(d) };
  const x = left(programs, sessions, d)[0] ?? (programs.filter((p) => p.plan) as Week).sort((a, b) => a.plan.day - b.plan.day)[0];
  return x && { program: x, day: x.plan.day };
}

/** Jours des séances : lundi en premier, ou décalés pour que la première tombe aujourd'hui (l'écart entre séances ne change pas). */
export const programDays = (gear: ReadyGear, days: DaysPerWeek, from: string) => {
  const shift = dowOf(from);
  return readyProgram(gear, days).map((x) => ({ ...x, day: (x.day + shift) % 7 }));
};
export const nextMonday = (d = today()) => (dowOf(d) ? dayShift(monday(d), 7) : d);

/** Retire le programme en place : les séances déjà faites au moins une fois restent dans « Mes séances ». */
export const dropPlan = (programs: Program[], sessions: Session[]): Program[] =>
  programs.filter((p) => !p.plan || sessions.some((s) => s.title === p.name && s.date >= p.plan!.from)).map((p) => { if (!p.plan) return p; const { plan: _, ...rest } = p; return rest; });

export function startPlan(o: { programs: Program[]; sessions: Session[]; cycle: Settings['cycle']; gear: ReadyGear; days: DaysPerWeek; from: string; id: () => string }): { programs: Program[]; cycle: NonNullable<Settings['cycle']> } {
  const kept = dropPlan(o.programs, o.sessions), taken = new Set(kept.map((p) => p.name));
  const mine = programDays(o.gear, o.days, o.from).map(({ day, session }): Program => {
    // un nom déjà pris brouillerait le suivi : les séances faites sont reconnues par leur nom
    let name = session.name; for (let i = 2; taken.has(name); i++) name = `${session.name} (${i})`;
    taken.add(name);
    return { id: o.id(), name, exercises: planExercises(session), warmup: 'auto', finisher: null, cooldown: true, plan: { day, from: o.from, gear: o.gear, days: o.days } };
  });
  return { programs: [...mine, ...kept], cycle: { ...newCycle(o.from), boosts: o.cycle?.boosts } };
}
