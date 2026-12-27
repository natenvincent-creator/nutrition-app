import { planTargets } from './targets';
import { kindOf } from './goal';
import { CheckIn, MealEntry, Profile, Session, WeighIn, WorkoutEntry } from '../types';
import { goalInfo, GoalInfo, fnum } from './suivi';
import { buildReview } from './weeklyReview';

/** « Voyage dans le temps » et conseil de la semaine : calculs purs (testés dans tests/voyage.test.ts). */
const MONTH_WEEKS = 4.345, KCAL_PER_KG = 7700, DAY = 864e5;
const n0 = (v: number) => Math.round(v).toLocaleString('fr-FR');
const dayText = (d: Date) => `${d.getDate() === 1 ? '1er' : d.getDate()} ${d.toLocaleDateString('fr-FR', { month: 'long' })}`;
const far = (d: Date, now: Date) => +d - +now > 330 * DAY;
/** « 9 août », ou « août 2028 » quand c'est loin (le jour exact n'aurait pas de sens). */
export const etaDay = (d: Date, now: Date) => (far(d, now) ? d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : `le ${dayText(d)}`);
const etaMonth = (d: Date, now: Date) => d.toLocaleDateString('fr-FR', far(d, now) ? { month: 'long', year: 'numeric' } : { month: 'long' });

/** Date d'arrivée à ce rythme (kg par semaine, signé), null si on n'avance pas vers l'objectif ou s'il faut plus de 3 ans. */
export function etaAt(nowKg: number, targetKg: number, rate: number, now = new Date()): Date | null {
  const left = targetKg - nowKg;
  if (Math.abs(rate) < 0.05 || left * rate <= 0) return null;
  const days = Math.ceil((left / rate) * 7);
  return days > 1100 ? null : new Date(+now + days * DAY);
}

/** L'objectif est atteint, ou dépassé dans le sens voulu au départ. */
export const reached = (g: Pick<GoalInfo, 'startKg' | 'nowKg' | 'targetKg'>) =>
  Math.abs(g.targetKg - g.nowKg) < 0.1 || (Math.abs(g.targetKg - g.startKg) >= 0.1 && (g.nowKg - g.targetKg) * (g.targetKg - g.startKg) > 0);
/** Fêter l'objectif : seulement si le poids a bougé vers lui (hausse ou baisse), et pas s'il reste du chemin dans le sens du rythme choisi. */
export const celebrates = (g: Pick<GoalInfo, 'startKg' | 'nowKg' | 'targetKg'>, gainKgPerWeek: number) => {
  const left = g.targetKg - g.nowKg;
  return Math.abs(gainKgPerWeek) > 0.01 && Math.abs(g.targetKg - g.startKg) >= 0.1 && reached(g) && (Math.abs(left) < 0.1 || left * gainKgPerWeek <= 0);
};

export interface Stop { key: string; label: string; when: string; kg: number; sub: string }
export interface Voyage { stops: Stop[]; caption: string; live: boolean }

/** Cinq étapes : aujourd'hui, 1, 3 et 6 mois, l'objectif. Sans assez de pesées, on projette le rythme visé et on le dit. */
export function voyage(profile: Profile, g: GoalInfo, now = new Date()): Voyage {
  const keep = kindOf(profile) === 'keep', done = keep || reached(g), dir = Math.sign(g.targetKg - g.nowKg) || 1;
  const live = g.rate != null, rate = done ? 0 : g.rate ?? (Math.abs(profile.gainKgPerWeek) || 0.5) * dir;
  const eta = done ? null : etaAt(g.nowKg, g.targetKg, rate, now);
  const at = (m: number): Stop => {
    const d = new Date(now); d.setMonth(d.getMonth() + m);
    const raw = g.nowKg + rate * MONTH_WEEKS * m, past = !done && rate * dir > 0 && (raw - g.targetKg) * dir >= 0;
    const kg = past ? g.targetKg : raw, dk = Math.round((kg - g.nowKg) * 10) / 10;
    return { key: `m${m}`, label: `${m} mois`, when: `Le ${dayText(d)}`, kg, sub: past ? `Objectif atteint depuis ${etaDay(eta!, now)}` : !dk ? 'Pareil qu\'aujourd\'hui' : `${fnum(Math.abs(dk))} kg de ${dk > 0 ? 'plus' : 'moins'} qu'aujourd'hui` };
  };
  const r = Math.round(rate * 10) / 10;
  return {
    live,
    stops: [
      { key: 'now', label: 'Aujourd\'hui', when: 'Aujourd\'hui', kg: g.nowKg, sub: keep ? 'Le poids que tu gardes' : done ? 'Objectif atteint' : `Encore ${fnum(Math.abs(g.leftKg))} kg avant ton objectif` },
      at(1), at(3), at(6),
      { key: 'goal', label: 'Objectif', when: done ? 'Aujourd\'hui' : eta ? `Vers ${etaDay(eta, now)}` : 'Objectif', kg: g.targetKg, sub: keep ? 'Le poids que tu veux garder' : done || eta ? 'Objectif atteint' : 'Pas de date à ce rythme' },
    ],
    caption: keep ? 'Tu gardes ton poids : la courbe doit rester plate.' : done ? 'Tu es à ton objectif.' : live ? `Estimation à ton rythme actuel, ${r > 0 ? '+' : r < 0 ? '−' : ''}${fnum(Math.abs(r))} kg par semaine.` : `Estimation au rythme visé, ${rate > 0 ? '+' : '−'}${fnum(Math.abs(rate), 2)} kg par semaine.`,
  };
}

const pace = (rate: number, d: number) => `${fnum(Math.abs(rate), d)} kg par semaine`;
/** « Tu prends 0,3 kg par semaine au lieu de 0,5. » */
function paceText(rate: number, want: number): string {
  if (!want) return Math.abs(rate) <= 0.15 ? 'Ton poids est stable, comme prévu.' : `Tu ${rate > 0 ? 'prends' : 'perds'} ${pace(rate, 1)}, alors que tu veux garder ton poids.`;
  const d = fnum(rate) === fnum(want) ? 2 : 1;
  if (Math.abs(rate) < 0.05) return `Ton poids est stable, alors que tu vises ${want > 0 ? '+' : '−'}${pace(want, 2)}.`;
  const verb = rate > 0 ? 'prends' : 'perds';
  if (rate * want > 0 && Math.abs(rate - want) < 0.05) return `Tu ${verb} ${pace(rate, 1)}, comme prévu.`;
  return rate * want > 0 ? `Tu ${verb} ${pace(rate, d)} au lieu de ${fnum(Math.abs(want), 2)}.` : `Tu ${verb} ${pace(rate, d)}, alors que tu vises ${want > 0 ? '+' : '−'}${fnum(Math.abs(want), 2)}.`;
}

export interface Advice { kind: 'change' | 'eat' | 'ok' | 'weigh' | 'log' | 'reached'; title: string; text: string; delta?: number; from?: number; to?: number }

/**
 * Le conseil de la semaine : un seul, le même calcul que le bilan hebdo (apports réels, poids réel, 300 kcal de changement au plus).
 * `adjustedOn` : dernier changement d'objectif accepté ; on laisse une semaine avant d'en proposer un autre.
 */
export function weekAdvice(o: { profile: Profile; meals: MealEntry[]; sessions: Session[]; workouts: WorkoutEntry[]; weighIns: WeighIn[]; checkins: CheckIn[]; adjustedOn?: string }, day: string, now = new Date()): Advice {
  const g = goalInfo(o.profile, o.weighIns), kind = kindOf(o.profile), goal = `${fnum(g.targetKg)} kg`;
  if (kind !== 'keep' && reached(g)) return { kind: 'reached', title: `Tu es à ${goal}`, text: `Objectif atteint. Choisis le prochain : continuer à ${kind === 'loss' ? 'perdre' : 'prendre'}, ou garder ce poids.` };
  const last = o.weighIns.reduce((m, w) => (w.date > m ? w.date : m), '');
  if (g.rate == null || +new Date(day) - +new Date(last) > 9 * DAY) return { kind: 'weigh', title: 'Pèse-toi cette semaine', text: g.rate == null ? 'Deux pesées à une semaine d\'écart suffisent pour connaître ton vrai rythme et ajuster tes calories.' : 'Ta dernière pesée a plus de 9 jours : il m\'en faut une récente pour te conseiller juste.' };
  // la journée en cours n'est pas finie : elle ferait baisser ta moyenne
  const rv = buildReview(day, { ...o, meals: o.meals.filter((m) => m.date < day) }), p = rv.proposal, want = o.profile.gainKgPerWeek;
  if (p.state === 'insufficient') return { kind: 'log', title: 'Note tes repas 4 jours', text: `${paceText(g.rate, want)} Avec 4 journées notées, je saurai te dire quoi changer.` };
  const cur = p.current.kcal, need = cur + rv.workoutKcalPerDay, eta = kind === 'keep' ? null : etaAt(g.nowKg, g.targetKg, g.rate, now);
  const slow = g.onTrack === 'slow' || g.onTrack === 'wrong';
  const pt = planTargets(o.profile, o.sessions), dayLine = pt.training ? ` Ton objectif du jour : ${n0(pt.rest.kcal)} kcal au repos, ${n0(pt.training.kcal)} un jour de séance (${n0(need)} en moyenne sur la semaine).` : ` Ton objectif du jour : ${n0(pt.rest.kcal)} kcal.`;
  if (p.state === 'keep') {
    if (kind === 'loss') {
      if (slow && rv.avg.kcal - need > 80) return { kind: 'eat', title: `Reste à ${n0(need)} kcal`, text: `Tu es à ${n0(rv.avg.kcal)} kcal par jour en moyenne sur les 7 jours écoulés, soit ${n0(rv.avg.kcal - need)} de trop. Ton objectif est bon : tiens-le une semaine avant d'y toucher.${dayLine}` };
      if (g.onTrack === 'fast' && need - rv.avg.kcal > 80) return { kind: 'eat', title: `Vise ${n0(need)} kcal par jour`, text: `Tu es à ${n0(rv.avg.kcal)} kcal par jour en moyenne sur les 7 jours écoulés, c'est trop peu : tu risques de perdre du muscle. Remonte à ton objectif.${dayLine}` };
      if (g.onTrack !== 'ok') return { kind: 'ok', title: 'Garde ton objectif', text: p.reason };
    } else if (kind === 'keep') return { kind: 'ok', title: g.onTrack === 'ok' ? 'Continue comme ça' : 'Garde ton objectif', text: g.onTrack === 'ok' ? 'Ton poids est stable et tes calories le tiennent. Rien à changer.' : p.reason };
    if (slow && need - rv.avg.kcal > 80) return { kind: 'eat', title: `Vise ${n0(need)} kcal par jour`, text: `Tu es à ${n0(rv.avg.kcal)} kcal par jour en moyenne sur les 7 jours écoulés. Ton objectif est bon : il manque ${n0(need - rv.avg.kcal)} kcal par jour pour l'atteindre.${dayLine}` };
    return { kind: 'ok', title: 'Continue comme ça', text: eta ? `Ton rythme est bon. Tu arrives à ${goal} vers ${etaDay(eta, now)}.` : 'Tes calories correspondent à ton objectif. Garde le même cap cette semaine.' };
  }
  if (o.adjustedOn && +new Date(day) - +new Date(o.adjustedOn) < 7 * DAY) return { kind: 'ok', title: `Tiens ${n0(cur)} kcal par jour`, text: 'Ton objectif vient de changer. Garde-le une semaine, pèse-toi, puis on refait le point.' };
  const to = p.next.kcal, more = to + rv.workoutKcalPerDay - rv.avg.kcal;
  const after = kind === 'keep' ? null : etaAt(g.nowKg, g.targetKg, g.rate + (more * 7) / KCAL_PER_KG, now);
  const near = Math.abs(rv.avg.kcal - need) <= 150;
  const when = !after ? '' : !eta ? ` En mangeant ça, tu arrives à ${goal} en ${etaMonth(after, now)}.`
    : etaMonth(after, now) === etaMonth(eta, now) ? ` Tu arrives à ${goal} en ${etaMonth(after, now)}.`
      : ` Avec ce changement, tu arrives à ${goal} en ${etaMonth(after, now)} au lieu ${/^[aeiou]/.test(etaMonth(eta, now)) ? 'd\'' : 'de '}${etaMonth(eta, now)}.`;
  return { kind: 'change', delta: p.deltaKcal, from: cur, to, title: near ? `${n0(Math.abs(p.deltaKcal))} kcal de ${p.deltaKcal > 0 ? 'plus' : 'moins'} par jour` : `Vise ${n0(to)} kcal par jour`, text: `${paceText(g.rate, want)}${near ? '' : ` Tu manges ${n0(rv.avg.kcal)} kcal par jour en moyenne sur les 7 jours écoulés.`}${when}` };
}

export type Leaf = 'full' | 'near' | 'far' | 'none' | 'future';
/** Régularité : 5 semaines pleines (lundi à dimanche), la taille de la feuille dit à quel point le jour était proche de l'objectif. */
export function leaves(meals: Pick<MealEntry, 'date' | 'kcal'>[], targetKcal: number | ((d: string) => number), day: string): { days: { d: string; k: Leaf }[]; full: number; past: number } {
  const by = new Map<string, number>(); let first = day;
  meals.forEach((m) => { by.set(m.date, (by.get(m.date) ?? 0) + m.kcal); if (m.date < first) first = m.date; });
  const t = new Date(day + 'T12:00:00'), dow = (t.getDay() + 6) % 7;
  const days = Array.from({ length: 35 }, (_, i) => {
    const x = new Date(t); x.setDate(x.getDate() - dow - 28 + i);
    const d = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    if (d > day) return { d, k: 'future' as Leaf };
    const off = Math.abs(1 - (by.get(d) ?? 0) / (typeof targetKcal === 'function' ? targetKcal(d) : targetKcal));
    return { d, k: (!by.get(d) ? 'none' : off <= 0.1 ? 'full' : off <= 0.2 ? 'near' : 'far') as Leaf };
  });
  const past = days.filter((x) => x.k !== 'future' && x.d >= first && (x.d < day || x.k === 'full'));
  return { days, full: past.filter((x) => x.k === 'full').length, past: past.length };
}
