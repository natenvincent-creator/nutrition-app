import { isHold } from '../data/holds';
import { claudeJson, resolveFood } from './vision';
import { EXERCISES, LIFTS } from '../data/exercises';
import { matchFood } from '../lib/nutrition';
import { Food, ExerciseLog } from '../types';

/** Dictée : reconnaissance vocale native si disponible (build de développement), sinon on se rabat sur le micro du clavier. */
let mod: any = null;
try { mod = require('expo-speech-recognition').ExpoSpeechRecognitionModule; } catch { mod = null; }
export const dictationAvailable = () => !!mod && typeof mod.start === 'function';
export async function startDictation(onText: (t: string, final: boolean) => void, onEnd: () => void): Promise<boolean> {
  if (!dictationAvailable()) return false;
  try {
    const perm = await mod.requestPermissionsAsync(); if (!perm.granted) return false;
    const subs = [mod.addListener('result', (e: any) => onText(e.results?.[0]?.transcript ?? '', !!e.isFinal)), mod.addListener('end', () => { subs.forEach((s: any) => s.remove()); onEnd(); }), mod.addListener('error', () => { subs.forEach((s: any) => s.remove()); onEnd(); })];
    mod.start({ lang: 'fr-FR', interimResults: true });
    return true;
  } catch { return false; }
}
export const stopDictation = () => { try { mod?.stop(); } catch {} };

export interface VoiceMealItem { name: string; grams: number; food: Food | null }
/** « j'ai mangé 200 g de riz et deux œufs » -> aliments + grammes (valeurs nutritionnelles issues des bases, pas du modèle). */
export async function parseMeal(text: string): Promise<VoiceMealItem[]> {
  const j = await claudeJson([{ type: 'text', text: `Extrais les aliments du repas décrit en français. Réponds UNIQUEMENT en JSON : {"items":[{"name":"aliment simple (ex. riz blanc cuit, œuf entier)","grams":grammes estimés}]}. Convertis les unités et tailles courantes (un œuf=60 g, une banane=120 g, un bol de riz=200 g, escalope de veau petite 100 g / moyenne 150 g / grande 200 g, blanc de poulet moyen 150 g, steak moyen 125 g). Si aucune quantité n'est donnée, prends une portion moyenne raisonnable. Les quantités du type « 100 g de riz » sont des grammes de l'aliment tel que mangé (cuit pour riz et pâtes). Aucune valeur nutritionnelle.\n\nTexte : ${text}` }]);
  const items = (j.items ?? []).filter((i: any) => i.name && i.grams > 0);
  return Promise.all(items.map(async (i: any) => ({ name: i.name, grams: Math.round(i.grams), food: await resolveFood(i.name) })));
}
export interface VoiceWorkout { kind: 'strength' | 'activity'; title: string; minutes: number; activityId?: string; activityName?: string; exercises: ExerciseLog[] }
/** « 45 min de muscu, développé couché 4 séries de 8 à 70 kilos » -> séance structurée. */
export async function parseWorkout(text: string): Promise<VoiceWorkout> {
  const j = await claudeJson([{ type: 'text', text: `Extrais la séance de sport décrite en français. Réponds UNIQUEMENT en JSON : {"kind":"strength" (musculation avec exercices) ou "activity" (cardio/sport),"title":"titre court","minutes":durée en minutes (estime si absente),"activity":"nom de l'activité si kind=activity (ex. course 10 km/h, football)","exercises":[{"name":"exercice de musculation","sets":[{"reps":n,"weightKg":n}]}]}. Développe « 4 séries de 8 à 70 kg » en 4 éléments. Pour un gainage ou une tenue, « reps » est la durée en secondes.\n\nTexte : ${text}` }], 1200);
  const exercises: ExerciseLog[] = (j.exercises ?? []).map((e: any) => { const l = matchFood(e.name, LIFTS); return { exerciseId: l?.id ?? `custom-${String(e.name).toLowerCase().replace(/\W+/g, '-')}`, name: l?.name ?? e.name, sets: (e.sets ?? []).map((s: any) => ({ reps: +s.reps || 0, weightKg: +s.weightKg || 0, ...(l && isHold(l.id) ? { unit: 's' as const } : {}) })) }; });
  const a = j.kind === 'activity' ? matchFood(j.activity ?? '', EXERCISES) : null;
  return { kind: j.kind === 'activity' ? 'activity' : 'strength', title: j.title || 'Séance', minutes: Math.max(1, Math.round(+j.minutes || 45)), activityId: a?.id, activityName: a?.name ?? j.activity, exercises };
}
