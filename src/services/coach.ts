import { Macros } from '../types';
import { Mood } from '../orb/types';

/** Conseil du jour pour compléter les macros (règles locales ; ton coach, humour pro). */
export function coachTip(eaten: Macros, target: Macros): string {
  const p = Math.round(target.protein - eaten.protein);
  const k = Math.round(target.kcal - eaten.kcal);
  if (p > 20) return `Il te manque ${p} g de protéines. Idées : 3 œufs + fromage blanc, 150 g de poulet, shaker whey + banane.`;
  if (k > 300) return `Il te reste ${k} kcal : une collation dense (beurre de cacahuète, flocons d'avoine, lait entier) règle ça.`;
  return 'Journée bien calée. Les muscles apprécient.';
}
const TAP: Record<Mood, string[]> = {
  ok: ['Je suis là. Énergie au beau fixe.', 'Tout est aligné. On continue ?', 'Chaque repas compte, tu le sais déjà.'],
  late: ['Les calories ne vont pas se manger toutes seules.', 'Léger retard au tableau. Une collation ?', 'On accélère un peu côté assiette ?'],
  angry: ['Bon. On mange, là. Maintenant.', 'Ton objectif m\'attend depuis un moment, je dis ça, je dis rien.', 'Je rougis de colère, et ce n\'est pas bon pour ma batterie.'],
};
export const tapLine = (m: Mood) => TAP[m][Math.floor(Math.random() * TAP[m].length)];
export const behindLine = (m: Mood, kcal: number) =>
  m === 'angry' ? `Il reste ${kcal} kcal à avaler aujourd'hui. Je ne plaisante plus.` : `Petit rappel : il reste ${kcal} kcal. Une collation dense ?`;
