import { CheckIn, MealEntry, Profile, Session, WeighIn } from '../types';
import { dailyTargets, e1rm } from './nutrition';
import { dayShift, weightTrend } from './progress';

/** « Rétro du mois » : 5 écrans calculés sur le téléphone. Un écran sans assez de données n'est pas fabriqué. */
export interface Retro {
  month: string; label: string;
  kcal: { avg: number; logged: number; days: number; perDay: number[] } | null;
  sessions: { count: number; minutes: number; prevMinutes: number; prevLabel: string; days: boolean[] } | null;
  records: { count: number; best: string; list: string[] } | null;
  weight: { delta: number; perWeek: number } | null;
  regular: { ok: number; days: number; bestStreak: number } | null;
}
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const monthLabel = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1];
export const prevMonth = (ym: string) => { const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
export const daysIn = (ym: string) => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
const kg1 = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');

export function retro(ym: string, d: { meals: MealEntry[]; sessions: Session[]; weighIns: WeighIn[]; checkins?: CheckIn[]; profile: Profile }): Retro {
  const n = daysIn(ym), first = `${ym}-01`, last = `${ym}-${String(n).padStart(2, '0')}`;
  const days = Array.from({ length: n }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`);
  const inM = (s: string) => s >= first && s <= last;
  const per = days.map((x) => d.meals.filter((m) => m.date === x).reduce((a, m) => a + m.kcal, 0));
  const logged = per.filter((v) => v >= 500);
  const out: Retro = { month: ym, label: monthLabel(ym), kcal: null, sessions: null, records: null, weight: null, regular: null };
  if (logged.length >= 7) out.kcal = { avg: Math.round(logged.reduce((a, v) => a + v, 0) / logged.length / 10) * 10, logged: logged.length, days: n, perDay: per };

  const ss = d.sessions.filter((s) => inM(s.date));
  if (ss.length) {
    const pm = prevMonth(ym);
    out.sessions = { count: ss.length, minutes: ss.reduce((a, s) => a + s.minutes, 0), prevMinutes: d.sessions.filter((s) => s.date.startsWith(pm)).reduce((a, s) => a + s.minutes, 0), prevLabel: monthLabel(pm), days: days.map((x) => ss.some((s) => s.date === x)) };
  }
  // records : meilleure force estimée du mois supérieure à tout ce qui précède
  const recs: { name: string; gain: number; kg: number; d: number }[] = [];
  const ids = new Set(ss.flatMap((s) => s.exercises.map((e) => e.exerciseId)));
  ids.forEach((id) => {
    const top = (list: Session[]) => { let b = 0, kg = 0, name = ''; list.forEach((s) => s.exercises.filter((e) => e.exerciseId === id).forEach((e) => e.sets.filter((x) => x.weightKg > 0).forEach((x) => { const v = e1rm(x.weightKg, x.reps); if (v > b) { b = v; kg = x.weightKg; name = e.name; } }))); return { b, kg, name }; };
    const now = top(ss), before = top(d.sessions.filter((s) => s.date < first));
    if (before.b > 0 && now.b > before.b) recs.push({ name: now.name, gain: now.b - before.b, kg: now.kg, d: now.kg - before.kg });
  });
  if (recs.length) { recs.sort((a, b) => b.gain - a.gain); out.records = { count: recs.length, best: `${recs[0].name} ${kg1(recs[0].kg)} kg`, list: recs.slice(0, 3).map((r) => `${r.name} · ${kg1(r.kg)} kg${r.d > 0 ? ` (+${kg1(r.d)})` : ''}`) }; }

  const tr = weightTrend(d.weighIns).series, mp = tr.filter((p) => inM(p.date));
  if (mp.length >= 2) {
    const before = tr.filter((p) => p.date < first).pop(), a = before ?? mp[0], b = mp[mp.length - 1];
    const span = (+new Date(b.date) - +new Date(a.date)) / 864e5;
    if (span >= 6) out.weight = { delta: Math.round((b.t - a.t) * 10) / 10, perWeek: Math.round(((b.t - a.t) / span) * 70) / 10 };
  }
  if (logged.length >= 7) {
    const t = dailyTargets(d.profile).kcal, ok = per.map((v) => v > 0 && Math.abs(v / t - 1) <= 0.1);
    let best = 0, run = 0; ok.forEach((v) => { run = v ? run + 1 : 0; best = Math.max(best, run); });
    out.regular = { ok: ok.filter(Boolean).length, days: n, bestStreak: best };
  }
  return out;
}
export const lastFullMonth = (today: string) => prevMonth(today.slice(0, 7));
export { dayShift };

/** Mois à raconter : le dernier mois complet s'il a assez de données, sinon le mois en cours à partir du 10. */
export function retroMonth(today: string, d: { meals: MealEntry[]; sessions: Session[]; weighIns: WeighIn[]; profile: Profile }): string | null {
  const ok = (ym: string) => { const r = retro(ym, d); return !!(r.kcal || r.sessions); };
  const prev = lastFullMonth(today);
  if (ok(prev)) return prev;
  return Number(today.slice(8, 10)) >= 10 && ok(today.slice(0, 7)) ? today.slice(0, 7) : null;
}
