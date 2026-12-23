import { BodyMeasure, Profile } from '../types';

/** Masse grasse estimée (%) par la formule de la Marine américaine, à partir de tour de taille, cou (et hanches pour une femme). */
export function bodyFatPct(p: Pick<Profile, 'sex' | 'heightCm'>, m: Pick<BodyMeasure, 'waistCm' | 'neckCm' | 'hipCm'>): number | null {
  const { waistCm: w, neckCm: n, hipCm: h } = m;
  if (!w || !n || p.heightCm <= 0) return null;
  let v: number;
  if (p.sex === 'male') { if (w <= n) return null; v = 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(p.heightCm)) - 450; }
  else { if (!h || w + h <= n) return null; v = 495 / (1.29579 - 0.35004 * Math.log10(w + h - n) + 0.221 * Math.log10(p.heightCm)) - 450; }
  return Number.isFinite(v) ? Math.max(3, Math.min(60, Math.round(v * 10) / 10)) : null;
}
export interface Composition { date: string; weightKg: number; fatPct: number; fatKg: number; leanKg: number }
/** Série de compositions : chaque mesure complète est associée au poids le plus proche. */
export function compositions(p: Profile, measures: BodyMeasure[], weightAt: (date: string) => number): Composition[] {
  return measures.flatMap((m) => {
    const f = bodyFatPct(p, m); if (f == null) return [];
    const w = weightAt(m.date); const fatKg = Math.round(w * f) / 100;
    return [{ date: m.date, weightKg: w, fatPct: f, fatKg, leanKg: Math.round((w - fatKg) * 10) / 10 }];
  }).sort((a, b) => a.date.localeCompare(b.date));
}
/** Phrase de verdict : le gain est-il surtout du muscle ou du gras ? */
export function compositionVerdict(first: Composition, last: Composition): string {
  const dl = Math.round((last.leanKg - first.leanKg) * 10) / 10, df = Math.round((last.fatKg - first.fatKg) * 10) / 10;
  if (first.date === last.date) return 'Première mesure enregistrée. Refais-la dans 2 à 4 semaines pour voir l\'évolution.';
  const f = (x: number) => `${x > 0 ? '+' : ''}${String(x).replace('.', ',')} kg`;
  if (dl > 0 && df <= dl) return `Bon signe : ${f(dl)} de masse maigre pour ${f(df)} de masse grasse.`;
  if (dl > 0) return `Tu prends ${f(dl)} de masse maigre mais ${f(df)} de gras : le surplus est peut-être un peu large.`;
  if (df < 0 && Math.abs(dl) <= Math.abs(df) * 0.3) return `Bon signe : ${f(df)} de masse grasse, et ta masse maigre tient (${f(dl)}).`;
  return `Masse maigre ${f(dl)}, masse grasse ${f(df)} : vérifie tes protéines et ton entraînement.`;
}
