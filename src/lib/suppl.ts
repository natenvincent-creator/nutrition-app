import { Supplement, SupplementLog } from '../types';
import { SUPPL_CATALOG } from '../data/supplements';
import { today } from './nutrition';

export type FlaconKey = 'creatine' | 'whey' | 'vitd' | 'omega3' | 'magnesium' | 'casein' | 'autre';
const GUESS: [RegExp, FlaconKey][] = [[/cr[ée]at/i, 'creatine'], [/cas[ée]in/i, 'casein'], [/whey|prot[ée]in/i, 'whey'], [/vit\w*\s*d/i, 'vitd'], [/om[ée]ga/i, 'omega3'], [/magn[ée]/i, 'magnesium']];

/** Dessin du flacon : celui du catalogue, sinon deviné d'après le nom, sinon un flacon neutre. */
export const flaconOf = (name: string): FlaconKey => (SUPPL_CATALOG.find((k) => k.name === name)?.key as FlaconKey | undefined) ?? GUESS.find(([r]) => r.test(name))?.[1] ?? 'autre';
/** Nom court pour l'étiquette de la tablette. */
export const shortName = (name: string) => ({ creatine: 'Créatine', whey: 'Whey', vitd: 'Vit. D3', omega3: 'Oméga-3', magnesium: 'Magnésium', casein: 'Caséine', autre: name })[flaconOf(name)];

export const dosesOf = (x: Supplement) => Math.max(1, x.doses ?? 1);
export const takenToday = (x: Supplement, logs: SupplementLog[]) => logs.filter((l) => l.supplementId === x.id && l.date === today()).length;
export const minOf = (t?: string) => { const m = t && /^(\d{1,2}):(\d{2})$/.exec(t); return m ? +m[1] * 60 + +m[2] : null; };
export const byTime = (a: Supplement, b: Supplement) => (minOf(a.reminderTime) ?? 9999) - (minOf(b.reminderTime) ?? 9999);
/** « 09:00 » -> « 9 h », « 21:30 » -> « 21 h 30 ». */
export const hourText = (t: string) => { const m = minOf(t); return m == null ? t : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };

/** Doses et jours restants dans le pot en cours (null si le pot n'est pas suivi). */
export function potLeft(x: Supplement, logs: SupplementLog[]): { doses: number; days: number } | null {
  if (!x.pot) return null;
  const doses = Math.max(0, x.pot.doses - Math.max(0, logs.filter((l) => l.supplementId === x.id).length - x.pot.base));
  return { doses, days: Math.floor(doses / dosesOf(x)) };
}
export const potText = (p: { doses: number; days: number }) => p.doses <= 0 ? 'pot terminé' : p.days < 1 ? 'dernière dose' : `${p.days} jour${p.days > 1 ? 's' : ''} restant${p.days > 1 ? 's' : ''}`;
