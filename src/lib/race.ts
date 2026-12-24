import { monday } from './cycle';
import { dayShift } from './progress';

/** Course entre amis : chacun est comparé à son propre objectif de séances, jamais à ses charges. */
export type Days = Record<string, number>;
export interface Runner { id: string; name: string; goal: number; days: Days; me?: boolean; cheered?: boolean }
export interface Lane extends Runner { done: number; target: number; pct: number; rank: number }
export type Span = 'week' | 'month';

const daysIn = (d: string) => new Date(+d.slice(0, 4), +d.slice(5, 7), 0).getDate();
export function spanOf(span: Span, d: string): { from: string; to: string } {
  if (span === 'week') { const from = monday(d); return { from, to: dayShift(from, 6) }; }
  return { from: `${d.slice(0, 7)}-01`, to: `${d.slice(0, 7)}-${String(daysIn(d)).padStart(2, '0')}` };
}
/** Objectif du mois : celui de la semaine, ramené au nombre de jours du mois. */
export const targetOf = (goal: number, span: Span, d: string) => (span === 'week' ? goal : Math.max(1, Math.round((goal * daysIn(d)) / 7)));
export const doneIn = (days: Days, from: string, to: string) => Object.entries(days).reduce((a, [d, n]) => a + (d >= from && d <= to ? n : 0), 0);

/** Couloirs du premier au dernier. À égalité, même rang. */
export function race(runners: Runner[], span: Span, d: string): Lane[] {
  const { from, to } = spanOf(span, d);
  const l = runners.map((r) => { const done = doneIn(r.days, from, to), target = targetOf(r.goal, span, d); return { ...r, done, target, pct: Math.min(1, done / target), rank: 0 }; });
  l.forEach((x) => { x.rank = 1 + l.filter((y) => y.pct > x.pct).length; });
  return l.sort((a, b) => b.pct - a.pct || Number(!!b.me) - Number(!!a.me) || a.name.localeCompare(b.name, 'fr') || a.id.localeCompare(b.id));
}
const RANKS = ['', 'en tête', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième'];
const plural = (n: number) => `${n} séance${n > 1 ? 's' : ''}`;
/** Où tu en es, et ce qu'il te manque pour passer devant. */
export function standing(lanes: Lane[], span: Span): { title: string; sub: string } {
  const me = lanes.find((x) => x.me)!, others = lanes.filter((x) => !x.me), when = span === 'week' ? 'cette semaine' : 'ce mois-ci';
  if (!others.length) return { title: 'Ta course est prête', sub: 'Il ne manque que tes amis. Chacun court après son propre objectif : trois séances sur trois valent autant que cinq sur cinq.' };
  if (lanes.every((x) => !x.done)) return { title: 'Tout le monde est au départ', sub: `Personne n'a encore de séance ${when}.` };
  const tied = others.filter((x) => x.rank === me.rank);
  if (me.rank === 1) {
    const title = tied.length ? 'Vous êtes à égalité en tête' : 'Tu es en tête';
    if (me.pct >= 1) return { title, sub: `Ton objectif est tenu ${when} : ${plural(me.done)} sur ${me.target}.` };
    return { title, sub: `Encore ${plural(me.target - me.done)} pour tenir ton objectif ${when}.` };
  }
  const ahead = others.filter((x) => x.pct > me.pct).sort((a, b) => a.pct - b.pct)[0];
  let n = 1; while (me.done + n < me.target && (me.done + n) / me.target <= ahead.pct) n++;
  const level = (me.done + n) / me.target <= ahead.pct;
  return { title: `Tu es ${RANKS[me.rank] ?? `${me.rank}e`}`, sub: `Encore ${plural(n)} pour ${level ? 'rejoindre' : 'passer devant'} ${ahead.name}.` };
}
/** Résultat de la semaine passée, ou rien si personne n'a bougé. */
export function lastWeek(runners: Runner[], d: string): string | null {
  const l = race(runners, 'week', dayShift(monday(d), -1));
  if (l.length < 2 || !l[0].done) return null;
  const top = l.filter((x) => x.rank === 1).map((x) => (x.me ? 'toi' : x.name));
  const who = top.length > 1 ? `${top.slice(0, -1).join(', ')} et ${top[top.length - 1]}` : top[0];
  return `La semaine dernière, ${who} en tête avec ${Math.round(l[0].pct * 100)} % de l'objectif.`;
}
/** Jours de séance envoyés : une date et un nombre, rien d'autre. */
export function sharedDays(sessions: { date: string }[], d: string): Days {
  const from = dayShift(d, -45), o: Days = {};
  sessions.forEach((s) => { if (s.date >= from && s.date <= d) o[s.date] = Math.min(5, (o[s.date] ?? 0) + 1); });
  return o;
}
export const cleanName = (t: string) => t.replace(/[0-9@:/\\<>_.#*]/g, '').replace(/\s+/g, ' ').slice(0, 20);
export const showCode = (c: string) => `${c.slice(0, 3)} ${c.slice(3)}`;
export const readCode = (t: string) => t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
