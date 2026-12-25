import { About, Settings } from '../types';

/**
 * Questions qu'Olos pose plus tard, une à la fois, au lieu de tout demander au premier lancement.
 * Aucune n'est nécessaire au calcul du plan : chacune a une valeur par défaut dans l'app.
 */
export interface OlosQuestion { id: string; text: string; options: { label: string; set: Partial<About> }[]; /** pas avant ce nombre de séances faites */ minSessions?: number }

export const QUESTIONS: OlosQuestion[] = [
  { id: 'level', text: 'Ton niveau en musculation ?', minSessions: 1, options: [
    { label: 'Débutant', set: { level: 'debutant' } }, { label: 'Intermédiaire', set: { level: 'intermediaire' } }, { label: 'Confirmé', set: { level: 'confirme' } }] },
  { id: 'sessions', text: 'Combien de séances par semaine, en visant ?', minSessions: 1, options: [
    { label: '2', set: { sessionsPerWeek: 2 } }, { label: '3', set: { sessionsPerWeek: 3 } }, { label: '4', set: { sessionsPerWeek: 4 } }, { label: '5 ou plus', set: { sessionsPerWeek: 5 } }] },
  { id: 'sleep', text: 'Tu dors combien par nuit, en général ?', options: [
    { label: '6 h ou moins', set: { sleepH: 6 } }, { label: '7 h', set: { sleepH: 7 } }, { label: '8 h', set: { sleepH: 8 } }, { label: '9 h et plus', set: { sleepH: 9 } }] },
  { id: 'diet', text: 'Une alimentation particulière ?', options: [
    { label: 'Non, je mange de tout', set: { diet: [] } }, { label: 'Végétarien', set: { diet: ['Végétarien'] } }, { label: 'Sans lactose', set: { diet: ['Sans lactose'] } }, { label: 'Halal', set: { diet: ['Halal'] } }] },
  { id: 'meals', text: 'Tu manges combien de fois par jour ?', options: [
    { label: '3', set: { mealsPerDay: 3 } }, { label: '4', set: { mealsPerDay: 4 } }, { label: '5 ou plus', set: { mealsPerDay: 5 } }] },
];

/** La question à poser aujourd'hui, ou null : une seule par jour, jamais le jour du premier lancement, jamais deux fois la même. */
export function nextQuestion(settings: Settings, day: string, sessionCount: number): OlosQuestion | null {
  if (!settings.onboardedOn || day <= settings.onboardedOn || settings.askedOn === day) return null;
  return QUESTIONS.find((q) => !settings.asked?.[q.id] && sessionCount >= (q.minSessions ?? 0)) ?? null;
}
