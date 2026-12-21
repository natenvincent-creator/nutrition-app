import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Share } from 'react-native';
import { SYNC_KEYS } from '../services/cloud';
import type { MealEntry, Session, WeighIn } from '../types';

/** Échappe une cellule CSV (séparateur « ; » pour Excel en français). */
const cell = (v: unknown) => { const s = v == null ? '' : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const num = (v?: number) => (v == null ? '' : String(Math.round(v * 10) / 10).replace('.', ','));
const csv = (head: string[], rows: unknown[][]) => '\uFEFF' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\n');

export const mealsCsv = (meals: MealEntry[]) => csv(
  ['Date', 'Repas', 'Aliment', 'Grammes', 'Calories', 'Protéines (g)', 'Glucides (g)', 'Lipides (g)'],
  [...meals].sort((a, b) => a.date.localeCompare(b.date)).map((m) => [m.date, m.meal, m.name, num(m.grams), num(m.kcal), num(m.protein), num(m.carbs), num(m.fat)]));

export const weightCsv = (w: WeighIn[]) => csv(['Date', 'Poids (kg)'], [...w].sort((a, b) => a.date.localeCompare(b.date)).map((x) => [x.date, num(x.weightKg)]));

export const sessionsCsv = (s: Session[]) => csv(
  ['Date', 'Séance', 'Durée (min)', 'Exercice', 'Série', 'Charge (kg)', 'Répétitions'],
  [...s].sort((a, b) => a.date.localeCompare(b.date)).flatMap((x) => x.exercises.flatMap((e) => e.sets.map((t, i) => [x.date, x.title, x.minutes, e.name, i + 1, num(t.weightKg), t.reps]))));

/** Toutes les données de l'app en un seul JSON (mêmes clés que la sauvegarde cloud). */
export async function allJson(): Promise<string> {
  const pairs = await AsyncStorage.multiGet(SYNC_KEYS);
  const out: Record<string, unknown> = { app: 'Holmos', exportedAt: new Date().toISOString() };
  for (const [k, v] of pairs) { try { out[k] = v ? JSON.parse(v) : null; } catch { out[k] = v; } }
  return JSON.stringify(out, null, 2);
}

/**
 * Enregistre le fichier : sur Android, l'utilisateur choisit un dossier (Téléchargements, Drive…).
 * Ailleurs, ou si le dossier est refusé, on passe par la feuille de partage (texte).
 * Retourne 'saved', 'shared' ou 'cancelled'.
 */
export async function saveFile(name: string, mime: string, text: string): Promise<'saved' | 'shared' | 'cancelled'> {
  if (Platform.OS === 'android') {
    try {
      const { Directory } = require('expo-file-system');
      const dir = await Directory.pickDirectoryAsync();
      if (!dir) return 'cancelled';
      const f = dir.createFile(name, mime);
      f.write(text);
      return 'saved';
    } catch (e: any) {
      if (/cancel/i.test(String(e?.message ?? e))) return 'cancelled';
    }
  }
  const r = await Share.share({ title: name, message: text });
  return r.action === Share.dismissedAction ? 'cancelled' : 'shared';
}
