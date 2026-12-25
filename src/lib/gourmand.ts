import { foodCategory } from '../foodIcons';
import { MealEntry } from '../types';

const TREATS = ['gateau', 'chocolat', 'biscuit', 'bonbon', 'glace', 'viennoiserie'];
/** Rangés avec les gâteaux ou le chocolat, mais ce ne sont pas des écarts de gourmandise. */
const NOT = /prot[eé]in|whey|sans sucre|0 ?%|galettes? de (riz|ma[iï]s|sarrasin|l[eé]gumes)|cacao|edulcor|édulcor|sal[eé]|ap[eé]ritif|craquelin/i;
/** Desserts que le tri par catégorie ne connaît pas (la bûche de chèvre n'en est pas un). */
const ALSO = /b[uû]ches? (de no[eë]l|p[aâ]tissi|glac|au choco)/i;
/** Un plaisir sucré : dessert, chocolat, glace, viennoiserie… en vraie portion. */
export function isTreat(m: Pick<MealEntry, 'name' | 'kcal' | 'micros'>) {
  return m.kcal >= 80 && !NOT.test(m.name) && (ALSO.test(m.name) || TREATS.includes(foodCategory(m.name))) && (m.micros?.sugar == null || m.micros.sugar >= 5);
}
/** Taquineries : complices, jamais un reproche, jamais un chiffre. */
const LINES = ['Gourmand aujourd\'hui…', 'Et tu ne m\'en as même pas gardé un bout.', 'Je n\'ai rien vu. Mais ça avait l\'air bon.', 'Bon choix. Je l\'aurais pris aussi.', 'Ça, c\'est pour le moral.', 'Une petite douceur ? Je valide.'];
const AGAIN = 'Encore ? On est vraiment gourmand aujourd\'hui…';
export const treatLine = (n: number, again: boolean) => (again ? AGAIN : LINES[n % LINES.length]);

/** Le plaisir sucré qui vient d'être noté aujourd'hui, s'il y en a un. Une restauration (beaucoup d'entrées d'un coup) ne compte pas. */
export function freshTreat(seen: ReadonlySet<string>, meals: MealEntry[], day: string) {
  const add = meals.filter((m) => !seen.has(m.id)); if (!add.length || add.length > 12) return null;
  const m = add.find((x) => x.date === day && isTreat(x)); if (!m) return null;
  return { meal: m, again: meals.some((x) => x.date === day && x.id !== m.id && seen.has(x.id) && isTreat(x)) };
}
