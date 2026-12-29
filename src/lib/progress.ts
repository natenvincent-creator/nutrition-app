import { Badge, MealEntry, Profile, Session, WaterLog, WeighIn } from '../types';
import { signedRate } from './goal';
import { dailyTargets, today, trend } from './nutrition';

export const dayShift = (d: string, n: number) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
export const lastDays = (n: number, end = today()) => Array.from({ length: n }, (_, i) => dayShift(end, i - n + 1));

/** Les jours de la semaine en cours (du lundi à `end`). Définition UNIQUE de « cette semaine » pour les séances, les pesées et les anneaux. */
export const weekToDate = (end = today()) => lastDays(((new Date(end + 'T12:00:00').getDay() + 6) % 7) + 1, end);

export const kcalByDay = (meals: MealEntry[], days: string[]) => days.map((d) => meals.filter((m) => m.date === d).reduce((a, m) => a + m.kcal, 0));
/** Jours comptés dans une moyenne : la journée en cours n'est pas finie, elle fausserait le chiffre. SOURCE UNIQUE de toutes les moyennes (Progrès, Nutrition, conseils, bilan, Olos). */
export const avgDays = (days: string[]) => days.filter((d) => d < today());
export const macroAvg = (meals: MealEntry[], days: string[]) => {
  const counted = avgDays(days), logged = counted.filter((d) => meals.some((m) => m.date === d));
  const sum = (k: 'kcal' | 'protein' | 'carbs' | 'fat') => meals.filter((m) => counted.includes(m.date)).reduce((a, m) => a + m[k], 0);
  const n = Math.max(1, logged.length);
  return { days: logged.length, span: counted.length, kcal: Math.round(sum('kcal') / n), protein: Math.round(sum('protein') / n), carbs: Math.round(sum('carbs') / n), fat: Math.round(sum('fat') / n) };
};
/** Série de jours consécutifs avec au moins 80 % de l'objectif calorique saisi. */
export function streak(meals: MealEntry[], profile: Profile): number {
  const t = dailyTargets(profile).kcal;
  const ok = (d: string) => meals.filter((m) => m.date === d).reduce((a, m) => a + m.kcal, 0) >= t * 0.8;
  let d = today(), n = 0;
  if (!ok(d)) d = dayShift(d, -1);
  while (ok(d)) { n++; d = dayShift(d, -1); }
  return n;
}
/** Eau contenue dans les aliments mangés (ml). Estimation : poids de la portion moins ses protéines, glucides, lipides, fibres et ~1 % de minéraux. */
export const foodWaterOn = (meals: MealEntry[], d = today()) => Math.round(meals.filter((m) => m.date === d).reduce((a, m) => a + Math.max(0, m.grams - m.protein - m.carbs - m.fat - (m.micros?.fiber ?? 0) - m.grams * 0.01), 0));
export const waterOn = (water: WaterLog[], d = today()) => water.filter((w) => w.date === d).reduce((a, w) => a + w.ml, 0);

export interface TrendInfo { series: { date: string; w: number; t: number }[]; ratePerWeek: number | null; latest: number | null }
/** Pesées triées + courbe de tendance (EMA) + rythme hebdo réel (kg/semaine). */
export function weightTrend(all: WeighIn[]): TrendInfo {
  // avec un rendez-vous de pesée : les pesées prises à côté (std === false) sortent de la tendance, dès qu'il en reste au moins deux
  const kept = all.filter((w) => w.std !== false), ws = kept.length >= 2 ? kept : all;
  const sorted = ws.slice().sort((a, b) => a.date.localeCompare(b.date));
  const t = trend(sorted.map((x) => x.weightKg));
  const series = sorted.map((x, i) => ({ date: x.date, w: x.weightKg, t: t[i] }));
  let rate: number | null = null;
  if (series.length >= 2) {
    const last = series[series.length - 1], first = series.find((p) => (+new Date(last.date) - +new Date(p.date)) / 864e5 <= 28) ?? series[0];
    const days = (+new Date(last.date) - +new Date(first.date)) / 864e5;
    // pente de toutes les pesées des 28 derniers jours : la courbe lissée suit avec retard et sous-estimait le rythme
    if (days >= 6) {
      const pts = series.filter((p) => p.date >= first.date).map((p) => ({ x: (+new Date(p.date) - +new Date(first.date)) / 864e5, y: p.w }));
      const mx = pts.reduce((a, p) => a + p.x, 0) / pts.length, my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
      rate = (pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / pts.reduce((a, p) => a + (p.x - mx) ** 2, 0)) * 7;
    }
  }
  return { series, ratePerWeek: rate, latest: series.length ? series[series.length - 1].w : null };
}

const B = (id: string, label: string) => ({ id, label });
/** Badges motivants (jamais culpabilisants). Retourne ceux à décerner maintenant. */
export function newBadges(have: Badge[], meals: MealEntry[], sessions: Session[], weighIns: WeighIn[], water: WaterLog[], waterGoal: number, st: number, foodWaterMl = 0) {
  const ids = new Set(have.map((b) => b.id));
  const cand = [
    meals.length >= 1 && B('first-meal', 'Premier repas noté'), st >= 3 && B('streak-3', '3 jours d\'affilée'), st >= 7 && B('streak-7', 'Une semaine parfaite'), st >= 30 && B('streak-30', '30 jours de régularité'),
    sessions.length >= 1 && B('first-session', 'Première séance'), sessions.length >= 10 && B('sessions-10', '10 séances'), weighIns.length >= 4 && B('weigh-4', '4 pesées suivies'),
    waterOn(water) + foodWaterMl >= waterGoal && B('water', 'Hydratation atteinte'),
  ].filter(Boolean) as { id: string; label: string }[];
  return cand.filter((b) => !ids.has(b.id));
}

export interface WeeklyReport { lines: string[]; kcalAvg: number; target: number; days: number }
export function weeklyReport(meals: MealEntry[], sessions: Session[], weighIns: WeighIn[], profile: Profile): WeeklyReport {
  const days = lastDays(7), a = macroAvg(meals, days), tg = dailyTargets(profile);
  const sess = sessions.filter((x) => weekToDate().includes(x.date)).length;
  const tr = weightTrend(weighIns);
  const lines = [
    `${a.days} jour(s) saisi(s) sur ${a.span} (aujourd'hui exclu). Moyenne ${a.kcal} kcal/j pour un objectif de ${tg.kcal}.`,
    `Macros moyennes : P${a.protein} g (objectif ${tg.protein}), G${a.carbs} g, L${a.fat} g.`,
    `${sess} séance(s) cette semaine.`,
    tr.ratePerWeek != null ? `Tendance de poids : ${tr.ratePerWeek >= 0 ? '+' : ''}${tr.ratePerWeek.toFixed(2)} kg/semaine (visé ${signedRate(profile.gainKgPerWeek)}).` : 'Ajoute au moins deux pesées espacées d\'une semaine pour voir ta tendance.',
  ];
  return { lines, kcalAvg: a.kcal, target: tg.kcal, days: a.days };
}
