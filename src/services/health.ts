import { Platform } from 'react-native';
import { CheckIn, MealEntry, Session, WeighIn, WorkoutEntry } from '../types';

/**
 * Santé Connect (Android) : lecture des pas, du sommeil et du poids ; écriture des repas et des séances.
 * Le module natif n'existe que dans l'APK récent : tout est protégé, l'app fonctionne sans.
 * Les écritures utilisent un identifiant client stable (`clientRecordId`) : renvoyer une donnée la met à jour au lieu de la dupliquer.
 */
type HC = typeof import('react-native-health-connect');
let mod: HC | null | undefined;
const hc = (): HC | null => {
  if (Platform.OS !== 'android') return null;
  if (mod === undefined) { try { mod = require('react-native-health-connect'); } catch { mod = null; } }
  return mod ?? null;
};

const PERMS = [
  { accessType: 'read', recordType: 'Steps' }, { accessType: 'read', recordType: 'SleepSession' }, { accessType: 'read', recordType: 'Weight' },
  { accessType: 'write', recordType: 'Nutrition' }, { accessType: 'write', recordType: 'ExerciseSession' },
] as const;

/** 'ok' = prêt, 'missing' = Santé Connect absent du téléphone, 'old' = APK sans le module, 'ios' = non pris en charge. */
export async function healthStatus(): Promise<'ok' | 'missing' | 'old' | 'ios'> {
  if (Platform.OS !== 'android') return 'ios';
  const m = hc(); if (!m) return 'old';
  try { return (await m.getSdkStatus()) === m.SdkAvailabilityStatus.SDK_AVAILABLE ? 'ok' : 'missing'; } catch { return 'old'; }
}
export const openHealthSettings = () => { try { hc()?.openHealthConnectSettings(); } catch {} };

/** Demande les autorisations (fenêtre système). Renvoie vrai si lecture ET écriture sont accordées. */
export async function connectHealth(): Promise<boolean> {
  const m = hc(); if (!m) return false;
  try {
    if (!(await m.initialize())) return false;
    const granted = await m.requestPermission(PERMS.map((p) => ({ ...p })) as any);
    return PERMS.every((p) => (granted as any[]).some((g) => g.recordType === p.recordType && g.accessType === p.accessType));
  } catch { return false; }
}

const dayStart = (d: string, h = 0, mi = 0) => { const x = new Date(`${d}T00:00:00`); x.setHours(h, mi, 0, 0); return x; };
const iso = (x: Date) => x.toISOString();
const HC_SLOT = (meal: string) => { const k = meal.toLowerCase(); return k.includes('petit') ? 1 : k.includes('déj') || k.includes('dej') ? 2 : k.includes('dîn') || k.includes('din') ? 3 : k.includes('coll') || k.includes('snack') ? 4 : 0; };
const SLOT_HOUR: Record<number, number> = { 1: 8, 2: 12, 3: 20, 4: 16, 0: 13 };

export interface HealthRead { steps: number; weights: { date: string; kg: number }[]; sleep: { date: string; bed: number; wake: number } | null }

/** Lit les pas du jour, les dernières pesées et la dernière nuit de sommeil. */
export async function readHealth(): Promise<HealthRead | null> {
  const m = hc(); if (!m) return null;
  try {
    await m.initialize();
    const now = new Date(), midnight = new Date(); midnight.setHours(0, 0, 0, 0);
    const steps = (await m.readRecords('Steps', { timeRangeFilter: { operator: 'between', startTime: iso(midnight), endTime: iso(now) } })).records.reduce((a: number, r: any) => a + (r.count ?? 0), 0);
    const since = new Date(Date.now() - 60 * 864e5);
    const ws = (await m.readRecords('Weight', { timeRangeFilter: { operator: 'after', startTime: iso(since) } })).records
      .map((r: any) => ({ date: new Date(r.time).toISOString().slice(0, 10), kg: Math.round(r.weight.inKilograms * 10) / 10 }));
    const sl = (await m.readRecords('SleepSession', { timeRangeFilter: { operator: 'after', startTime: iso(new Date(Date.now() - 36 * 36e5)) } })).records
      .sort((a: any, b: any) => (+new Date(b.endTime) - +new Date(b.startTime)) - (+new Date(a.endTime) - +new Date(a.startTime)))[0] as any;
    const mins = (t: string) => { const x = new Date(t); return x.getHours() * 60 + x.getMinutes(); };
    return { steps, weights: ws, sleep: sl ? { date: new Date(sl.endTime).toISOString().slice(0, 10), bed: mins(sl.startTime), wake: mins(sl.endTime) } : null };
  } catch { return null; }
}

/** Écrit les repas et séances récents (14 jours) dans Santé Connect. */
export async function writeHealth(meals: MealEntry[], sessions: Session[], workouts: WorkoutEntry[]): Promise<number> {
  const m = hc(); if (!m) return 0;
  try {
    await m.initialize();
    const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    const recs: any[] = [];
    // Un repas par ligne du journal.
    for (const e of meals.filter((x) => x.date >= since)) {
      const type = HC_SLOT(e.meal), start = dayStart(e.date, SLOT_HOUR[type] ?? 13), end = new Date(start.getTime() + 15 * 60000);
      const mi = e.micros ?? {};
      recs.push({
        recordType: 'Nutrition', startTime: iso(start), endTime: iso(end), name: e.name, mealType: type,
        energy: { value: e.kcal, unit: 'kilocalories' }, protein: { value: e.protein, unit: 'grams' }, totalCarbohydrate: { value: e.carbs, unit: 'grams' }, totalFat: { value: e.fat, unit: 'grams' },
        ...(mi.fiber != null ? { dietaryFiber: { value: mi.fiber, unit: 'grams' } } : {}),
        metadata: { clientRecordId: `holmos-meal-${e.id}`, clientRecordVersion: 1 },
      });
    }
    // Séances de musculation puis activités cardio.
    for (const x of sessions.filter((s) => s.date >= since)) {
      const start = dayStart(x.date, 18), end = new Date(start.getTime() + Math.max(5, x.minutes) * 60000);
      recs.push({ recordType: 'ExerciseSession', startTime: iso(start), endTime: iso(end), exerciseType: m.ExerciseType.STRENGTH_TRAINING, title: x.title, metadata: { clientRecordId: `holmos-session-${x.id}`, clientRecordVersion: 1 } });
    }
    for (const w of workouts.filter((s) => s.date >= since)) {
      const start = dayStart(w.date, 17), end = new Date(start.getTime() + Math.max(5, w.minutes) * 60000);
      recs.push({ recordType: 'ExerciseSession', startTime: iso(start), endTime: iso(end), exerciseType: m.ExerciseType.OTHER_WORKOUT, title: w.name, metadata: { clientRecordId: `holmos-workout-${w.id}`, clientRecordVersion: 1 } });
    }
    for (let i = 0; i < recs.length; i += 100) await m.insertRecords(recs.slice(i, i + 100));
    return recs.length;
  } catch { return 0; }
}

/** Fusionne la lecture dans les données de l'app : pesées et nuit manquantes seulement (rien n'est écrasé). */
export function mergeRead(r: HealthRead, weighIns: WeighIn[], checkins: CheckIn[]): { weighIns?: WeighIn[]; checkins?: CheckIn[] } {
  const out: { weighIns?: WeighIn[]; checkins?: CheckIn[] } = {};
  const known = new Set(weighIns.map((w) => w.date));
  const fresh = new Map<string, number>(); r.weights.forEach((w) => { if (!known.has(w.date)) fresh.set(w.date, w.kg); }); // dernière valeur du jour
  if (fresh.size) out.weighIns = [...weighIns, ...[...fresh].map(([date, weightKg]) => ({ id: `hc-${date}`, date, weightKg }))];
  if (r.sleep && !checkins.some((c) => c.date === r.sleep!.date && c.bed != null)) {
    const rest = checkins.filter((c) => c.date !== r.sleep!.date), old = checkins.find((c) => c.date === r.sleep!.date);
    out.checkins = [...rest, { ...(old ?? { id: `hc-${r.sleep.date}` }), date: r.sleep.date, bed: r.sleep.bed, wake: r.sleep.wake } as CheckIn];
  }
  return out;
}
