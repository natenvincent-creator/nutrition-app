import { Settings, WeighIn } from '../types';
import { DAYS_FR } from './weeklyReview';

/** Condition de la pesée choisie (rappelée à l'écran, elle ne se mesure pas). */
export type WeighCond = 'jeun' | 'avantRepas' | 'coucher';
export const WEIGH_CONDS: { id: WeighCond; label: string; hint: string }[] = [
  { id: 'jeun', label: 'Matin à jeun', hint: 'Au lever, après les toilettes, avant de boire et de manger. La référence : le corps a fini de digérer.' },
  { id: 'avantRepas', label: 'Avant un repas', hint: 'Juste avant un repas, toujours le même (par exemple le dîner du vendredi), sans avoir mangé depuis plusieurs heures.' },
  { id: 'coucher', label: 'Au coucher', hint: 'Le soir avant de dormir, à la même heure : plus lourd que le matin, mais tout aussi comparable d\'une semaine à l\'autre.' },
];
/** Pourquoi, en une phrase, affichée à côté du rendez-vous (source : Cleveland Clinic). */
export const WEIGH_WHY = "Ton poids varie d'un à deux kilos dans la journée (repas, eau, sel) : un moment fixe, idéalement le matin à jeun, rend les pesées comparables entre elles.";
/** Tolérance autour de l'heure choisie : au-delà, la pesée est notée « hors rendez-vous ». */
export const WEIGH_TOLERANCE_H = 2;

export const routineOn = (s: Pick<Settings, 'weighDay'>) => s.weighDay != null;
export const routineHour = (s: Pick<Settings, 'weighHour'>) => s.weighHour ?? 8;
export const condOf = (s: Pick<Settings, 'weighCond'>) => WEIGH_CONDS.find((x) => x.id === s.weighCond) ?? WEIGH_CONDS[0];

export const hLabel = (h: number) => `${h} h`;
export const routineText = (s: Pick<Settings, 'weighDay' | 'weighHour' | 'weighCond'>) =>
  s.weighDay == null ? null : `${DAYS_FR[s.weighDay].toLowerCase()} à ${hLabel(routineHour(s))}, ${condOf(s).label.toLowerCase()}`;

/** Vrai si la pesée tombe sur le rendez-vous (bon jour, heure à ±2 h) ; undefined si aucun rendez-vous n'est réglé. */
export function isStandard(s: Pick<Settings, 'weighDay' | 'weighHour'>, now = new Date()): boolean | undefined {
  if (s.weighDay == null) return undefined;
  const h = now.getHours() + now.getMinutes() / 60;
  return now.getDay() === s.weighDay && Math.abs(h - routineHour(s)) <= WEIGH_TOLERANCE_H;
}

const p2 = (n: number) => String(n).padStart(2, '0');
/** Une pesée prête à être enregistrée, avec l'heure et son statut vis-à-vis du rendez-vous. */
export function makeWeighIn(id: string, date: string, weightKg: number, s: Pick<Settings, 'weighDay' | 'weighHour'>, now = new Date()): WeighIn {
  const w: WeighIn = { id, date, weightKg, at: `${p2(now.getHours())}:${p2(now.getMinutes())}` };
  const std = isStandard(s, now);
  if (std !== undefined) w.std = std;
  return w;
}

/** Prochain rendez-vous de pesée. */
export function nextWeigh(s: Pick<Settings, 'weighDay' | 'weighHour'>, now = new Date()): Date | null {
  if (s.weighDay == null) return null;
  const d = new Date(now); d.setHours(routineHour(s), 0, 0, 0);
  let add = (s.weighDay - d.getDay() + 7) % 7;
  if (add === 0 && d <= now) add = 7;
  d.setDate(d.getDate() + add);
  return d;
}

/** Ce que l'app dit au moment de peser : sur le rendez-vous, ou à côté. */
export function weighHint(s: Pick<Settings, 'weighDay' | 'weighHour' | 'weighCond'>, now = new Date()): { ok: boolean; text: string } | null {
  const t = routineText(s); if (!t) return null;
  if (isStandard(s, now)) return { ok: true, text: `C'est ton rendez-vous (${t}) : cette pesée compte pour ta tendance.` };
  return { ok: false, text: `Ton rendez-vous est le ${t}. Tu peux te peser maintenant, mais la pesée sera notée à part et ne comptera pas dans ta tendance.` };
}

/** Les 4 dernières semaines (de la plus ancienne à la plus récente) : vrai si une pesée a été prise sur le rendez-vous. */
export function weighWeeks(ws: WeighIn[], today: string): boolean[] {
  const end = new Date(today + 'T12:00:00').getTime();
  return [3, 2, 1, 0].map((i) => ws.some((w) => { const d = (end - new Date(w.date + 'T12:00:00').getTime()) / 864e5; return w.std === true && d >= i * 7 && d < i * 7 + 7; }));
}
