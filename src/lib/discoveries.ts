import { CheckIn, MealEntry, Session } from '../types';
import { sleepHours } from './suivi';
import { dayShift } from './progress';
import { today, volume } from './nutrition';

/** « Le savais-tu ? » : une différence nette dans TES données, jamais une fausse découverte (6 jours minimum par groupe, 10 % d'écart minimum). */
export interface Discovery { id: string; text: string; a: { label: string; v: number }; b: { label: string; v: number }; unit: string; detail: string; gap: number }

const avg = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
const round = (v: number, s = 1) => Math.round(v / s) * s;
const MIN_DAYS = 6, MIN_GAP = 0.1;

export function discoveries(meals: MealEntry[], sessions: Session[], checkins: CheckIn[], end = today(), span = 42): Discovery[] {
  const days = Array.from({ length: span }, (_, i) => dayShift(end, -i));
  const byDay = new Map<string, { kcal: number; protein: number }>();
  meals.forEach((m) => { if (m.date > end || m.date < days[days.length - 1]) return; const x = byDay.get(m.date) ?? { kcal: 0, protein: 0 }; x.kcal += m.kcal; x.protein += m.protein; byDay.set(m.date, x); });
  // une journée comptée = au moins 1 000 kcal notées (on ignore les journées à moitié saisies)
  const full = days.filter((d) => (byDay.get(d)?.kcal ?? 0) >= 1000);
  const trained = new Set(sessions.map((s) => s.date));
  const out: Discovery[] = [];

  const tr = full.filter((d) => trained.has(d)), rest = full.filter((d) => !trained.has(d));
  if (tr.length >= MIN_DAYS && rest.length >= MIN_DAYS) {
    const a = avg(rest.map((d) => byDay.get(d)!.protein)), b = avg(tr.map((d) => byDay.get(d)!.protein)), gap = b / a - 1;
    if (Math.abs(gap) >= MIN_GAP) out.push({ id: 'prot-seance', gap: Math.abs(gap), a: { label: 'Repos', v: round(a) }, b: { label: 'Séance', v: round(b) }, unit: 'g', text: `Tu manges ${Math.round(Math.abs(gap) * 100)} % de protéines ${gap > 0 ? 'en plus' : 'en moins'} les jours de séance.`, detail: `Sur ${rest.length} jours de repos et ${tr.length} jours de séance : ${round(a)} g contre ${round(b)} g.` });
  }
  const isWe = (d: string) => { const w = new Date(d + 'T12:00:00').getDay(); return w === 0 || w === 6; };
  const we = full.filter(isWe), wk = full.filter((d) => !isWe(d));
  if (we.length >= MIN_DAYS && wk.length >= MIN_DAYS) {
    const a = avg(wk.map((d) => byDay.get(d)!.kcal)), b = avg(we.map((d) => byDay.get(d)!.kcal)), gap = b / a - 1;
    if (Math.abs(gap) >= MIN_GAP) out.push({ id: 'kcal-we', gap: Math.abs(gap), a: { label: 'Semaine', v: round(a, 10) }, b: { label: 'Week-end', v: round(b, 10) }, unit: 'kcal', text: `Le week-end, tu manges ${round(Math.abs(b - a), 10).toLocaleString('fr-FR')} kcal de ${gap > 0 ? 'plus' : 'moins'} que la semaine.`, detail: `Sur ${wk.length} jours de semaine et ${we.length} jours de week-end : ${round(a, 10).toLocaleString('fr-FR')} kcal contre ${round(b, 10).toLocaleString('fr-FR')} kcal.` });
  }
  // sommeil de la nuit avant la séance : volume de la séance par rapport à la moyenne de la même séance type
  const prog = new Map<string, number[]>();
  sessions.forEach((s) => { const v = volume(s); if (v > 0) prog.set(s.title, [...(prog.get(s.title) ?? []), v]); });
  const short: number[] = [], good: number[] = [];
  sessions.filter((s) => s.date <= end && s.date >= days[days.length - 1]).forEach((s) => {
    const ci = checkins.find((x) => x.date === s.date), h = ci ? sleepHours(ci) : null, all = prog.get(s.title);
    if (h == null || !all || all.length < 3) return;
    const r = volume(s) / avg(all);
    (h < 6.5 ? short : h >= 7.5 ? good : []).push(r);
  });
  if (short.length >= 3 && good.length >= 3) {
    const a = avg(good), b = avg(short), gap = b / a - 1;
    if (gap <= -0.05) out.push({ id: 'nuit-courte', gap: Math.abs(gap) * 2, a: { label: 'Nuit 7 h 30+', v: Math.round(a * 100) }, b: { label: 'Nuit courte', v: Math.round(b * 100) }, unit: '%', text: `Après une nuit courte, ta charge totale baisse de ${Math.round(Math.abs(gap) * 100)} %.`, detail: `Sur ${short.length} séances après une nuit sous 6 h 30 et ${good.length} après 7 h 30 ou plus (100 % = ta moyenne sur cette séance).` });
  }
  return out.sort((x, y) => y.gap - x.gap).slice(0, 3);
}
