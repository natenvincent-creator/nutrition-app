import { DayEdits, MealEntry, MealSlot, Profile, Program, Session } from '../types';
import { RecoveryReport } from './recovery';
import { liftMuscles, MuscleKey } from '../sport/muscles';
import { sum, today } from './nutrition';
import { estMinutes } from '../sport/live';
import { DAY_NAMES, activePlan, dowOf, dueOn, nextInPlan, planOn } from './programWeek';

/** Un moment de la journée : repas, avant/après séance, séance. */
export interface PlanStep { key: string; time: string; at: number; title: string; sub: string; right?: string; kind: 'meal' | 'pre' | 'session' | 'post'; done: boolean; slotId?: string; late?: boolean; goal?: { kcal: number; protein: number } }
export interface DayPlan { steps: PlanStep[]; trainingDay: boolean; sessionDone: boolean; program?: Program; restPct: number; why: string; estKcal: number }

/** Calories d'une séance type : moyenne des dernières séances, sinon 350. */
export const estSessionKcal = (sessions: Session[]) => { const past = sessions.filter((s) => s.kcal > 0).slice(-6); return past.length ? Math.round(past.reduce((a, s) => a + s.kcal, 0) / past.length / 10) * 10 : 350; };
const wd = (d: string) => new Date(d + 'T12:00:00').getDay();
const addDays = (d: string, n: number) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
/** Jour d'entraînement probable : séance pas encore faite, objectif de la semaine non atteint, et soit tu t'entraînes d'habitude ce jour-là, soit il ne reste plus assez de jours. */
export function likelyTrainingDay(o: { sessions: Session[]; programs: Program[]; profile: Profile; edits?: DayEdits }, d = today()): boolean {
  const { sessions, profile } = o, programs = planOn(o.programs, d) ? o.programs : o.programs.filter((p) => !p.plan); // un programme qui commence lundi ne propose rien avant
  if (!programs.length || sessions.some((s) => s.date === d)) return false;
  if (o.edits?.date === d) { if (o.edits.skip) return false; if (o.edits.train) return true; }
  // programme complet : le jour est prévu, on ne devine plus
  if (planOn(programs, d)) return !!dueOn(programs, sessions, d);
  const goal = profile.about?.sessionsPerWeek ?? 4;
  const dow = (wd(d) + 6) % 7; // 0 = lundi
  const monday = addDays(d, -dow);
  const weekCount = sessions.filter((s) => s.date >= monday && s.date <= d).length;
  if (weekCount >= goal) return false;
  const daysLeft = 7 - dow; // aujourd'hui compris
  const habit = sessions.filter((s) => s.date >= addDays(d, -42) && s.date < d && wd(s.date) === wd(d)).length >= 2;
  return habit || daysLeft <= goal - weekCount || (sessions.length < 4 && weekCount < goal);
}
export const programMuscles = (p: Program) => Array.from(new Set(p.exercises.map((e) => liftMuscles(e.exerciseId).primary))) as MuscleKey[];
const SLOT_H: Record<string, number> = { breakfast: 8, lunch: 12.5, snack: 16, dinner: 20 };
const hhmm = (h: number) => `${Math.floor(h)} h${h % 1 ? ' 30' : ''}`;
/** Heure de séance tant que l'appli ne connaît pas la tienne. */
const DEFAULT_SESSION_H = 18;
/** Séance type dont les muscles sont les plus reposés. */
export function freshest(programs: Program[], rec: RecoveryReport): Program | undefined {
  const pct = (m: MuscleKey) => rec.muscles.find((x) => x.m === m)?.pct ?? 1;
  const tired = (p: Program) => programMuscles(p).reduce((t, m) => t + (1 - pct(m)), 0);
  return programs.slice().sort((a, b) => tired(a) - tired(b))[0];
}
/** Séance à proposer : celle du programme en cours, sinon la plus reposée. */
export const programFor = (programs: Program[], sessions: Session[], rec: RecoveryReport, d = today()): Program | undefined => (planOn(programs, d) ? nextInPlan(programs, sessions, d)?.program : undefined) ?? freshest(programs.some((p) => !p.plan) ? programs.filter((p) => !p.plan) : programs, rec);
/** Poids d'un repas dans la journée : une collation reste une collation. */
const shareOf = (s: MealSlot) => ({ breakfast: 0.25, lunch: 0.33, snack: 0.12, dinner: 0.3 } as Record<string, number>)[s.id] ?? (/collation|go[uû]ter|snack|encas/i.test(s.name) ? 0.12 : 0.22);
/** Un repas ne dépasse jamais 1,35 fois sa part normale : on ne rattrape pas une journée en une assiette. */
const STRETCH = 1.35;

/**
 * Plan du jour, calculé sur le téléphone (aucun appel IA) : repas (faits et à venir), séance conseillée
 * (la plus reposée, si l'objectif de la semaine n'est pas atteint), repas avant et après séance.
 */
export function dayPlan(o: { now?: Date; slots: MealSlot[]; todays: MealEntry[]; target: { kcal: number; protein: number }; eaten: { kcal: number; protein: number }; programs: Program[]; sessions: Session[]; rec: RecoveryReport; profile: Profile; weekCount: number; sessionHour?: number | null; edits?: DayEdits }): DayPlan {
  const { slots, todays, target, eaten, programs, sessions, rec, profile, weekCount } = o;
  const d = today(), edits = o.edits?.date === d ? o.edits : undefined;
  const SESSION_H = edits?.hour ?? o.sessionHour ?? DEFAULT_SESSION_H;
  const goal = profile.about?.sessionsPerWeek ?? 4;
  const sessionDone = sessions.some((s) => s.date === d);
  const pctOf = (m: MuscleKey) => rec.muscles.find((x) => x.m === m)?.pct ?? 1;
  const pinned = edits?.programId ? programs.find((p) => p.id === edits.programId) : undefined;
  const base = pinned ?? programFor(programs, sessions, rec, d);
  const program = base && pinned && edits?.exercises?.length ? { ...base, exercises: edits.exercises } : base;
  const ms = program ? programMuscles(program) : [];
  const restPct = ms.length ? ms.reduce((a, m) => a + pctOf(m), 0) / ms.length : 1;
  const trainingDay = !!program && likelyTrainingDay({ sessions, programs, profile, edits });
  const estKcal = estSessionKcal(sessions);

  const hours = (i: number, id: string) => SLOT_H[id] ?? 8 + (i * 12) / Math.max(1, slots.length - 1);
  const clock = (o.now ?? new Date()).getHours() + (o.now ?? new Date()).getMinutes() / 60;
  const noted = (s: MealSlot) => todays.some((m) => m.meal === s.id);
  // un repas passé depuis plus de 3 h et pas noté ne reçoit plus de calories : elles vont aux repas suivants
  const past = (s: MealSlot, i: number) => !noted(s) && clock > hours(i, s.id) + 3;
  const todo = slots.filter((s, i) => !noted(s) && !past(s, i));
  const all = slots.reduce((a, s) => a + shareOf(s), 0) || 1;
  const kLeft = Math.max(0, target.kcal - eaten.kcal), pLeft = Math.max(0, target.protein - eaten.protein);
  const aim = (s: MealSlot) => {
    // repas au restaurant : plus de calories pour ce repas, et une partie de ses protéines avancée sur les autres
    const kw = (x: MealSlot) => shareOf(x) * (x.id === edits?.out ? 1.25 : 1), pw = (x: MealSlot) => shareOf(x) * (x.id === edits?.out ? 0.7 : 1);
    const b = edits?.boost && s.id !== edits.out && todo.some((x) => x.id === edits.boost!.slot) ? edits.boost : undefined;
    const kPart = kw(s) / (todo.reduce((a, x) => a + kw(x), 0) || 1), pPart = pw(s) / (todo.filter((x) => x.id !== b?.slot).reduce((a, x) => a + pw(x), 0) || 1);
    const max = (shareOf(s) / all) * STRETCH, kMax = max * (s.id === edits?.out ? 1.15 : 1);
    return { kcal: Math.round(Math.min(kLeft * kPart, target.kcal * kMax) / 10) * 10, protein: b?.slot === s.id ? Math.round(Math.min(pLeft, b.protein)) : Math.round(Math.min(Math.max(0, pLeft - (b?.protein ?? 0)) * pPart, Math.max(20, target.protein * max * (edits?.out && s.id !== edits.out ? 1.5 : 1)))) };
  };
  const over = todo.length ? Math.round((kLeft - todo.reduce((a, s) => a + aim(s).kcal, 0)) / 50) * 50 : 0;
  const steps: PlanStep[] = slots.map((s, i) => {
    const items = todays.filter((m) => m.meal === s.id), h = hours(i, s.id), t = sum(items), g = aim(s), late = past(s, i);
    return { key: `m-${s.id}`, time: hhmm(h), at: h, kind: 'meal' as const, slotId: s.id, done: items.length > 0, title: s.id === edits?.out && !items.length ? `${s.name} au restaurant` : s.name,
      sub: items.length ? `Noté : ${Math.round(t.kcal)} kcal, ${Math.round(t.protein)} g de protéines` : late ? 'Pas encore noté : ajoute-le si tu l\'as mangé' : g.kcal ? `Vise ${g.kcal} kcal dont ${g.protein} g de protéines` : 'Objectif du jour déjà atteint',
      right: items.length ? '✓' : late ? 'Noter' : g.kcal ? `${g.kcal} kcal` : undefined, late, goal: !items.length && !late && g.kcal ? g : undefined };
  });
  const post = Math.min(40, Math.max(25, Math.round(profile.weightKg * 0.4)));
  if (trainingDay && program) {
    steps.push({ key: 'pre', time: hhmm(SESSION_H - 1.5), at: SESSION_H - 1.5, kind: 'pre', done: false, title: 'Avant la séance', sub: `${Math.round(profile.weightKg)} g de glucides, 1 à 2 h avant : banane, flocons, pain`, right: `${Math.round(profile.weightKg)} g G` });
    steps.push({ key: 'session', time: hhmm(SESSION_H), at: SESSION_H, kind: 'session', done: false, title: program.name, sub: `${program.exercises.length} exercice${program.exercises.length > 1 ? 's' : ''}, environ ${estMinutes(program.exercises)} min`, right: 'Lancer' });
    steps.push({ key: 'post', time: hhmm(SESSION_H + 1.5), at: SESSION_H + 1.5, kind: 'post', done: false, title: 'Après la séance', sub: `${post} g de protéines dans les 2 h, et de l'eau`, right: `${post} g P` });
  } else if (sessionDone) {
    steps.push({ key: 'session', time: 'Fait', at: 99, kind: 'session', done: true, title: 'Séance terminée', sub: `Pense à ${post} g de protéines dans les 2 h`, right: '✓' });
  }
  steps.sort((a, b) => a.at - b.at);
  const catchUp = over >= 150 ? ` Il manquera environ ${over} kcal ce soir : inutile de tout rattraper d'un coup, reprends normalement demain.` : '';
  const why = (trainingDay
    ? `${planOn(programs, d) && !pinned ? 'Séance prévue par ton programme' : 'Séance conseillée'} : ${program!.name}. Ses muscles sont reposés à ${Math.round(restPct * 100)} %${restPct < 0.6 ? ' (encore un peu fatigués : vise léger)' : ''} et tu as fait ${weekCount} séance${weekCount > 1 ? 's' : ''} sur ${goal} cette semaine. Les glucides avant la séance remplissent tes réserves d'énergie, les protéines après réparent le muscle. Estimation, pas un avis médical.`
    : edits?.skip ? 'Tu as choisi de ne pas t\'entraîner aujourd\'hui : ton objectif de calories est celui d\'un jour de repos.'
    : sessionDone ? 'Ta séance du jour est faite : le plus utile maintenant est de manger assez de protéines et de bien dormir pour récupérer.'
    : planOn(programs, d) ? 'Repos prévu par ton programme : c\'est entre les séances que le muscle progresse.'
    : programs.length && programs.every((p) => p.plan) ? `Ton programme commence ${DAY_NAMES[dowOf(activePlan(programs)!.from)].toLowerCase()} : profite de ces jours pour bien manger et bien dormir.`
    : programs.length ? (weekCount >= goal ? `Tu as déjà fait ${weekCount} séances sur ${goal} cette semaine : aujourd'hui, repos conseillé pour que le muscle progresse.` : 'Tes muscles principaux sont encore en récupération : une journée de repos ou de marche est plus utile qu\'une séance de plus.')
    : 'Enregistre une séance type et Olos te dira chaque jour quand la faire, avec les repas adaptés.') + catchUp;
  return { steps, trainingDay, sessionDone, program: trainingDay ? program : undefined, restPct, why, estKcal };
}
