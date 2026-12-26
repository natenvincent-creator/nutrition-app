import { CheckIn, DayEdits, ProgramExercise } from '../types';
import { idealBedtime } from './bedtime';
import { DayInput, planFor } from './dayEdits';
import { dailyTargets, sum, today } from './nutrition';
import { dayShift } from './progress';
import { etaText, pctText } from './recovery';
import { hhmm, sleepHours } from './suivi';
import { clockText } from './moment';
import { MUSCLE_SHORT } from '../sport/muscles';
import { programMuscles } from './plan';

/**
 * Le point du matin : la nuit, la séance, l'assiette et le coucher, reliés. Chaque étape dit ce qu'elle change et pourquoi.
 * Tout est calculé sur le téléphone à partir de données notées : une donnée absente est dite absente, jamais supposée.
 */
export type NodeKey = 'night' | 'session' | 'food' | 'bed';
export interface BriefNode { key: NodeKey; label: string; value: string; unit?: string; head: string; text?: string; why?: string; /** ce qu'Olos propose de changer aujourd'hui */ change?: string; /** page où compléter ce qui manque */ go?: { title: string; page: string; params?: object } }
export interface Brief { line: string; nodes: BriefNode[]; trim?: DayEdits; boost?: NonNullable<DayEdits['boost']>; bed?: { bed: number; wake: number } }

/** Seuil des études sur le manque de sommeil (Craven 2022) : 6 h ou moins sur 24 h. */
export const SHORT_NIGHT = 6;
export const SLEEP_GOAL = 8;
/** Au-delà, un repas devient difficile à composer : le point du matin n'y pousse pas plus de protéines. */
const MEAL_MAX = 45;
const int = (v: number) => Math.round(v).toLocaleString('fr-FR');
const sets = (ex: ProgramExercise[]) => ex.reduce((a, e) => a + e.sets, 0);
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} et ${xs[xs.length - 1]}`);

/**
 * Une série en moins sur les derniers exercices (trois au plus) : la fatigue d'une nuit courte pèse sur le volume, peu sur la charge.
 * Jamais sous deux séries, jamais sur un superset (les deux côtés doivent rester égaux) ni pendant une semaine déjà allégée.
 */
export function trimSets(ex: ProgramExercise[], max = 3): { exercises: ProgramExercise[]; names: string[] } {
  if (ex.some((e) => e.deload)) return { exercises: ex, names: [] };
  const names: string[] = [], out = ex.map((e) => ({ ...e }));
  for (let i = out.length - 1; i >= 0 && names.length < max; i--) if (out[i].sets >= 3 && !out[i].superset) { out[i].sets--; names.unshift(out[i].name); }
  return { exercises: out, names };
}

/** Protéines à avancer sur le premier repas, si la veille a vraiment été notée et qu'il en a manqué. Jamais plus de 15 g : on ne rattrape pas tout. */
export function proteinCatchUp(o: { eaten: { kcal: number; protein: number }; meals: number; target: { kcal: number; protein: number } }): { full: boolean; missing: number; extra: number } {
  const full = o.meals >= 2 && o.eaten.kcal >= o.target.kcal * 0.6, missing = Math.max(0, Math.round(o.target.protein - o.eaten.protein));
  return { full, missing, extra: full && missing >= 15 ? Math.min(15, Math.round(missing / 2 / 5) * 5) : 0 };
}

const usualBed = (checkins: CheckIn[], d: string) => {
  const x = checkins.filter((c) => c.date <= d && c.bed != null).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7).map((c) => (c.bed! + 720) % 1440).sort((a, b) => a - b);
  return x.length < 3 ? null : (x[x.length >> 1] + 720) % 1440;
};
const circ = (a: number, b: number) => { const d = Math.abs(a - b) % 1440; return Math.min(d, 1440 - d); };

export function morningBrief(o: DayInput, checkins: CheckIn[]): Brief {
  const d = today(), y = dayShift(d, -1), edits = o.settings.dayEdits?.date === d ? o.settings.dayEdits : undefined;
  const { plan } = planFor(o), out: Brief = { line: '', nodes: [] };
  const night = checkins.find((c) => c.date === d), h = night ? sleepHours(night) : null, short = h != null && h <= SHORT_NIGHT;
  const prog = plan.trainingDay ? plan.program : undefined, ses = plan.steps.find((s) => s.kind === 'session' && !s.done);
  const tired = !!prog && plan.restPct < 0.6;

  // ── La séance d'abord : la nuit annonce ce qu'elle y change
  const cut = prog && (short || tired) && !edits?.exercises ? trimSets(prog.exercises) : undefined, trimmed = !!cut?.names.length;
  if (prog && trimmed) out.trim = { ...(edits ?? { date: d }), programId: prog.id, exercises: cut!.exercises, train: true, skip: false };

  // ── La nuit
  if (h == null) out.nodes.push({ key: 'night', label: 'Ta nuit', value: 'À noter', head: 'Je ne connais pas encore ta nuit.', text: 'Note-la et j\'en tiens compte pour ta séance.', go: { title: 'Noter ma nuit', page: 'ProgSommeil' } });
  else out.nodes.push({
    key: 'night', label: 'Ta nuit', value: clockText(h), unit: `sur ${SLEEP_GOAL} h`,
    head: short ? (trimmed ? 'Donc un peu moins de séries aujourd\'hui.' : prog ? 'Donc reste loin de l\'échec aujourd\'hui.' : 'Donc une journée tranquille.') : h < SLEEP_GOAL - 0.75 ? 'Un peu court, sans conséquence sur ta séance.' : 'Donc rien à alléger aujourd\'hui.',
    text: short ? 'Une nuit courte se sent surtout sur les séries longues.' : h < SLEEP_GOAL - 0.75 && prog ? 'Prends simplement plus de repos sur les gros exercices.' : undefined,
    why: short ? 'Dans les études, une nuit de 6 h ou moins fait perdre en moyenne 3 % de force, et environ 10 % sur les séries longues (ce second chiffre est moins sûr). C\'est pour ça qu\'on touche aux séries, pas aux charges.'
      : `Couché à ${hhmm(night!.bed!)}, levé à ${hhmm(night!.wake!)}. Les études ne voient une vraie baisse qu'à partir de 6 h de sommeil ou moins.`,
  });

  // ── La séance
  const muscles = prog ? programMuscles(prog) : [], slow = o.rec.muscles.filter((m) => (muscles as string[]).includes(m.m) && m.pct < 0.9).sort((a, b) => a.pct - b.pct).slice(0, 2);
  const ready = prog ? `Ses muscles sont reposés à ${pctText(plan.restPct)}.${slow.length ? ` Encore en récupération : ${slow.map((m) => `${MUSCLE_SHORT[m.m].toLowerCase()} (${etaText(m.hoursLeft, o.now.getTime()).toLowerCase()})`).join(', ')}.` : ''}` : '';
  const around = 'Des glucides avant, des protéines après : c\'est prévu dans ton plan du jour.';
  if (prog && ses) {
    const was = sets(prog.exercises), now = trimmed ? sets(cut!.exercises) : was;
    out.nodes.push({
      key: 'session', label: `Ta séance ${prog.name}, ${ses.time}`, value: `${now} séries`, unit: trimmed ? `au lieu de ${was}` : `${prog.exercises.length} exercice${prog.exercises.length > 1 ? 's' : ''}`,
      head: trimmed ? 'Mêmes charges, moins de volume.' : edits?.exercises ? 'Ta séance est déjà adaptée.' : 'Ta séance reste comme prévu.', text: around,
      why: `${trimmed ? `Une série en moins sur ${list(cut!.names)}${tired && !short ? ', parce que ces muscles sont encore fatigués' : ''}. ` : ''}${ready}`, change: trimmed ? 'trim' : undefined,
    });
  } else out.nodes.push(plan.sessionDone
    ? { key: 'session', label: 'Ta séance', value: 'Faite', head: 'Place à la récupération.', text: 'Assez de protéines et une bonne nuit font le reste.' }
    : o.programs.length ? { key: 'session', label: 'Ta séance', value: 'Repos', head: 'Pas de séance prévue aujourd\'hui.', why: plan.why }
      : o.sessions.length ? { key: 'session', label: 'Ta séance', value: 'À choisir', head: 'Aucune séance type n\'est enregistrée.', text: 'Refais une de tes séances depuis l\'historique, ou prends un programme pour la semaine.', go: { title: 'Choisir un programme', page: 'SportComplet' } }
      : { key: 'session', label: 'Ta séance', value: 'À créer', head: 'Je ne connais pas encore tes séances.', text: 'Enregistre une séance type, ou prends un programme pour la semaine.', go: { title: 'Choisir un programme', page: 'SportComplet' } });

  // ── L'assiette : le prochain repas, avec ce qui a manqué hier
  const next = plan.steps.find((s) => s.kind === 'meal' && !s.done && !s.late && s.goal), yMeals = o.meals.filter((m) => m.date === y);
  const yGoal = dailyTargets(o.profile, [...o.workouts, ...o.sessions].filter((s) => s.date === y).reduce((a, s) => a + (s.kcal || 0), 0)), eaten = sum(yMeals), c = proteinCatchUp({ eaten, meals: new Set(yMeals.map((m) => m.meal)).size, target: yGoal });
  if (next?.goal) {
    const boosted = edits?.boost?.slot === next.slotId, room = Math.floor((MEAL_MAX - next.goal.protein) / 5) * 5, extra = boosted ? 0 : Math.max(0, Math.min(c.extra, room)), g = next.goal.protein + extra;
    if (extra) out.boost = { slot: next.slotId!, protein: g };
    out.nodes.push({
      key: 'food', label: 'Ton assiette', value: `${g} g`, unit: `de protéines, ${next.title.toLowerCase()}`,
      head: extra ? `${extra} g de plus que prévu.` : boosted ? 'Ton repas est déjà renforcé.' : c.full && c.missing < 15 ? 'Hier, tes protéines y étaient.' : 'Un premier repas complet.',
      text: `Vise ${int(next.goal.kcal)} kcal. Le reste est réparti sur la journée.`,
      why: c.full ? (c.missing >= 15 ? `Hier : ${int(eaten.protein)} g de protéines sur ${int(yGoal.protein)} g. En avancer une petite partie maintenant est plus facile que tout garder pour ce soir.` : `Hier : ${int(eaten.protein)} g de protéines sur ${int(yGoal.protein)} g, et ${int(eaten.kcal)} kcal.`)
        : 'Ta journée d\'hier n\'est pas assez notée pour en tirer un conseil : je garde ton objectif habituel.', change: extra ? 'boost' : undefined,
    });
  } else out.nodes.push({ key: 'food', label: 'Ton assiette', value: 'Notée', head: 'Tes repas du jour sont déjà notés.' });

  // ── Le coucher
  const b = idealBedtime(checkins, d), usual = usualBed(checkins, d);
  if (b) {
    const moved = usual != null && circ(usual, b.bed) >= 10;
    out.bed = { bed: b.bed, wake: b.wake };
    out.nodes.push({ key: 'bed', label: 'Ton coucher ce soir', value: hhmm(b.bed), unit: moved ? `d'habitude ${hhmm(usual!)}` : undefined, head: `Donc ${clockText(b.cycles * 1.5)} de sommeil devant toi.`, text: b.capped ? `Pour te lever vers ${hhmm(b.wake)}. Plus tôt que d'habitude, mais c'est ce qui protège ton sommeil.` : `Avant ton réveil habituel de ${hhmm(b.wake)}.`,
      why: `15 minutes pour t'endormir, puis ${b.cycles} cycles d'environ 1 h 30.${b.debtMin >= 30 && b.cycles >= 6 ? ' Tes dernières nuits étaient sous 8 h : tu en rattrapes une partie.' : ''}`, change: 'bed' });
  } else out.nodes.push({ key: 'bed', label: 'Ton coucher ce soir', value: 'Bientôt', head: 'Il me faut trois nuits notées.', text: 'Je pourrai alors calculer ton heure de coucher.' });

  const n = (out.trim ? 1 : 0) + (out.boost ? 1 : 0);
  out.line = h == null ? 'Dis-moi comment tu as dormi, et je règle ta journée.' : short ? (n ? 'Nuit courte. J\'ai réglé ta journée autour.' : 'Nuit courte. Vas-y doucement aujourd\'hui.') : n ? 'J\'ai un réglage pour ta journée.' : prog ? 'Tout est prêt pour ta séance.' : 'Rien à changer, profite de ta journée.';
  return out;
}

/** Changements gardés -> état de la journée. */
export function applyBrief(b: Brief, off: string[], was?: DayEdits): DayEdits | undefined {
  const d = today(), base = was?.date === d ? was : undefined;
  let e = base;
  if (b.trim && !off.includes('trim')) e = { ...b.trim };
  if (b.boost && !off.includes('boost')) e = { ...(e ?? { date: d }), boost: b.boost };
  return e;
}
/** Vrai s'il y a de quoi faire un point utile (sinon l'accueil ne le propose pas). */
export const briefReady = (o: { meals: unknown[]; checkins: unknown[]; sessions: unknown[] }) => o.meals.length > 0 && (o.checkins.length > 0 || o.sessions.length > 0);

/** Point du matin appliqué : ce qu'il montrait, ce qui a été gardé, la journée d'avant et le rappel de coucher à annuler. */
export interface MorningDone { date: string; brief: Brief; off: string[]; was?: DayEdits; bedId?: string }
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** Retire seulement ce que le point du matin a changé : ce qu'on a modifié depuis (avec Olos, par exemple) est gardé. */
export function undoBrief(m: MorningDone, now?: DayEdits): DayEdits | undefined {
  if (now?.date !== m.date) return now;
  const e: DayEdits = { ...now }, was = m.was?.date === m.date ? m.was : undefined, on = (k: string) => !m.off.includes(k);
  if (m.brief.boost && on('boost') && same(e.boost, m.brief.boost)) delete e.boost;
  if (m.brief.trim && on('trim') && e.programId === m.brief.trim.programId && same(e.exercises, m.brief.trim.exercises)) {
    delete e.exercises;
    (['programId', 'train', 'skip'] as const).forEach((k) => { if (same(e[k], m.brief.trim![k])) { delete e[k]; if (was?.[k] !== undefined) (e as any)[k] = was[k]; } });
  }
  return Object.keys(e).length > 1 ? e : undefined;
}
