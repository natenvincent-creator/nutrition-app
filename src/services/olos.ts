import { holdValue, isHold } from '../data/holds';
import { claudeJson, claudeText } from './vision';
import { LIFTS } from '../data/exercises';
import { GoalKind } from '../lib/goal';
import { matchFood } from '../lib/nutrition';
import { ProgramExercise } from '../types';

export const askSystem = `Tu es Olos, le coach IA intégré à l'application Holmos (nutrition, musculation, poids). Tu parles français, tutoiement, ton chaleureux avec une pointe d'humour mais professionnel. Réponses courtes (4 à 6 phrases max), concrètes, appuyées sur les chiffres de l'utilisateur quand ils sont pertinents. Tu peux donner des conseils généraux de nutrition et d'entraînement (surplus ou déficit calorique modéré, protéines, progression de charge, sommeil...). Tu n'es pas médecin ni diététicien diplômé : pour une douleur, une maladie ou un trouble alimentaire, recommande un professionnel de santé. Respecte l'objectif de poids donné dans le contexte (prise, maintien ou perte) et n'encourage jamais une perte rapide ou un régime très restrictif. N'invente jamais de chiffres absents du contexte.`;

const SUPPL = ` Tu portes ici un petit chapeau de commerçant : tu conseilles sur les compléments (utilité réelle, dose usuelle, moment de prise, qualité, labels comme Creapure ou tests tiers) avec un clin d'œil de marchand, sans jamais pousser à l'achat. Dis honnêtement quand un complément a peu de preuves. Pas de dose au-delà des usages courants; pour un traitement, une maladie ou une grossesse, renvoie vers un médecin ou pharmacien.`;

export interface ChatMsg { role: 'user' | 'olos'; text: string }
/** Question libre à Olos : l'historique récent + un résumé chiffré de l'utilisateur. */
export async function askOlos(history: ChatMsg[], context: string, mode?: 'suppl'): Promise<string> {
  const msgs = history.slice(-8).map((m) => `${m.role === 'user' ? 'Utilisateur' : 'Olos'} : ${m.text}`).join('\n');
  const t = await claudeText([{ type: 'text', text: `Données de l'utilisateur :\n${context}\n\nConversation :\n${msgs}\n\nRéponds au dernier message de l'utilisateur.` }], 600, mode === 'suppl' ? askSystem + SUPPL : askSystem);
  return t.trim();
}

export interface GeneratedWorkout { title: string; minutes: number; kcal: number; note: string; exercises: ProgramExercise[] }
/** « push 45 min », « jambes sans matériel » -> séance structurée avec exercices de la bibliothèque (ou personnalisés). */
export async function generateWorkout(request: string, weightKg: number, level?: string, recent?: string): Promise<GeneratedWorkout> {
  const lib = LIFTS.map((l) => l.name).join(', ');
  const j = await claudeJson([{ type: 'text', text: `Tu crées une séance de musculation en français pour un utilisateur de ${weightKg} kg, niveau ${level ?? 'intermédiaire'}. Demande : « ${request} ».${recent ? ` Séances récentes : ${recent}.` : ''}
Privilégie les exercices de cette bibliothèque (noms exacts) : ${lib}. Si la demande impose du poids de corps / sans matériel, utilise des exercices au poids du corps (tu peux en ajouter hors bibliothèque, ex. pompes diamant).
Respecte la durée demandée (défaut 60 min) : ~4 min par série de travail repos compris, donc 5 à 8 exercices.
Pour un gainage ou une tenue, « reps » est une durée en secondes (20 à 45).
Réponds UNIQUEMENT en JSON : {"title":"titre court","minutes":durée,"kcalMet":MET moyen estimé (3 à 6),"note":"une phrase de conseil","exercises":[{"name":"...","sets":n,"reps":n,"weightKg":charge de départ suggérée ou 0,"restSec":n}]}` }], 1500);
  const exercises: ProgramExercise[] = (j.exercises ?? []).filter((e: any) => e.name).map((e: any) => {
    const l = matchFood(e.name, LIFTS);
    return { exerciseId: l?.id ?? `custom-${String(e.name).toLowerCase().replace(/\W+/g, '-')}`, name: l?.name ?? e.name, sets: Math.min(8, Math.max(1, Math.round(+e.sets || 3))), reps: l && isHold(l.id) ? Math.min(120, holdValue(l.id, Math.round(+e.reps || 0))) : Math.min(30, Math.max(1, Math.round(+e.reps || 10))), weightKg: +e.weightKg > 0 ? +e.weightKg : undefined, restSec: +e.restSec > 0 ? Math.round(+e.restSec) : undefined };
  });
  const minutes = Math.max(10, Math.round(+j.minutes || 60));
  return { title: j.title || 'Séance Olos', minutes, kcal: Math.round((+j.kcalMet || 4.5) * weightKg * (minutes / 60)), note: j.note ?? '', exercises };
}

export interface MenuPick { dish: string; why: string; kcal: number; protein: number; carbs: number; fat: number }
export interface MenuAdvice { picks: MenuPick[]; tip: string }
/** Photo d'une carte de restaurant -> les 3 plats qui collent le mieux aux macros restantes (estimations approximatives). */
export async function adviseMenu(base64: string, left: { kcal: number; protein: number; carbs: number; fat: number }, goal: GoalKind = 'gain'): Promise<MenuAdvice> {
  const j = await claudeJson([
    { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64 } },
    { type: 'text', text: `Voici la carte d'un restaurant. Il reste à l'utilisateur aujourd'hui environ ${Math.max(0, Math.round(left.kcal))} kcal, ${Math.max(0, Math.round(left.protein))} g de protéines, ${Math.max(0, Math.round(left.carbs))} g de glucides, ${Math.max(0, Math.round(left.fat))} g de lipides (${goal === 'loss' ? 'il veut perdre du poids : reste sous ses calories, avec assez de protéines' : goal === 'keep' ? 'il veut garder son poids : vise ses calories sans les dépasser' : 'il est en prise de masse : mieux vaut atteindre ses calories et ses protéines que les dépasser largement'}).
Choisis les 3 plats de la carte qui collent le mieux, en français. Estime les macros du plat (ce sont des estimations). Réponds UNIQUEMENT en JSON : {"picks":[{"dish":"nom exact","why":"une phrase","kcal":n,"protein":n,"carbs":n,"fat":n}],"tip":"une phrase d'astuce (ex. sauce à part, supplément féculent)"}` },
  ], 1000);
  return { picks: (j.picks ?? []).slice(0, 3), tip: j.tip ?? '' };
}

/** Exercice décrit en quelques mots -> fiche complète (groupe, posture d'illustration, muscles, matériel, repos, astuces). */
export async function imagineExercise(name: string, description: string): Promise<any> {
  const { GROUPS } = await import('../data/exercises');
  const { POSES } = await import('../data/liftInfo');
  return claudeJson([{ type: 'text', text: `Tu complètes la fiche d'un exercice de musculation créé par un utilisateur.
Nom donné : « ${name} ». Description : « ${description || 'aucune'} ».
Choisis le groupe principal parmi : ${GROUPS.join(', ')}.
Choisis la posture d'illustration la plus proche parmi ces identifiants : ${POSES.join(', ')} (bench=allongé poussée, incline=banc incliné, dips, fly=écarté, pushup=pompe, deadlift=charnière hanche, pullup=traction, row=rowing penché, latpull=tirage haut assis, cablerow=tirage horizontal assis, ohp=poussée au-dessus de la tête, lateral=élévation latérale de face, facepull, shrug=haussement de face, curl, triext=extension triceps poulie, skull=barre au front, overhead=extension nuque, squat, legpress, lunge=fente, legext, legcurl, calf, hipthrust, crunch, plank=gainage, legraise=relevé de jambes suspendu, abwheel).
Réponds UNIQUEMENT par un JSON : {"name":"nom propre et court en français","group":"...","pose":"...","muscles":"muscles travaillés","gear":"matériel","rest":secondes de repos conseillées,"tips":["4 astuces d'exécution courtes, concrètes, tutoiement"]}` }], 600);
}

/** Repli IA : estime les valeurs moyennes /100 g d'un aliment introuvable (à vérifier par l'utilisateur). */
export async function estimateFood(name: string): Promise<import('../types').Food> {
  const j = await claudeJson([{ type: 'text', text: `Donne les valeurs nutritionnelles moyennes pour 100 g de l'aliment ou produit français « ${name} » (valeurs réalistes, type table Ciqual / étiquettes). Réponds UNIQUEMENT en JSON : {"name":"nom propre en français","kcal":n,"protein":n,"carbs":n,"fat":n,"fiber":n,"sugar":n,"portionLabel":"unité courante (ex. 1 pot)","portionGrams":n}` }], 400);
  const n = (v: any) => (Number.isFinite(+v) ? Math.max(0, +v) : 0);
  return { id: `ai-${Date.now()}`, name: `${j.name || name} (estimé)`, per100g: true, source: 'ai', kcal: Math.round(n(j.kcal)), protein: n(j.protein), carbs: n(j.carbs), fat: n(j.fat), micros: { fiber: n(j.fiber), sugar: n(j.sugar) }, portions: n(j.portionGrams) > 0 ? [{ label: j.portionLabel || '1 portion', grams: n(j.portionGrams) }] : undefined };
}

/** Commentaire d'Olos sur le bilan hebdo : un seul appel court (modèle économique côté serveur). */
export async function reviewComment(summary: string): Promise<string> {
  const t = await claudeText([{ type: 'text', text: `Voici le bilan chiffré de la semaine de l'utilisateur :\n${summary}\n\nÉcris ton commentaire de bilan hebdo : 3 à 4 phrases, tutoiement, une félicitation précise, un point d'amélioration concret, et une phrase sur le plan de la semaine prochaine. N'invente aucun chiffre.` }], 350, askSystem);
  return t.trim();
}
