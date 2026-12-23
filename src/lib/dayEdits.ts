import { DayEdits, MealEntry, MealSlot, Profile, Program, ProgramExercise, Session, Settings, WorkoutEntry } from '../types';
import { dailyTargets, sum, today } from './nutrition';
import { DayPlan, dayPlan, estSessionKcal, freshest, likelyTrainingDay } from './plan';
import { RecoveryReport } from './recovery';
import { usualSessionHour } from './moment';
import { dayShift } from './progress';
import { fnum } from './suivi';
import { estMinutes } from '../sport/live';

/** Séances types, avec celle du jour adaptée par Olos. Rien n'est enregistré dans la séance type. */
export const withEdits = (programs: Program[], e?: DayEdits): Program[] =>
  e?.date === today() && e.programId && e.exercises?.length ? programs.map((p) => (p.id === e.programId ? { ...p, exercises: e.exercises! } : p)) : programs;

type NewMeal = Omit<MealEntry, 'id'>;
/** Ce qu'Olos sait faire. L'IA choisit l'action ; tous les chiffres sont calculés ici. */
export type Act =
  | { type: 'shorten'; minutes: number }
  | { type: 'hour'; hour: number }
  | { type: 'skip' }
  | { type: 'swap'; from: string; to: { id: string; name: string } }
  | { type: 'out'; slot: string }
  | { type: 'copy'; slot: string; from: string; fromSlot?: string }
  | { type: 'add'; slot: string; entries: NewMeal[]; missing?: string[] }
  | { type: 'water'; ml: number }
  | { type: 'weight'; kg: number };

export interface DayInput { now: Date; profile: Profile; meals: MealEntry[]; workouts: WorkoutEntry[]; slots: MealSlot[]; programs: Program[]; sessions: Session[]; settings: Settings; rec: RecoveryReport; waterMl: number; lastKg?: number }
export interface Row { key: string; time: string; title: string; sub: string; val: string; old?: string; changed: boolean; done: boolean; off?: boolean }
export interface Proposal { edits?: DayEdits; add: NewMeal[]; water: number; kg?: number; rows: Row[]; extras: { label: string; old: string; val: string }[]; why: string[]; ok: boolean }

const int = (v: number) => Math.round(v).toLocaleString('fr-FR');
const weekTrained = (sessions: Session[], d: string) => { const dow = (new Date(d + 'T12:00:00').getDay() + 6) % 7, mon = dayShift(d, -dow); return new Set(sessions.filter((s) => s.date >= mon && s.date <= d).map((s) => s.date)).size; };

/** Plan et cible du jour pour un état donné (réel ou proposé) : mêmes calculs que l'accueil. */
export function planFor(o: DayInput, edits = o.settings.dayEdits, extra: NewMeal[] = []): { plan: DayPlan; target: ReturnType<typeof dailyTargets>; todays: MealEntry[] } {
  const d = today(), { sessions, programs, profile } = o;
  const burned = [...o.workouts, ...sessions].filter((w) => w.date === d).reduce((a, w) => a + w.kcal, 0);
  const training = o.settings.adaptiveTargets !== false && likelyTrainingDay({ sessions, programs, profile, edits }, d);
  const target = dailyTargets(profile, burned + (training ? estSessionKcal(sessions) : 0));
  const todays = [...o.meals.filter((m) => m.date === d), ...extra.map((m, i) => ({ ...m, id: `new-${i}` }))];
  return { target, todays, plan: dayPlan({ now: o.now, slots: o.slots, todays, target, eaten: sum(todays), programs, sessions, rec: o.rec, profile, weekCount: weekTrained(sessions, d), sessionHour: usualSessionHour(sessions), edits }) };
}

/** Raccourcit une séance : les premiers exercices (les plus importants) sont gardés, on enlève en partant de la fin. */
export function shorten(ex: ProgramExercise[], minutes: number): ProgramExercise[] {
  const out = ex.map((e) => ({ ...e }));
  while (estMinutes(out) > minutes) {
    if (out.length > 4) { out.pop(); continue; }
    const i = out.map((e) => e.sets).reduceRight((best, n, k) => (n > 2 && (best < 0 || n > out[best].sets) ? k : best), -1);
    if (i >= 0) { out[i].sets--; continue; }
    if (out.length > 1) { out.pop(); continue; }
    break;
  }
  // un superset dont il ne reste qu'un exercice redevient un exercice normal
  return out.map((e) => (e.superset && out.filter((x) => x.superset === e.superset).length < 2 ? { ...e, superset: undefined } : e));
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} et ${xs[xs.length - 1]}`);
export const hourText = (h: number) => `${Math.floor(h)} h${h % 1 ? ` ${String(Math.round((h % 1) * 60)).padStart(2, '0')}` : ''}`;

function rowsOf(p: ReturnType<typeof planFor>): Row[] {
  return p.plan.steps.map((s) => {
    const items = s.kind === 'meal' ? p.todays.filter((m) => m.meal === s.slotId) : [], t = sum(items), prog = p.plan.program;
    const val = items.length ? `${int(t.kcal)} kcal` : s.kind === 'meal' ? (s.goal ? `${int(s.goal.kcal)} kcal` : s.late ? 'À noter' : '') : s.kind === 'session' ? (s.done ? 'Faite' : `${estMinutes(prog?.exercises ?? [])} min`) : s.right ?? '';
    const sub = items.length ? `Noté, ${Math.round(t.protein)} g de protéines` : s.kind === 'meal' ? (s.goal ? `${s.goal.protein} g de protéines` : s.late ? 'Pas encore noté' : 'Objectif déjà atteint')
      : s.kind === 'session' && prog && !s.done ? `${prog.exercises.length} exercice${prog.exercises.length > 1 ? 's' : ''}, ${prog.exercises.reduce((a, e) => a + e.sets, 0)} séries` : s.kind === 'pre' ? 'Glucides, 1 à 2 h avant' : s.kind === 'post' ? 'Protéines dans les 2 h' : s.sub;
    return { key: s.key, time: s.time, title: s.title, sub, val, changed: false, done: s.done };
  });
}

/** Ta journée telle qu'elle est maintenant. */
export const currentRows = (o: DayInput) => rowsOf(planFor(o));

/** Prépare les changements demandés et les pose sur la journée. Rien n'est enregistré ici. */
export function propose(o: DayInput, acts: Act[]): Proposal {
  const d = today(), before = planFor(o), why: string[] = [], add: NewMeal[] = [], extras: Proposal['extras'] = [];
  let edits: DayEdits | undefined = o.settings.dayEdits?.date === d ? { ...o.settings.dayEdits } : undefined;
  let water = 0, kg: number | undefined, touched = false;
  const swapped: string[] = [], name = (id: string) => (o.slots.find((s) => s.id === id)?.name ?? 'Repas');
  const patch = (p: Partial<DayEdits>) => { edits = { ...(edits ?? { date: d }), ...p }; touched = true; };
  /** Séance du jour : celle du plan, sinon la plus reposée (tu décides de t'entraîner quand même). */
  const session = () => (before.plan.sessionDone ? undefined : withEdits(o.programs, edits).find((p) => p.id === (edits?.programId ?? before.plan.program?.id)) ?? freshest(o.programs, o.rec));
  const noSession = () => why.push(before.plan.sessionDone ? 'Ta séance du jour est déjà faite.' : 'Crée d\'abord une séance type dans Sport, et je pourrai l\'adapter.');

  for (const a of acts) {
    if (a.type === 'shorten') {
      const p = session(); if (!p) { noSession(); continue; }
      const was = estMinutes(p.exercises), want = Math.max(10, a.minutes);
      if (was <= want) { why.push(`${p.name} dure déjà environ ${was} min : rien à enlever.`); continue; }
      const next = shorten(p.exercises, want), gone = p.exercises.slice(next.length).map((e) => e.name), fewer = next.filter((e, i) => e.sets < p.exercises[i].sets).length;
      patch({ programId: p.id, exercises: next, train: true, skip: false });
      why.push(`Je garde le début de ta séance, le plus important${gone.length ? `, et j'enlève ${list(gone)}` : ''}${fewer ? `, avec moins de séries sur ${fewer} exercice${fewer > 1 ? 's' : ''}` : ''}. Compte environ ${estMinutes(next)} min, sans l'échauffement.`);
    } else if (a.type === 'swap') {
      const p = session(); if (!p) { noSession(); continue; }
      const i = p.exercises.findIndex((e) => e.exerciseId === a.from);
      if (i < 0 || p.exercises.some((e) => e.exerciseId === a.to.id)) { why.push(i < 0 ? `Cet exercice n'est pas dans ${p.name}.` : `${a.to.name} est déjà dans ta séance.`); continue; }
      const { sets, reps, superset } = p.exercises[i];
      swapped.push(a.to.name);
      patch({ programId: p.id, train: true, skip: false, exercises: p.exercises.map((e, k) => (k === i ? { exerciseId: a.to.id, name: a.to.name, sets, reps, superset } : e)) });
      why.push(`${a.to.name} remplace ${p.exercises[i].name}, pour aujourd'hui seulement.`);
    } else if (a.type === 'hour') {
      const p = session(); if (!p) { noSession(); continue; }
      const h = Math.max(5, Math.min(22.5, Math.round(a.hour * 2) / 2));
      patch({ programId: p.id, hour: h, train: true, skip: false });
      why.push(`Séance à ${hourText(h)}. Les glucides d'avant et les protéines d'après suivent l'horaire.`);
    } else if (a.type === 'skip') {
      if (before.plan.sessionDone) { noSession(); continue; }
      if (!before.plan.trainingDay) { why.push('Aucune séance n\'est prévue aujourd\'hui.'); continue; }
      const { exercises, hour, ...rest } = edits ?? { date: d };
      edits = { ...rest, programId: undefined, skip: true, train: false }; touched = true;
      const t = planFor(o, edits).target.kcal;
      why.push(`Pas de séance aujourd'hui${t < before.target.kcal ? ` : ton objectif passe de ${int(before.target.kcal)} à ${int(t)} kcal` : ''}. Elle te sera proposée un autre jour.`);
    } else if (a.type === 'out') {
      const s = before.plan.steps.find((x) => x.slotId === a.slot);
      if (!s || s.done) { why.push(s ? `${name(a.slot)} : ce repas est déjà noté.` : 'Je ne trouve pas ce repas dans ta journée.'); continue; }
      const later = before.plan.steps.some((x) => x.kind === 'meal' && x.goal && x.slotId !== a.slot);
      patch({ out: a.slot });
      why.push(later ? 'Au restaurant, les protéines sont difficiles à prévoir : j\'en avance une partie sur tes autres repas et je te garde de la marge.' : 'C\'est ton dernier repas du jour : prends un plat avec une vraie portion de viande, de poisson ou d\'œufs.');
    } else if (a.type === 'copy') {
      const src = o.meals.filter((m) => m.date === a.from && m.meal === (a.fromSlot ?? a.slot));
      if (!src.length) { why.push('Je ne trouve rien de noté pour ce repas ce jour-là.'); continue; }
      const t = sum(src);
      add.push(...src.map(({ id, ...m }) => ({ ...m, date: d, meal: a.slot })));
      why.push(`${list(src.map((m) => m.name).slice(0, 4))}${src.length > 4 ? '…' : ''} : ${int(t.kcal)} kcal et ${Math.round(t.protein)} g de protéines, comme ${a.from === dayShift(d, -1) ? 'hier' : 'la dernière fois'}.`);
    } else if (a.type === 'add') {
      if (a.entries.length) { const t = sum(a.entries); add.push(...a.entries); why.push(`${list(a.entries.map((m) => `${m.name} (${Math.round(m.grams)} g)`))} : ${int(t.kcal)} kcal et ${Math.round(t.protein)} g de protéines.`); }
      if (a.missing?.length) why.push(`Je n'ai pas trouvé ${list(a.missing)} : ajoute-le depuis le Journal.`);
    } else if (a.type === 'water') { water += Math.max(0, Math.min(3000, Math.round(a.ml))); }
    else if (a.type === 'weight') { if (a.kg >= 30 && a.kg <= 300) kg = Math.round(a.kg * 10) / 10; else why.push('Ce poids ne me paraît pas possible.'); }
  }
  if (water) extras.push({ label: 'Eau', old: `${fnum(o.waterMl / 1000, 2)} L`, val: `${fnum((o.waterMl + water) / 1000, 2)} L` });
  if (kg != null) extras.push({ label: 'Poids', old: o.lastKg != null ? `${fnum(o.lastKg, 1)} kg` : '', val: `${fnum(kg, 1)} kg` });
  if (!why.length && extras.length) why.push('Je le note pour aujourd\'hui.');

  const old = rowsOf(before), after = planFor(o, touched ? edits : o.settings.dayEdits, add), num = (v: string) => { const m = v.replace(/\s/g, '').match(/\d+/); return m ? +m[0] : 0; };
  const swapNote = swapped.length ? `Avec ${list(swapped)}` : '';
  const rows = rowsOf(after).map((r) => {
    const b = old.find((x) => x.key === r.key);
    // les autres repas bougent toujours un peu : seuls les vrais changements s'allument
    const changed = !b || b.title !== r.title || b.time !== r.time || b.done !== r.done || (r.key === 'session' && (b.sub !== r.sub || !!swapNote)) || Math.abs(num(b.val) - num(r.val)) >= 50 || Math.abs(num(b.sub) - num(r.sub)) >= 8;
    return { ...r, sub: r.key === 'session' && swapNote ? swapNote : r.sub, changed, old: changed && b && b.val && b.val !== r.val ? b.val : changed && b && b.time !== r.time ? b.time : undefined };
  });
  const gone = old.find((x) => x.key === 'session' && !rows.some((r) => r.key === 'session'));
  if (gone) { const at = before.plan.steps.find((s) => s.key === 'session')!.at, i = after.plan.steps.findIndex((s) => s.at > at); rows.splice(i < 0 ? rows.length : i, 0, { ...gone, sub: 'Retirée de ta journée', old: undefined, val: '', changed: true, off: true }); }
  return { edits: touched ? edits : undefined, add, water, kg, rows, extras, why, ok: touched || !!add.length || !!water || kg != null };
}

/** Demandes prêtes à toucher, selon ta journée. Elles n'utilisent pas l'IA. */
export function quickAsks(o: DayInput): { label: string; acts: Act[] }[] {
  const { plan, todays } = planFor(o), d = today(), yd = dayShift(d, -1), out: { label: string; acts: Act[] }[] = [];
  const meals = plan.steps.filter((s) => s.kind === 'meal' && !s.done), ses = plan.steps.find((s) => s.kind === 'session' && !s.done);
  const hour = o.now.getHours() + o.now.getMinutes() / 60, edits = o.settings.dayEdits?.date === d ? o.settings.dayEdits : undefined;
  if (ses && plan.program) {
    const est = estMinutes(plan.program.exercises), want = Math.floor((est * 0.75) / 5) * 5;
    if (want >= 20) out.push({ label: `Séance en ${want} min`, acts: [{ type: 'shorten', minutes: want }] });
  }
  const eve = meals.filter((s) => !s.late && s.at >= 11 && s.slotId !== 'snack' && s.slotId !== edits?.out).pop();
  if (eve?.slotId) out.push({ label: `${eve.title} au resto`, acts: [{ type: 'out', slot: eve.slotId }] });
  const near = meals.filter((s) => o.meals.some((m) => m.date === yd && m.meal === s.slotId)).sort((a, b) => Math.abs(a.at - hour) - Math.abs(b.at - hour))[0];
  if (near?.slotId && !todays.some((m) => m.meal === near.slotId)) out.push({ label: `${o.slots.find((s) => s.id === near.slotId)?.name} d'hier`, acts: [{ type: 'copy', slot: near.slotId, from: yd }] });
  if (ses) {
    const later = Math.max(ses.at, Math.ceil(hour * 2) / 2) + 1;
    if (later <= 22) out.push({ label: `Séance à ${hourText(later)}`, acts: [{ type: 'hour', hour: later }] });
    out.push({ label: 'Pas de séance', acts: [{ type: 'skip' }] });
  }
  return out;
}
