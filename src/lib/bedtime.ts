import { CheckIn } from '../types';
import { sleepHours } from './suivi';

/** Heure de coucher idéale pour ce soir : réveil habituel, besoin de sommeil (8 h + une partie de la dette récente), cycles de 90 min, 15 min pour s'endormir. */
export interface Ideal { bed: number; wake: number; cycles: number; needMin: number; debtMin: number; /** vrai quand le réveil habituel aurait donné un coucher trop tardif : on conseille minuit, et le réveil suit */ capped?: boolean }
/** Aucun conseil de coucher après minuit et demi. */
const LATEST_BED = 30;
const DAY = 1440, CYCLE = 90, FALL = 15;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const circMedian = (mins: number[]) => { // médiane sur un cercle de 24 h : on décale autour de 12 h pour éviter la coupure de minuit
  const sh = mins.map((m) => (m + 720) % DAY); return (median(sh) + 720) % DAY; };

export function idealBedtime(checkins: CheckIn[], end: string, fallbackWake = 420): Ideal | null {
  const recent = checkins.filter((x) => x.date <= end && x.bed != null && x.wake != null).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  if (recent.length < 3) return null;
  const wake = Math.round(circMedian(recent.map((x) => x.wake!)) / 5) * 5 % DAY || fallbackWake;
  const hrs = recent.slice(0, 5).map((x) => sleepHours(x)!);
  const avg = hrs.reduce((a, b) => a + b, 0) / hrs.length;
  const debtMin = Math.max(0, Math.round((8 - avg) * 60));
  const needMin = 480 + Math.min(45, Math.round(debtMin / 2));
  // En cas d'égalité on garde le cycle en moins : 5 cycles + 15 min d'endormissement valent mieux que 9 h au lit pour 30 min de dette.
  const cycles = Math.min(6, Math.max(4, Math.round(needMin / CYCLE - 0.1)));
  const bed = (((wake - cycles * CYCLE - FALL) % DAY) + DAY) % DAY;
  if (bed > LATEST_BED && bed < 720) return { bed: 0, wake: (cycles * CYCLE + FALL) % DAY, cycles, needMin, debtMin, capped: true };
  return { bed, wake, cycles, needMin, debtMin };
}
/** Nombre de cycles complets entre deux heures. */
export const cyclesBetween = (bed: number, wake: number) => Math.floor(((((wake - bed) % DAY) + DAY) % DAY - FALL) / CYCLE);
