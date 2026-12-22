import { WaterLog } from '../types';
import { expectedShare } from './pace';

/** Heure d'un ajout d'eau : l'identifiant se termine par Date.now() en base 36 (voir uid()). */
export function waterHour(w: WaterLog): number | null {
  const t = parseInt(w.id.slice(-8), 36);
  if (!(t > 1.6e12 && t < 2.6e12)) return null;
  const d = new Date(t);
  return d.getHours() + d.getMinutes() / 60;
}

export const SLOTS: { label: string; from: number; to: number }[] = [
  { label: '7-9', from: 0, to: 9 }, { label: '9-12', from: 9, to: 12 }, { label: '12-14', from: 12, to: 14 }, { label: '14-18', from: 14, to: 18 }, { label: '18-22', from: 18, to: 24 },
];

/** Eau bue par tranche de la journée ; `unknown` = ajouts sans heure connue. */
export function waterByPeriod(logs: WaterLog[]) {
  const out = SLOTS.map(() => 0);
  let unknown = 0;
  for (const w of logs) {
    const h = waterHour(w);
    if (h == null) { unknown += w.ml; continue; }
    const i = SLOTS.findIndex((x) => h >= x.from && h < x.to);
    out[i < 0 ? 0 : i] += w.ml;
  }
  return { out, unknown };
}

/** Rythme conseillé à cette heure : l'objectif réparti de 7 h à 22 h. */
export const paceMl = (goalMl: number, hour: number) => Math.round(goalMl * expectedShare(hour));

/** Avant l'effort : 5 à 7 mL/kg, au moins 4 h avant (ACSM, 2007). */
export const preSessionMl = (kg: number): [number, number] => [Math.round((kg * 5) / 5) * 5, Math.round((kg * 7) / 5) * 5];
