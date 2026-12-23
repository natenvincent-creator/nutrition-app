import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { AppState } from 'react-native';
import { useStore } from '../store';
import { useDay } from '../lib/day';
import { today, slotForHour } from '../lib/nutrition';
import { dayPlan } from '../lib/plan';
import { usualSessionHour } from '../lib/moment';
import { todayEdits, todayPrograms } from '../lib/pain';
import { candidates } from '../lib/gadgets';
import { weekStart } from '../lib/training';
import { foodWaterOn, streak, waterOn } from '../lib/progress';
import { useRecovery } from '../sport/recoveryKit';

/** L'heure, relue à chaque retour sur la page ou dans l'appli, et toutes les 5 minutes. */
export function useNow() {
  const [now, set] = useState(() => new Date());
  useFocusEffect(useCallback(() => {
    set(new Date());
    const t = setInterval(() => set(new Date()), 5 * 60000);
    return () => clearInterval(t);
  }, []));
  useEffect(() => { const s = AppState.addEventListener('change', (x) => { if (x === 'active') set(new Date()); }); return () => s.remove(); }, []);
  return now;
}

/** Données partagées par l'accueil et « Toute ma journée ». */
export function useHome() {
  const now = useNow();
  const day = useDay();
  const store = useStore();
  const { water, meals, profile, slots, sessions, settings } = store;
  // séances du jour : adaptées par Olos et par les douleurs signalées
  const programs = useMemo(() => todayPrograms(store.programs, settings, sessions), [store.programs, settings.dayEdits, settings.pains, settings.cycle, sessions]);
  const edits = useMemo(() => todayEdits(settings, sessions), [settings.dayEdits, settings.pains, sessions]);
  const { target, eaten, todays } = day;
  const rec = useRecovery();
  const drunk = waterOn(water), food = foodWaterOn(meals);
  const week = useMemo(() => {
    const st = weekStart(), td = today(), fmt = (t: number) => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    return Array.from({ length: 7 }, (_, i) => { const d = fmt(st + i * 864e5 + 36e5 * 12); return { letter: 'LMMJVSD'[i], noted: meals.some((m) => m.date === d), trained: sessions.some((x) => x.date === d), today: d === td, future: d > td }; });
  }, [meals, sessions]);
  const plan = useMemo(() => dayPlan({ now, slots, todays, target, eaten, programs, sessions, rec, profile, weekCount: week.filter((d) => d.trained).length, sessionHour: usualSessionHour(sessions), edits }), [now, slots, todays, target, eaten, programs, sessions, rec, profile, week, edits]);
  const slotNow = slotForHour(slots, now.getHours());
  const cands = useMemo(() => candidates(meals, slotNow), [meals.length, slotNow]);
  return {
    ...store, ...day, programs, now, clock: now.getHours() + now.getMinutes() / 60, rec, plan, week, slotNow, cands, drunk, food, ml: drunk + food, series: streak(meals, profile),
    left: Math.max(0, target.kcal - eaten.kcal), pLeft: Math.max(0, target.protein - eaten.protein),
  };
}
