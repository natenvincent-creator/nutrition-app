import { Profile } from '../types';
import { tdee } from './nutrition';
import { bmi } from './suivi';

/**
 * Simulateur de poids : tu manges chaque jour `delta` kcal de plus (ou de moins) que ta dépense d'aujourd'hui.
 * Plus lourd, le corps dépense plus : environ 24 kcal par jour et par kilo (Hall et al., Lancet 2011 : 100 kJ par jour pour 1 kg).
 * La prise ralentit donc peu à peu, au lieu de monter tout droit.
 */
const KCAL_PER_KG = 7700, PER_KG_DAY = 24, TAU = KCAL_PER_KG / PER_KG_DAY, DAY = 864e5;
export const MONTH = 30.44;
export const SIM_MAX = 1000;

/** Poids gagné ou perdu après `days` jours. */
export const gainAfter = (delta: number, days: number) => (delta / PER_KG_DAY) * (1 - Math.exp(-days / TAU));
/** Rythme des premières semaines (kg par semaine). */
export const firstRate = (delta: number) => (delta * 7) / KCAL_PER_KG;
/** Dépense de base estimée, corrigée par les ajustements validés (séances non comprises). */
export const expenditure = (p: Profile) => Math.round(tdee(p) + (p.kcalAdjust ?? 0));

export type Arrival = { kind: 'here' } | { kind: 'away' } | { kind: 'never'; plateau: number } | { kind: 'date'; date: Date; days: number };
/** Quand arrive-t-on au poids visé ? */
export function arrival(nowKg: number, targetKg: number, delta: number, now = new Date()): Arrival {
  const left = targetKg - nowKg;
  if (Math.abs(left) < 0.1) return { kind: 'here' };
  if (left * delta <= 0) return { kind: 'away' };
  const q = (left * PER_KG_DAY) / delta;
  if (q >= 0.97) return { kind: 'never', plateau: nowKg + delta / PER_KG_DAY };
  const days = Math.ceil(-TAU * Math.log(1 - q));
  return { kind: 'date', days, date: new Date(+now + days * DAY) };
}

export type Tone = 'flat' | 'slow' | 'good' | 'push' | 'fast' | 'low';
/** Avis selon le rythme rapporté au poids. En prise : 0,25 à 0,5 % du poids par semaine conseillés (Iraki et al., 2019). */
export function advice(nowKg: number, heightCm: number, delta: number, kgAt: number): { tone: Tone; text: string } {
  const r = (firstRate(delta) / nowKg) * 100;
  if (!delta) return { tone: 'flat', text: 'Tu manges ce que tu dépenses : ton poids ne bouge pas. Pour prendre du muscle plus vite, il faut un peu plus.' };
  if (delta < 0) {
    if (bmi(kgAt, heightCm) < 18.5) return { tone: 'low', text: 'Ce poids serait trop bas pour ta taille. Je te déconseille ce réglage.' };
    if (r < -1) return { tone: 'fast', text: 'Trop rapide : tu perdrais aussi du muscle et de l\'énergie à l\'entraînement.' };
    return { tone: 'good', text: 'Un rythme raisonnable pour perdre du gras. Garde tes protéines et tes séances pour protéger tes muscles.' };
  }
  if (r < 0.22) return { tone: 'slow', text: 'Prise lente et propre. Il faudra de la patience.' };
  if (r <= 0.52) return { tone: 'good', text: 'Un bon rythme pour prendre surtout du muscle, si tu t\'entraînes dur.' };
  if (r <= 0.78) return { tone: 'push', text: 'Rythme soutenu : ça marche bien quand on débute, avec un peu plus de gras.' };
  return { tone: 'fast', text: 'Trop rapide : une plus grande part de ce que tu prends sera du gras.' };
}

/** Ce réglage peut devenir l'objectif : il va vers le poids visé, à un rythme raisonnable. */
export const canApply = (nowKg: number, targetKg: number, delta: number, tone: Tone) => delta !== 0 && (targetKg - nowKg) * delta > 0 && tone !== 'fast' && tone !== 'low';
