import { useEffect } from 'react';
import { useStore } from '../store';
import { cancelReminders, dailyAt, ensurePermission, weeklyAt } from './notify';
import { reviewSchedule } from '../lib/weeklyReview';
import { condOf, routineHour } from '../lib/weighRoutine';

/** Rendez-vous réguliers (compléments, bilan de la semaine, pesée). Les rappels de la journée sont dans services/reminders. */
export function useSmartNotifications() {
  const { supplements, settings, ready } = useStore();
  useEffect(() => {
    if (!ready || !settings.onboarded) return; // la permission est demandée à l'onboarding
    (async () => {
      if (!(await ensurePermission())) return;
      await cancelReminders();
      const n = settings.notifications;
      if (n.supplements) for (const s of supplements) if (s.reminderTime) { const [h, m] = s.reminderTime.split(':').map(Number); await dailyAt('Holmos', `${s.name} : c'est l'heure.`, h, m); }
      if (settings.reviewNotif !== false) { const r = reviewSchedule(settings); await weeklyAt('Olos', 'Ton bilan de la semaine est prêt : on ajuste tes objectifs ?', r.day + 1, r.hour, 0); }
      if (settings.weighDay != null && settings.weighNotif !== false) await weeklyAt('Olos', `C'est l'heure de te peser (${condOf(settings).label.toLowerCase()}). Toujours le même moment, c'est ce qui rend la courbe juste.`, settings.weighDay + 1, routineHour(settings), 0);
    })();
  }, [ready, settings.onboarded, supplements, settings.notifications.supplements, settings.reviewDay, settings.reviewHour, settings.reviewNotif, settings.weighDay, settings.weighHour, settings.weighCond, settings.weighNotif]);
}
