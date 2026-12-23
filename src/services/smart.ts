import { kindOf } from '../lib/goal';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { useStore } from '../store';
import { dailyTargets, today } from '../lib/nutrition';
import { cancelReminders, dailyAt, ensurePermission, weeklyAt } from './notify';
import { estSessionKcal, likelyTrainingDay } from '../lib/plan';
import { reviewSchedule } from '../lib/weeklyReview';
import { condOf, routineHour } from '../lib/weighRoutine';

const at = (h: number, m = 0) => { const d = new Date(); d.setHours(h, m, 0, 0); return d; };
const once = (title: string, body: string, when: Date) =>
  Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when } }).catch(() => {});

/**
 * Notifications intelligentes : replanifiées à chaque changement de données.
 * Un rappel n'est programmé que si la condition n'est pas déjà remplie (repas oublié, retard de calories) :
 * saisir un repas annule donc le rappel correspondant. Les rappels compléments/récap sont quotidiens.
 */
export function useSmartNotifications() {
  const { meals, profile, supplements, settings, ready, workouts, sessions, programs } = useStore();
  useEffect(() => {
    if (!ready || !settings.onboarded) return; // la permission est demandée à l'onboarding
    (async () => {
      if (!(await ensurePermission())) return;
      await cancelReminders();
      const now = new Date(), d = today();
      const todays = meals.filter((m) => m.date === d);
      const eaten = todays.reduce((a, m) => a + m.kcal, 0);
      const burned = workouts.filter((w) => w.date === d).reduce((a, w) => a + w.kcal, 0) + sessions.filter((x) => x.date === d).reduce((a, x) => a + x.kcal, 0);
      // même cible que l'accueil : la séance prévue compte dès le matin
      const planned = settings.adaptiveTargets !== false && likelyTrainingDay({ sessions, programs, profile, edits: settings.dayEdits }, d) ? estSessionKcal(sessions) : 0;
      const tgt = dailyTargets(profile, burned + planned).kcal;
      const n = settings.notifications;
      if (n.missedMeal) {
        if (now < at(13, 30) && !todays.some((m) => m.meal === 'lunch')) await once('Olos', "Rien noté pour le déjeuner. Tu manges quand même, hein ?", at(13, 30));
        if (now < at(20, 30) && !todays.some((m) => m.meal === 'dinner')) await once('Olos', "Le dîner n'est pas encore noté.", at(20, 30));
      }
      if (n.calorieBehind && kindOf(profile) === 'loss') {
        if (now < at(19) && todays.length > 0 && eaten < tgt * 0.5) await once('Olos', `Il te reste ${Math.round(tgt - eaten)} kcal : garde un vrai dîner, avec des protéines.`, at(19));
      } else if (n.calorieBehind) {
        if (now < at(17) && eaten < tgt * 0.5) await once('Olos', `Encore ${Math.round(tgt - eaten)} kcal à aller chercher. Collation ?`, at(17));
        if (now < at(21) && eaten < tgt * 0.85) await once('Olos', `Il reste ${Math.round(tgt - eaten)} kcal : on finit fort ce soir.`, at(21));
      }
      if (n.supplements) for (const s of supplements) if (s.reminderTime) { const [h, m] = s.reminderTime.split(':').map(Number); await dailyAt('Holmos', `${s.name} : c'est l'heure.`, h, m); }
      if (settings.reviewNotif !== false) { const r = reviewSchedule(settings); await weeklyAt('Olos', 'Ton bilan de la semaine est prêt : on ajuste tes objectifs ?', r.day + 1, r.hour, 0); }
      if (settings.weighDay != null && settings.weighNotif !== false) await weeklyAt('Olos', `C'est l'heure de te peser (${condOf(settings).label.toLowerCase()}). Toujours le même moment, c'est ce qui rend la courbe juste.`, settings.weighDay + 1, routineHour(settings), 0);
      if (n.dailyRecap) await dailyAt('Récap du jour', 'Ouvre Holmos pour voir ton bilan et préparer demain.', 21, 45);
    })();
  }, [ready, settings.onboarded, meals.length, supplements.length, JSON.stringify(settings.notifications), settings.reviewDay, settings.reviewHour, settings.reviewNotif, settings.weighDay, settings.weighHour, settings.weighCond, settings.weighNotif, profile.weightKg, workouts.length, sessions.length, programs.length, settings.adaptiveTargets]);
}
