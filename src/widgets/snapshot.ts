import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDay } from '../lib/day';

/** Données affichées par les widgets d'écran d'accueil (kcal restantes, macros, humeur d'Olos). */
export interface WidgetSnapshot { date: string; kcalLeft: number; kcalTarget: number; protein: number; proteinTarget: number; carbs: number; fat: number; progress: number; mood: string }

export const buildSnapshot = (d: ReturnType<typeof useDay>): WidgetSnapshot => ({
  date: new Date().toISOString().slice(0, 10), kcalLeft: Math.max(0, Math.round(d.target.kcal - d.eaten.kcal)), kcalTarget: d.target.kcal,
  protein: Math.round(d.eaten.protein), proteinTarget: d.target.protein, carbs: Math.round(d.eaten.carbs), fat: Math.round(d.eaten.fat), progress: d.progress, mood: d.mood,
});
/**
 * Publie l'instantané pour les widgets. Aujourd'hui : stocké sous la clé `widget_snapshot` (AsyncStorage).
 * La couche native (App Group iOS / SharedPreferences Android) se branche ici : voir docs/WIDGETS.md.
 */
export function publishWidgetSnapshot(day: ReturnType<typeof useDay>) {
  const snap = buildSnapshot(day);
  useEffect(() => { AsyncStorage.setItem('widget_snapshot', JSON.stringify(snap)).catch(() => {}); }, [snap.kcalLeft, snap.protein, snap.carbs, snap.fat, snap.mood]);
}
