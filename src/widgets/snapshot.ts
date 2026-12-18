import { useEffect } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDay } from '../lib/day';
import { useStore } from '../store';
import { weightTrend } from '../lib/progress';

/** Données affichées par les widgets d'écran d'accueil : calories, macros, eau, courbe de poids, humeur d'Olos. */
export interface WidgetSnapshot {
  date: string; kcalEaten: number; kcalLeft: number; kcalTarget: number;
  protein: number; proteinTarget: number; carbs: number; carbsTarget: number; fat: number; fatTarget: number;
  waterMl: number; waterGoal: number; progress: number; mood: string;
  weights: number[]; weightKg: number | null; targetKg: number; heightCm: number; bmi: number | null; ratePerWeek: number | null;
}


/** Construit l'instantané : à partir de l'état du jour et des pesées (courbe de tendance des 30 dernières valeurs). */
export function buildSnapshot(d: ReturnType<typeof useDay>, s: Pick<ReturnType<typeof useStore>, 'profile' | 'weighIns' | 'water' | 'settings'>): WidgetSnapshot {
  const date = new Date().toISOString().slice(0, 10);
  const tr = weightTrend(s.weighIns);
  const kg = tr.latest ?? s.profile.weightKg;
  const h = s.profile.heightCm / 100;
  return {
    date, kcalEaten: Math.round(d.eaten.kcal), kcalLeft: Math.max(0, Math.round(d.target.kcal - d.eaten.kcal)), kcalTarget: d.target.kcal,
    protein: Math.round(d.eaten.protein), proteinTarget: d.target.protein, carbs: Math.round(d.eaten.carbs), carbsTarget: d.target.carbs, fat: Math.round(d.eaten.fat), fatTarget: d.target.fat,
    waterMl: s.water.filter((w) => w.date === date).reduce((a, w) => a + w.ml, 0), waterGoal: s.settings.waterGoalMl, progress: d.progress, mood: d.mood,
    weights: tr.series.slice(-30).map((p) => Math.round(p.t * 10) / 10), weightKg: kg ? Math.round(kg * 10) / 10 : null, targetKg: s.profile.targetKg, heightCm: s.profile.heightCm,
    bmi: kg && h ? Math.round((kg / (h * h)) * 10) / 10 : null, ratePerWeek: tr.ratePerWeek,
  };
}

/** Publie l'instantané (AsyncStorage, lu par les widgets) et demande leur redessin sur Android. */
export function publishWidgetSnapshot(day: ReturnType<typeof useDay>) {
  const store = useStore();
  const snap = buildSnapshot(day, store);
  const sig = [snap.kcalEaten, snap.kcalTarget, snap.protein, snap.carbs, snap.fat, snap.waterMl, snap.mood, snap.weights.join(','), snap.weightKg].join('|');
  useEffect(() => {
    AsyncStorage.setItem('widget_snapshot', JSON.stringify(snap)).catch(() => {});
    if (Platform.OS === 'android') {
      try { (require('./androidWidgets') as typeof import('./androidWidgets')).refreshWidgets(snap); } catch { /* ancien APK sans widgets */ }
    }
  }, [sig]);
}
