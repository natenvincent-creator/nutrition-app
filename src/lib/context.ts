import { GOAL_NAME, kindOf, signedRate } from './goal';
import { MICROS, dailyTargets, sum, today } from './nutrition';
import { lastDays, macroAvg, weekToDate, weightTrend } from './progress';
import { MealEntry, Profile, Program, Session, Settings, WeighIn, WorkoutEntry } from '../types';
import { estSessionKcal, likelyTrainingDay } from './plan';

/** Résumé chiffré de l'utilisateur, envoyé à Olos pour qu'il réponde avec SES données. */
export function buildContext(p: { profile: Profile; meals: MealEntry[]; sessions: Session[]; workouts: WorkoutEntry[]; weighIns: WeighIn[]; programs?: Program[]; settings?: Settings }): string {
  const { profile, meals, sessions, workouts, weighIns } = p;
  const burnedToday = workouts.filter((w) => w.date === today()).reduce((a, w) => a + w.kcal, 0) + sessions.filter((s) => s.date === today()).reduce((a, s) => a + s.kcal, 0);
  const planned = p.settings?.adaptiveTargets !== false && likelyTrainingDay({ sessions, programs: p.programs ?? [], profile, edits: p.settings?.dayEdits }) ? estSessionKcal(sessions) : 0;
  const t = dailyTargets(profile, burnedToday + planned);
  const eaten = sum(meals.filter((m) => m.date === today()));
  const avg = macroAvg(meals, lastDays(7));
  const tr = weightTrend(weighIns);
  const week = weekToDate();
  const sess = sessions.filter((s) => week.includes(s.date));
  return [
    `Profil : ${profile.age} ans, ${profile.sex === 'male' ? 'homme' : 'femme'}, ${profile.heightCm} cm, ${profile.weightKg} kg, objectif : ${GOAL_NAME[kindOf(profile)].toLowerCase()}, ${profile.targetKg} kg (${signedRate(profile.gainKgPerWeek)} kg/semaine).`,
    profile.about?.level ? `Niveau sportif : ${profile.about.level}, ${profile.about.sessionsPerWeek ?? '?'} séances/semaine visées.` : '',
    `Objectifs du jour : ${t.kcal} kcal, P${t.protein} G${t.carbs} L${t.fat}${planned ? ` (inclut environ ${planned} kcal pour la séance prévue aujourd'hui)` : ''}.`,
    `Mangé aujourd'hui : ${Math.round(eaten.kcal)} kcal, P${Math.round(eaten.protein)} G${Math.round(eaten.carbs)} L${Math.round(eaten.fat)}.`,
    `Moyenne des 7 derniers jours terminés (${avg.days}/${avg.span} jours saisis, aujourd'hui exclu) : ${avg.kcal} kcal, P${avg.protein} G${avg.carbs} L${avg.fat}.`,
    tr.latest != null ? `Poids (tendance) : ${Math.round(tr.latest * 10) / 10} kg, évolution ${tr.ratePerWeek != null ? `${tr.ratePerWeek > 0 ? '+' : ''}${(Math.round(tr.ratePerWeek * 100) / 100)} kg/semaine` : 'inconnue (pas assez de pesées)'}.` : 'Aucune pesée enregistrée.',
    `Séances de muscu cette semaine : ${sess.length}${sess.length ? ' (' + sess.map((s) => s.title).join(', ') + ')' : ''}.`,
  ].filter(Boolean).join('\n');
}
