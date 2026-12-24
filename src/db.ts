import { MealSlot } from './types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MealEntry, Profile, WorkoutEntry, Session } from './types';

/** Couche d'accès aux données. Aujourd'hui locale ; remplaçable par SQLite/sync cloud sans toucher aux écrans. */
export interface Repository {
  getProfile(): Promise<Profile>; saveProfile(p: Profile): Promise<void>;
  getMeals(): Promise<MealEntry[]>; saveMeals(m: MealEntry[]): Promise<void>;
  getWorkouts(): Promise<WorkoutEntry[]>; saveWorkouts(w: WorkoutEntry[]): Promise<void>;
  getSlots(): Promise<MealSlot[]>; saveSlots(s: MealSlot[]): Promise<void>;
  getSessions(): Promise<Session[]>; saveSessions(s: Session[]): Promise<void>;
  /** Accès générique par clé (recettes, pesées, etc.). Point d'ancrage de la synchro cloud. */
  load<T>(key: string, def: T): Promise<T>; save(key: string, v: unknown): Promise<void>;
}
export const DEFAULT_SLOTS: MealSlot[] = [{ id: 'breakfast', name: 'Petit-déjeuner' }, { id: 'lunch', name: 'Déjeuner' }, { id: 'snack', name: 'Collation' }, { id: 'dinner', name: 'Dîner' }];
export const DEFAULT_PROFILE: Profile = { age: 18, sex: 'male', weightKg: 73, heightCm: 184, targetKg: 85, activity: 1.5, gainKgPerWeek: 0.5 };

const read = async <T,>(k: string, d: T): Promise<T> => { const v = await AsyncStorage.getItem(k); return (v ? JSON.parse(v) : null) ?? d; };

/** Écouteurs de sauvegarde (la synchro cloud s'y abonne). */
export const saveListeners: ((k: string, v: unknown) => void)[] = [];
/** Événement « données distantes appliquées » : le store recharge ses clés. */
export const reloadListeners: (() => void)[] = [];
const write = (k: string, v: unknown) => { saveListeners.forEach((f) => f(k, v)); return AsyncStorage.setItem(k, JSON.stringify(v)); };
export const localRepo: Repository = {
  load: read, save: write,
  getProfile: () => read('profile', DEFAULT_PROFILE), saveProfile: (p) => write('profile', p),
  getMeals: () => read<MealEntry[]>('meals', []), saveMeals: (m) => write('meals', m),
  getSlots: () => read<MealSlot[]>('slots', DEFAULT_SLOTS), saveSlots: (s) => write('slots', s),
  getSessions: () => read<Session[]>('sessions', []), saveSessions: (s) => write('sessions', s),
  getWorkouts: () => read<WorkoutEntry[]>('workouts', []), saveWorkouts: (w) => write('workouts', w),
};
