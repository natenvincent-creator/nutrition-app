import { Profile, WeighIn } from '../types';
import { weightTrend } from './progress';

/** « Machine à voyager » : poids estimé dans 1, 3 et 6 mois si tu gardes le rythme des 4 dernières semaines (tendance lissée). */
export interface ForecastCard { months: number; kg: number; delta: number; text: string; tone: 'ok' | 'warn' }
export interface Forecast { now: number; rate: number; want: number; cards: ForecastCard[]; eta: Date | null }
const WK = 4.345;

export function forecast(profile: Profile, weighIns: WeighIn[], now = new Date()): Forecast | null {
  if (weighIns.length < 3) return null;
  const tr = weightTrend(weighIns), s = tr.series;
  if (tr.ratePerWeek == null || (+new Date(s[s.length - 1].date) - +new Date(s[0].date)) / 864e5 < 10) return null;
  const rate = tr.ratePerWeek, nowKg = s[s.length - 1].t, want = profile.gainKgPerWeek || 0.5, target = profile.targetKg;
  const toward = Math.sign(target - nowKg) || 1;
  const stable = Math.abs(rate) < 0.05;
  let eta: Date | null = null;
  if (!stable && rate * toward > 0 && Math.abs(target - nowKg) > 0.1) { eta = new Date(now); eta.setDate(eta.getDate() + Math.ceil((Math.abs(target - nowKg) / Math.abs(rate)) * 7)); }
  const f1 = (v: number) => v.toFixed(1).replace('.', ',');
  const day = (d: Date) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  const ratio = rate * toward / want;
  const cards = [1, 3, 6].map((m) => {
    const kg = nowKg + rate * WK * m, delta = kg - nowKg;
    const beyond = (kg - target) * toward > 0.2;
    let text: string, tone: 'ok' | 'warn' = 'ok';
    if (stable) { text = 'Ton poids est stable à ce rythme. Ajuste tes calories si tu veux avancer.'; tone = 'warn'; }
    else if (rate * toward < 0) { text = 'Tu t\'éloignes de ton objectif à ce rythme. Vérifie tes calories moyennes.'; tone = 'warn'; }
    else if (beyond && eta) { text = `Tu atteins ${f1(target)} kg vers le ${day(eta)} : tu pourras ralentir ou viser plus haut.`; }
    else if (ratio < 0.6) { text = `C'est plus lent que ton plan (+${f1(want)} kg par semaine). Ajoute un peu de calories.`; tone = 'warn'; }
    else if (ratio > 1.5) { text = `C'est plus rapide que ton plan (+${f1(want)} kg par semaine) : surveille la part de gras.`; tone = 'warn'; }
    else text = m === 1 ? 'Tu es dans les clous de ton plan.' : eta ? `Objectif de ${f1(target)} kg vers le ${day(eta)} à ce rythme.` : 'Tu es dans les clous de ton plan.';
    return { months: m, kg, delta, text, tone };
  });
  return { now: nowKg, rate, want, cards, eta };
}
