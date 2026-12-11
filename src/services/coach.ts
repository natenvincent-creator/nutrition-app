import { Macros } from '../types';
/**
 * STUB « coach IA » : règles locales pour l'instant.
 * TODO : appeler l'API Claude (clé perso) avec le contexte du jour (cibles, repas, séance) pour des conseils personnalisés.
 */
export function coachTip(eaten: Macros, target: Macros): string {
  const p = Math.round(target.protein - eaten.protein);
  if (p > 20) return `Il te manque ${p} g de protéines. Idées : 3 œufs + 100 g de fromage blanc, 150 g de poulet, shaker whey + banane.`;
  const k = Math.round(target.kcal - eaten.kcal);
  if (k > 300) return `Il te reste ${k} kcal : ajoute une collation dense (beurre de cacahuète, flocons d'avoine, lait entier).`;
  return 'Journée bien calée. Continue comme ça 💪';
}
