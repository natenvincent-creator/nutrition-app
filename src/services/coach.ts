import { Macros } from '../types';
import { Mood } from '../orb/types';
import { GoalKind } from '../lib/goal';

/** Conseil du jour pour compléter les macros (règles locales ; ton coach, humour pro). */
export function coachTip(eaten: Macros, target: Macros, kind: GoalKind = 'gain'): string {
  const p = Math.round(target.protein - eaten.protein);
  const k = Math.round(target.kcal - eaten.kcal);
  if (kind !== 'gain' && k < -target.kcal * 0.08) return `Tu es ${-k} kcal au-dessus de ta cible. Une journée ne change rien : reprends normalement demain.`;
  if (kind === 'loss' && p > 20) return `Il te manque ${p} g de protéines pour ${Math.max(0, k)} kcal restantes. Vise maigre : blanc de poulet, poisson blanc, skyr, blancs d'œufs.`;
  if (kind === 'loss' && k > 300) return `Il te reste ${k} kcal. Ne saute pas de repas : beaucoup de légumes et une source de protéines, ça cale bien.`;
  if (kind === 'keep' && k > 300 && p <= 20) return `Il te reste ${k} kcal : un repas complet suffit pour garder ton poids.`;
  if (p > 20) return `Il te manque ${p} g de protéines. Idées : 3 œufs + fromage blanc, 150 g de poulet, shaker whey + banane.`;
  if (k > 300) return `Il te reste ${k} kcal : une collation dense (beurre de cacahuète, flocons d'avoine, lait entier) règle ça.`;
  return 'Journée bien calée. Les muscles apprécient.';
}
const TAP: Record<Mood, string[]> = {
  ok: ['Je suis là. Énergie au beau fixe.', 'Tout est aligné. On continue ?', 'Chaque repas compte, tu le sais déjà.'],
  late: ['Les calories ne vont pas se manger toutes seules.', 'Léger retard au tableau. Une collation ?', 'On accélère un peu côté assiette ?'],
  angry: ['Bon. On mange, là. Maintenant.', 'Ton objectif m\'attend depuis un moment, je dis ça, je dis rien.', 'Je rougis de colère, et ce n\'est pas bon pour ma batterie.'],
};
const CALM: Record<'late', string[]> = { late: ['Un peu au-dessus de ta cible. Rien de grave, on lisse sur la semaine.', 'Journée généreuse. Demain, on reprend normalement.'] };
/** `over` : la cible est dépassée, ce n'est pas un retard. */
export const tapLine = (m: Mood, over = false) => (over ? CALM.late : TAP[m])[Math.floor(Math.random() * (over ? CALM.late : TAP[m]).length)];
export const behindLine = (m: Mood, kcal: number) =>
  kcal < 0 ? `Tu es ${-kcal} kcal au-dessus de ta cible. Pas de panique, c'est la semaine qui compte.` : m === 'angry' ? `Il reste ${kcal} kcal à avaler aujourd'hui. Je ne plaisante plus.` : `Petit rappel : il reste ${kcal} kcal. Une collation dense ?`;

import { SPORTS } from '../data/sports';
import { About } from '../types';
/** Message spontané d'Olos un jour sans activité enregistrée, selon les sports déclarés à l'onboarding. */
export function sportNudge(about: About | undefined, seed = new Date().getDate()): string | null {
  const ids = about?.sports ?? [];
  if (!ids.length) return null;
  const sp = SPORTS.find((x) => x.id === ids[seed % ids.length]);
  if (!sp) return null;
  return about?.name && seed % 2 ? `${about.name}, ${sp.nudge.charAt(0).toLowerCase()}${sp.nudge.slice(1)}` : sp.nudge;
}
