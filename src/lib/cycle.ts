import { kindOf } from './goal';
import { CheckIn, Cycle, MealEntry, Profile, Program, ProgramExercise, Session, Settings } from '../types';
import { MUSCLE_LABEL, liftMuscles } from '../sport/muscles';
import { dailyTargets, today } from './nutrition';
import { isCompound } from './sessionReview';
import { dayShift } from './progress';
import { dur, epley, fnum, sleepHours } from './suivi';

/**
 * Programme sur six semaines : cinq semaines qui montent, puis une plus légère. Tout est calculé sur le téléphone.
 * Repère : les sportifs de force interrogés font une semaine légère toutes les 5,6 semaines en moyenne, surtout avec
 * moins de séries et des charges plus basses sur les gros exercices. Les séances types ne sont jamais modifiées.
 */
export const WEEKS: { title: string; text: string; /** gros exercices qui gagnent une série */ plus: number; easy?: boolean }[] = [
  { title: 'On prend les repères', text: 'Tes séries habituelles, sans aller à l\'échec.', plus: 0 },
  { title: 'Une répétition de plus', text: 'Mêmes charges : gagne une répétition dès que tu peux.', plus: 0 },
  { title: 'Une série de plus', text: 'Sur le premier gros exercice de chaque séance.', plus: 1 },
  { title: 'On monte encore', text: 'Une série de plus sur les deux premiers gros exercices.', plus: 2 },
  { title: 'La plus dure du cycle', text: 'Une série de plus sur trois exercices. La suivante sera plus légère.', plus: 3 },
  { title: 'Plus légère, pour récupérer', text: 'Moitié moins de séries et 15 % de charge en moins. La fatigue tombe et tu repars plus fort.', plus: 0, easy: true },
];
export const EASY_K = 0.85;
/** Durée d'un déblocage : deux semaines avec une série de plus. */
export const BOOST_DAYS = 14;
const MAX_SETS = 6, STUCK_DAYS = 14, LOW_SETS = 10;

export const days = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
export const monday = (d = today()) => dayShift(d, -((new Date(`${d}T12:00:00`).getDay() + 6) % 7));
export const r25 = (v: number) => (v >= 20 ? Math.round(v / 2.5) * 2.5 : Math.max(1, Math.round(v)));
export const newCycle = (d = today()): Cycle => ({ start: monday(d), boosts: {} });

/** Où on en est : semaine 0 à 5, et numéro du cycle. Après la semaine légère, un nouveau cycle s'enchaîne. */
export function cycleAt(cy: Cycle | undefined, d = today()) {
  if (!cy?.start) return null;
  const n = Math.max(0, Math.floor(days(cy.start, d) / 7));
  return { week: n % 6, round: Math.floor(n / 6) + 1, start: dayShift(cy.start, Math.floor(n / 6) * 42) };
}
const isMain = (e: ProgramExercise) => isCompound(e.exerciseId);

/** Séries (et allègement) d'une séance pour une semaine du cycle. */
export function weekExercises(ex: ProgramExercise[], week: number): ProgramExercise[] {
  const w = WEEKS[week];
  if (w.easy) return ex.map((e) => ({ ...e, sets: Math.max(1, Math.ceil(e.sets / 2)), deload: EASY_K }));
  if (!w.plus) return ex;
  const order = [...ex.filter(isMain), ...ex.filter((e) => !isMain(e))].slice(0, w.plus);
  // un superset garde le même nombre de séries des deux côtés
  return ex.map((e) => (order.includes(e) && !e.superset && e.sets < MAX_SETS ? { ...e, sets: e.sets + 1 } : e));
}
const boostOn = (cy: Cycle, id: string, d: string) => { const b = cy.boosts?.[id]; return b && d >= b.from && days(b.from, d) < BOOST_DAYS ? b : undefined; };

/** Séances types telles que le programme les prévoit aujourd'hui. */
export function cyclePrograms(programs: Program[], settings: Pick<Settings, 'cycle'>, sessions: Session[], d = today()): Program[] {
  const cy = settings.cycle, at = cycleAt(cy, d);
  if (!cy) return programs;
  const week = at?.week ?? 0;
  return programs.map((p) => {
    let ex = weekExercises(p.exercises, week);
    if (!WEEKS[week].easy) ex = ex.map((e) => {
      const b = boostOn(cy, e.exerciseId, d);
      if (!b) return e;
      const base = p.exercises.find((x) => x.exerciseId === e.exerciseId)!, tried = sessions.some((s) => s.date >= b.from && s.exercises.some((x) => x.exerciseId === e.exerciseId && x.sets.length));
      // la charge baisse une fois, puis la progression habituelle reprend
      return { ...e, sets: Math.min(MAX_SETS, Math.max(e.sets, base.sets + 1)), ...(tried ? {} : { startKg: b.kg }) };
    });
    return ex === p.exercises || ex.every((e, i) => e === p.exercises[i]) ? p : { ...p, exercises: ex };
  });
}

export interface Point { d: string; kg: number; reps: number; e: number }
/** Meilleure série de chaque séance sur cet exercice, sans les séances allégées. */
export function points(sessions: Session[], id: string): Point[] {
  const m = new Map<string, Point>();
  sessions.forEach((s) => s.exercises.forEach((x) => {
    if (x.exerciseId !== id || x.eased) return;
    x.sets.forEach((t) => { if (t.weightKg > 0) { const e = epley(t.weightKg, t.reps), o = m.get(s.date); if (!o || e > o.e) m.set(s.date, { d: s.date, kg: t.weightKg, reps: t.reps, e }); } });
  }));
  return [...m.values()].sort((a, b) => a.d.localeCompare(b.d));
}

export type LiftState = 'stuck' | 'up' | 'flat' | 'new';
export interface Lift { id: string; name: string; pts: Point[]; kg: number; /** kg par semaine, mesurés */ rate: number; state: LiftState; weeks: number; gain: number; main: boolean }
/** Un exercice est bloqué quand au moins trois séances de suite, sur deux semaines ou plus, ne battent plus son meilleur niveau. */
export function liftOf(sessions: Session[], id: string, name: string, d = today()): Lift | null {
  const all = points(sessions, id);
  if (!all.length) return null;
  const pts = all.filter((p) => days(p.d, d) <= 42), last = all[all.length - 1], main = isCompound(id);
  const best = all.reduce((b, p) => (p.e > b.e + 0.01 ? p : b), all[0]), since = all.filter((p) => p.d > best.d).length;
  const span = pts.length ? days(pts[0].d, last.d) : 0, gain = pts.length ? last.kg - pts[0].kg : 0;
  const fresh = days(last.d, d) <= 21, stuck = fresh && since >= 3 && days(best.d, last.d) >= STUCK_DAYS;
  const state: LiftState = stuck ? 'stuck' : all.length < 3 || span < 7 ? 'new' : gain > 0 ? 'up' : 'flat';
  const rate = state === 'new' || span < 7 ? (main ? 1.25 : 0.6) : Math.min(2.5, Math.max(0, (gain / span) * 7));
  return { id, name, pts, kg: last.kg, rate, state, weeks: Math.floor(days(best.d, d) / 7), gain, main };
}
/** Exercices chargés des séances types : les gros d'abord, puis dans l'ordre des séances. */
export function lifts(programs: Program[], sessions: Session[], d = today()): Lift[] {
  const seen = new Map<string, string>();
  const longest = Math.max(0, ...programs.map((p) => p.exercises.length));
  for (let i = 0; i < longest; i++) programs.forEach((p) => { const e = p.exercises[i]; if (e && !seen.has(e.exerciseId)) seen.set(e.exerciseId, e.name); });
  const out = [...seen].map(([id, name]) => liftOf(sessions, id, name, d)).filter(Boolean) as Lift[];
  return [...out.filter((l) => l.main), ...out.filter((l) => !l.main)];
}

/** Charge prévue dans `n` semaines, au rythme mesuré. Bloqué : rien ne monte tant qu'on n'a rien changé. */
export function forecast(l: Lift, cy: Cycle | undefined, n: number, d = today()): number {
  const at = cycleAt(cy, d), week = ((at?.week ?? 0) + n) % 6, b = cy && boostOn(cy, l.id, d);
  // une semaine légère ne fait pas progresser : on ne la compte pas
  let up = 0; for (let k = 1; k <= n; k++) if (!WEEKS[((at?.week ?? 0) + k) % 6].easy) up++;
  const kg = b ? b.kg + up * Math.max(1.25, l.rate) : l.kg + up * (l.state === 'stuck' ? 0 : l.rate);
  return r25(WEEKS[week].easy ? kg * EASY_K : Math.max(kg, b ? 0 : l.kg));
}
/** Meilleure charge faite pendant une semaine passée du cycle en cours. */
export function doneIn(sessions: Session[], id: string, cy: Cycle, week: number, d = today()): number | null {
  const at = cycleAt(cy, d)!, from = dayShift(at.start, week * 7), to = dayShift(from, 7);
  const kg = sessions.filter((s) => s.date >= from && s.date < to).flatMap((s) => s.exercises.filter((x) => x.exerciseId === id).flatMap((x) => x.sets.map((t) => t.weightKg)));
  return kg.length && Math.max(...kg) > 0 ? Math.max(...kg) : null;
}
/** Séries prévues sur une semaine, pour le nombre de séances visé. */
export function weekSets(programs: Program[], week: number, perWeek: number): number {
  if (!programs.length) return 0;
  return Math.round((programs.reduce((t, p) => t + weekExercises(p.exercises, week).reduce((a, e) => a + e.sets, 0), 0) / programs.length) * perWeek);
}

export interface Cause { key: 'sleep' | 'kcal' | 'sets'; label: string; value: string; sub: string; bad: boolean | null }
interface Data { sessions: Session[]; checkins: CheckIn[]; meals: MealEntry[]; profile: Profile }
/** Ce qui peut freiner un exercice : sommeil, calories, séries du muscle. `bad: null` = pas assez de données pour le dire. */
export function causes(l: Lift, o: Data, d = today()): Cause[] {
  const from = dayShift(d, -14), goal = o.profile.about?.sleepH ?? 8;
  const nights = o.checkins.filter((x) => x.date > from && x.date <= d).map(sleepHours).filter((h): h is number => h != null);
  const sl = nights.length ? nights.reduce((a, b) => a + b, 0) / nights.length : 0, short = nights.filter((h) => h < 7).length;
  const target = dailyTargets(o.profile).kcal, by = new Map<string, number>();
  o.meals.forEach((m) => { if (m.date >= from && m.date < d) by.set(m.date, (by.get(m.date) ?? 0) + m.kcal); });
  // un jour à moins de la moitié de l'objectif est sans doute mal noté, pas un vrai déficit
  const logged = [...by.values()].filter((k) => k > target * 0.5), gap = logged.length ? Math.round((logged.reduce((a, b) => a + b, 0) / logged.length - target) / 10) * 10 : 0;
  const m = liftMuscles(l.id).primary;
  let sets = 0;
  o.sessions.forEach((s) => { if (s.date > dayShift(d, -21) && s.date <= d) s.exercises.forEach((x) => { const y = liftMuscles(x.exerciseId); sets += x.sets.length * (y.primary === m ? 1 : y.secondary.includes(m) ? 0.5 : 0); }); });
  const per = Math.round(sets / 3);
  return [
    nights.length >= 3 ? { key: 'sleep', label: 'Sommeil', value: dur(sl), bad: sl < 7, sub: sl < 7 ? `Sous 7 h, ${short} nuit${short > 1 ? 's' : ''} sur ${nights.length}` : sl < goal ? 'Correct, un peu sous ton objectif' : 'Tu dors assez' }
      : { key: 'sleep', label: 'Sommeil', value: 'Peu noté', bad: null, sub: 'Note trois nuits pour le savoir' },
    logged.length >= 3 ? { key: 'kcal', label: 'Calories', value: `${gap > 0 ? '+ ' : gap < 0 ? '− ' : ''}${Math.abs(gap)} par jour`, bad: gap <= -150, sub: gap <= -150 ? 'Sous ta cible, sur deux semaines' : kindOf(o.profile) === 'loss' ? 'À ta cible. En perte de poids, garder ses charges est déjà un bon résultat' : 'Tu manges assez pour progresser' }
      : { key: 'kcal', label: 'Calories', value: 'Peu notées', bad: null, sub: 'Note trois journées pour le savoir' },
    { key: 'sets', label: MUSCLE_LABEL[m], value: `${per} série${per > 1 ? 's' : ''}`, bad: per < LOW_SETS, sub: per < LOW_SETS ? 'Par semaine, sous le repère de 10' : 'Par semaine, c\'est suffisant' },
  ];
}
export interface Fix { kg: number; text: string; bed: boolean; eat: boolean }
/** Déblocage : on redescend d'un cran, avec une série de plus pendant deux semaines, puis on remonte. */
export function fixOf(l: Lift, cs: Cause[]): Fix {
  const kg = Math.min(r25(l.kg * 0.95), l.kg >= 20 ? l.kg - 2.5 : Math.max(1, l.kg - 1)), bed = !!cs.find((x) => x.key === 'sleep')?.bad, eat = !!cs.find((x) => x.key === 'kcal')?.bad;
  const also = [bed ? 'dors un peu plus' : '', eat ? 'mange à ta cible' : ''].filter(Boolean).join(' et ');
  return { kg, bed, eat, text: `Je te propose ${fnum(kg)} kg avec une série de plus pendant deux semaines, puis on remonte.${also ? ` En même temps, ${also}\u00a0: ça compte autant.` : ''}` };
}
export const withBoost = (cy: Cycle | undefined, id: string, kg: number, d = today()): Cycle => { return { ...cy, boosts: { ...cy?.boosts, [id]: { from: d, kg } } }; };
export const withoutBoost = (cy: Cycle, id: string): Cycle => { const { [id]: _, ...boosts } = cy.boosts ?? {}; return { ...cy, boosts }; };
export const boosted = (cy: Cycle | undefined, id: string, d = today()) => (cy ? boostOn(cy, id, d) : undefined);
/** Longue coupure : mieux vaut repartir de la première semaine. */
export const longBreak = (sessions: Session[], cy: Cycle | undefined, d = today()) => { const at = cycleAt(cy, d); if (!cy || !at || (at.week === 0 && at.round === 1)) return false; const last = sessions.reduce((a, s) => (s.date > a ? s.date : a), ''); return !last || days(last, d) >= 10; };
