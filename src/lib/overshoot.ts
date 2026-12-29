import { Macros } from '../types';

/** Un dépassement de jauge causé (ou aggravé) par l'aliment qu'on s'apprête à ajouter. */
export interface Overshoot { key: 'fat'; label: string; unit: string; before: number; after: number; target: number; over: number; pct: number; crossed: boolean }

/** Lipides : la jauge qui compte. `eaten` = déjà mangé aujourd'hui, `add` = l'aliment, `target` = objectif du jour. */
export function overshootFor(eaten: Macros, add: Macros, target: Macros): Overshoot | null {
  const t = target.fat;
  if (!t || add.fat <= 0) return null;
  const before = eaten.fat, after = before + add.fat;
  if (after <= t * 1.02) return null;
  return { key: 'fat', label: 'Lipides', unit: 'g', before, after, target: t, over: Math.round(after - t), pct: Math.round(((after - t) / t) * 100), crossed: before <= t * 1.02 };
}

/** Grammes de l'aliment à retirer pour repasser sous la jauge, arrondi au pas de la portion ; null si même 0 g ne suffit pas. */
export function gramsToFit(grams: number, fatPerGram: number, o: Overshoot, step: number): number | null {
  if (fatPerGram <= 0) return null;
  const room = Math.max(0, o.target - o.before);
  const g = Math.floor(room / fatPerGram / step) * step;
  return g >= step && g < grams ? g : null;
}

const LINES = {
  crossed: ['Oh là, les lipides passent la ligne : +{over} g de trop. T\'es sûr de vouloir ça ?', 'Attention, avec ça tu dépasses tes lipides de {over} g. On ajuste la portion ?'],
  already: ['Les lipides étaient déjà pleins, ça ajoute {over} g de plus. Vraiment ?', 'Là c\'est la fiole qui déborde : {over} g de lipides en trop. On y va doucement ?'],
};
/** Message d'Olos ; `seed` fixe le choix pour qu'il ne change pas à chaque rendu. */
export const overLine = (o: Overshoot, seed = 0) => { const a = LINES[o.crossed ? 'crossed' : 'already']; return a[seed % a.length].replace('{over}', String(o.over)); };
