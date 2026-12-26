import { targetAvg } from './targets';
import { MealEntry, Macros, Profile, Session, Settings, WeighIn, WorkoutEntry, CheckIn } from '../types';
import { dailyTargets, kcalFloor, today } from './nutrition';
import { kindOf, signedRate } from './goal';
import { dayShift, lastDays, macroAvg, weightTrend } from './progress';
import { goalInfo, GoalInfo, weekScore, weekStats, WeekStats } from './suivi';

export const REVIEW_DEFAULT = { day: 0, hour: 19 };
export const DAYS_FR = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const KCAL_PER_KG = 7700;

export const reviewSchedule = (s: Pick<Settings, 'reviewDay' | 'reviewHour'>) => ({ day: s.reviewDay ?? REVIEW_DEFAULT.day, hour: s.reviewHour ?? REVIEW_DEFAULT.hour });

/** Date (fin de semaine) du dernier rendez-vous de bilan déjà passé. */
export function lastReviewDate(s: Pick<Settings, 'reviewDay' | 'reviewHour'>, now = new Date()): string {
  const { day, hour } = reviewSchedule(s);
  const d = new Date(now); d.setHours(12, 0, 0, 0);
  let back = (d.getDay() - day + 7) % 7;
  if (back === 0 && now.getHours() < hour) back = 7;
  d.setDate(d.getDate() - back);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Le bilan est à faire s'il n'a pas été traité et qu'il y a au moins quelques données sur la semaine. */
export function reviewDue(s: Settings, meals: MealEntry[], now = new Date()): string | null {
  const end = lastReviewDate(s, now);
  if (s.reviewDone && s.reviewDone >= end) return null;
  const days = lastDays(7, end);
  return meals.some((m) => days.includes(m.date)) ? end : null;
}

export type ProposalState = 'change' | 'keep' | 'insufficient';
export interface Proposal {
  state: ProposalState; reason: string;
  current: Macros; next: Macros; deltaKcal: number;
  maintenance: number | null;   // dépense estimée (hors séances) d'après les données réelles
}
export interface Review {
  weekEnd: string; days: string[]; loggedDays: number;
  score: number; parts: { label: string; got: number; max: number }[];
  week: WeekStats; prev: WeekStats; goal: GoalInfo;
  weight: { startKg: number | null; endKg: number | null; trendDelta: number | null; ratePerWeek: number | null; weighIns: number };
  avg: { kcal: number; protein: number; carbs: number; fat: number };
  target: Macros; workoutKcalPerDay: number;
  proposal: Proposal;
}

/** Bilan d'une semaine : calcul local (gratuit). L'IA ne sert qu'à rédiger le commentaire d'Olos. */
export function buildReview(weekEnd: string, d: { profile: Profile; meals: MealEntry[]; sessions: Session[]; workouts: WorkoutEntry[]; weighIns: WeighIn[]; checkins: CheckIn[] }): Review {
  const { profile, meals, sessions, workouts, weighIns, checkins } = d;
  const days = lastDays(7, weekEnd), a = macroAvg(meals, days);
  const upto = weighIns.filter((w) => w.date <= weekEnd);
  const goal = goalInfo(profile, upto);
  const week = weekStats(weekEnd, meals, sessions, checkins), prev = weekStats(dayShift(weekEnd, -7), meals, sessions, checkins);
  const sc = weekScore(week, profile, goal, targetAvg(profile, days, sessions, workouts));
  const tr = weightTrend(upto);
  const inWeek = tr.series.filter((p) => days.includes(p.date));
  const before = tr.series.filter((p) => p.date < days[0]).pop();
  const endPt = tr.series[tr.series.length - 1];
  const startPt = before ?? inWeek[0];
  const trendDelta = startPt && endPt && endPt.date > startPt.date ? endPt.t - startPt.t : null;
  const weight = { startKg: startPt?.w ?? null, endKg: inWeek.length ? inWeek[inWeek.length - 1].w : endPt?.w ?? null, trendDelta, ratePerWeek: tr.ratePerWeek, weighIns: inWeek.length };

  const burned = sessions.filter((x) => days.includes(x.date)).reduce((t, x) => t + x.kcal, 0) + workouts.filter((x) => days.includes(x.date)).reduce((t, x) => t + x.kcal, 0);
  const workoutKcalPerDay = Math.round(burned / 7);
  const current = dailyTargets(profile), next0 = current;
  const none = (state: ProposalState, reason: string): Proposal => ({ state, reason, current, next: next0, deltaKcal: 0, maintenance: null });

  let proposal: Proposal;
  if (a.days < 4) proposal = none('insufficient', `${a.days ? `Seulement ${a.days} jour${a.days > 1 ? 's' : ''} de repas noté${a.days > 1 ? 's' : ''}` : 'Aucun repas noté cette semaine'} : il en faut au moins 4 pour ajuster ton objectif sans se tromper.`);
  else if (weight.ratePerWeek == null || !endPt || endPt.date < dayShift(weekEnd, -9)) proposal = none('insufficient', 'Il me faut une pesée récente et une plus ancienne (au moins 6 jours d\'écart) pour calculer ta tendance.');
  else {
    // Dépense réelle estimée = apports moyens - ce que le poids a réellement pris (7700 kcal/kg), sans les séances (ajoutées à part chaque jour).
    const maintenance = a.kcal - (weight.ratePerWeek * KCAL_PER_KG) / 7 - workoutKcalPerDay;
    const wanted = maintenance + (profile.gainKgPerWeek * KCAL_PER_KG) / 7;
    let delta = Math.round(wanted / 10) * 10 - current.kcal;
    delta = Math.max(-300, Math.min(300, delta));                       // jamais plus de 300 kcal de changement par semaine
    // La cible ne bouge que dans le sens du poids : on ne baisse pas quelqu'un qui prend trop lentement, ni l'inverse.
    const slow = weight.ratePerWeek < profile.gainKgPerWeek, under = a.kcal < current.kcal * 0.9;
    const kind = kindOf(profile), loss = kind === 'loss', over = a.kcal > current.kcal + workoutKcalPerDay + current.kcal * 0.08;
    const against = delta !== 0 && slow !== delta > 0;
    const low = loss ? kcalFloor(profile) : 1500, blocked = current.kcal + delta < low || current.kcal + delta > 5500;
    if (blocked) delta = 0;
    if (loss && blocked && !slow) proposal = { ...none('keep', 'Ta cible est déjà au plus bas conseillé pour ton corps. Pour perdre plus vite, bouge un peu plus au lieu de manger moins.'), maintenance: Math.round(maintenance) };
    else if (loss && !slow && over && weight.ratePerWeek - profile.gainKgPerWeek > 0.1) proposal = { ...none('keep', `Tu as mangé ${a.kcal} kcal par jour, au-dessus de ta cible, et ton poids baisse moins vite que prévu. Tiens d'abord ton objectif actuel : on l'ajustera ensuite si besoin.`), maintenance: Math.round(maintenance) };
    else if (against || (slow && under)) proposal = { ...none('keep', slow && under
      ? `Tu as mangé ${a.kcal} kcal par jour pour ${current.kcal} visées, et ton poids ${kind === 'gain' ? 'monte moins vite' : loss ? 'baisse plus vite' : 'baisse plus'} que prévu. Atteins d'abord ton objectif actuel : on l'ajustera ensuite si besoin.`
      : 'Tes chiffres ne vont pas tous dans le même sens cette semaine : on garde ton objectif et on regarde la suivante.'), maintenance: Math.round(maintenance) };
    else if (Math.abs(delta) < 80) proposal = { ...none('keep', 'Ton rythme réel est dans la cible : on ne touche à rien.'), maintenance: Math.round(maintenance) };
    else {
      const next = dailyTargets({ ...profile, kcalAdjust: (profile.kcalAdjust ?? 0) + delta });
      proposal = { state: 'change', current, next, deltaKcal: delta, maintenance: Math.round(maintenance),
        reason: kind !== 'gain' ? changeReason(kind, weight.ratePerWeek, profile.gainKgPerWeek, delta) : delta > 0 ? `Tu prends ${weight.ratePerWeek >= 0 ? '' : '-'}${Math.abs(weight.ratePerWeek).toFixed(2).replace('.', ',')} kg/sem. pour +${String(profile.gainKgPerWeek).replace('.', ',')} visés : j'ajoute ${delta} kcal/j.` : `Tu prends plus vite que prévu (${weight.ratePerWeek.toFixed(2).replace('.', ',')} kg/sem.) : je retire ${-delta} kcal/j pour limiter le gras.` };
    }
  }
  return { weekEnd, days, loggedDays: a.days, score: sc.total, parts: sc.parts, week, prev, goal, weight, avg: { kcal: a.kcal, protein: a.protein, carbs: a.carbs, fat: a.fat }, target: current, workoutKcalPerDay, proposal };
}

/** Pourquoi la cible change, en perte ou en maintien. */
function changeReason(kind: 'keep' | 'loss', rate: number, want: number, delta: number): string {
  const r = `${signedRate(rate)} kg/sem.`, act = delta > 0 ? `j'ajoute ${delta} kcal/j` : `je retire ${-delta} kcal/j`;
  if (kind === 'keep') return `Ton poids ${rate > 0 ? 'monte' : 'baisse'} (${r}) alors que tu veux le garder : ${act}.`;
  return delta > 0 ? `Tu perds plus vite que prévu (${r}) : ${act} pour protéger ton muscle.` : `Ton poids évolue de ${r} pour ${signedRate(want)} visés : ${act}.`;
}

/** Commentaire d'Olos repli (sans IA). */
export function localComment(r: Review): string {
  const bits: string[] = [];
  bits.push(r.score >= 80 ? 'Belle semaine, vraiment solide.' : r.score >= 60 ? 'Bonne semaine, on peut encore resserrer.' : r.score >= 40 ? 'Semaine moyenne : rien de grave, on repart propre.' : 'Semaine difficile, ça arrive : on repart sur une base simple.');
  if (r.loggedDays < 5) bits.push(r.loggedDays ? `Je n'ai que ${r.loggedDays} jour${r.loggedDays > 1 ? 's' : ''} de repas : plus tu notes, plus mes ajustements sont justes.` : 'Commence par noter tes repas : sans eux, je ne peux rien ajuster.');
  if (r.week.sessions < 3) bits.push('Vise 3 séances la semaine prochaine.');
  return bits.join(' ');
}
export const todayStr = today;
