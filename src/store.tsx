import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { setMannequinPrefs } from './sport/mannequinPrefs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PROFILE, DEFAULT_SLOTS, localRepo as repo, reloadListeners } from './db';
import { Badge, BodyMeasure, CalorieAdjustment, CheckIn, DEFAULT_SETTINGS, FavoriteMeal, MealEntry, MealSlot, Profile, Program, Recipe, ScanItem, Session, Settings, Supplement, SupplementLog, WaterLog, WeighIn, WorkoutEntry } from './types';

type Upd<T> = T | ((p: T) => T);
interface Ctx {
  ready: boolean;
  profile: Profile; setProfile(p: Profile): void;
  meals: MealEntry[]; setMeals(u: Upd<MealEntry[]>): void; addMeal(m: Omit<MealEntry, 'id'>): void; removeMeal(id: string): void; updateMeal(id: string, patch: Partial<MealEntry>): void;
  slots: MealSlot[]; setSlots(u: Upd<MealSlot[]>): void; addSlot(name: string): void; removeSlot(id: string): void;
  workouts: WorkoutEntry[]; setWorkouts(u: Upd<WorkoutEntry[]>): void; addWorkout(w: Omit<WorkoutEntry, 'id'>): void; removeWorkout(id: string): void;
  sessions: Session[]; addSession(s: Omit<Session, 'id'>): void; /** Ressenti donné à Olos sur une séance. */ feelSession(id: string, feel: Session['feel']): void; removeSession(id: string): void;
  recipes: Recipe[]; setRecipes(u: Upd<Recipe[]>): void;
  favorites: FavoriteMeal[]; setFavorites(u: Upd<FavoriteMeal[]>): void;
  programs: Program[]; setPrograms(u: Upd<Program[]>): void;
  weighIns: WeighIn[]; setWeighIns(u: Upd<WeighIn[]>): void;
  measures: BodyMeasure[]; setMeasures(u: Upd<BodyMeasure[]>): void;
  checkins: CheckIn[]; setCheckins(u: Upd<CheckIn[]>): void;
  water: WaterLog[]; setWater(u: Upd<WaterLog[]>): void;
  supplements: Supplement[]; setSupplements(u: Upd<Supplement[]>): void;
  suppLogs: SupplementLog[]; setSuppLogs(u: Upd<SupplementLog[]>): void;
  adjustments: CalorieAdjustment[]; setAdjustments(u: Upd<CalorieAdjustment[]>): void;
  badges: Badge[]; setBadges(u: Upd<Badge[]>): void;
  scans: ScanItem[]; setScans(u: Upd<ScanItem[]>): void;
  settings: Settings; setSettings(u: Upd<Settings>): void;
}
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);
export const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

const queued = new Map<string, () => unknown>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
function flushSaves() {
  flushTimer = null;
  const jobs = [...queued]; queued.clear();
  jobs.forEach(([k, get]) => { repo.save(k, get()); });
}
function queueSave(key: string, get: () => unknown) {
  queued.set(key, get);
  if (!flushTimer) flushTimer = setTimeout(flushSaves, 400);
}
// L'appli passe en arrière-plan : on écrit tout de suite, rien ne se perd.
AppState.addEventListener('change', (st) => { if (st !== 'active' && queued.size) { if (flushTimer) clearTimeout(flushTimer); flushSaves(); } });

/** État persisté : charge au démarrage, sauvegarde à chaque changement via le Repository. */
function usePersisted<T>(key: string, def: T): [T, (u: Upd<T>) => void, boolean] {
  const [v, setV] = useState<T>(def);
  const [ok, setOk] = useState(false);
  const ref = useRef(def);
  useEffect(() => {
    const load = () => repo.load<T>(key, def).then((x) => { ref.current = x; setV(x); setOk(true); });
    load(); reloadListeners.push(load);
    return () => { const i = reloadListeners.indexOf(load); if (i >= 0) reloadListeners.splice(i, 1); };
  }, []);
  // L'écriture disque (JSON de tout l'historique) est regroupée et faite après l'animation en cours :
  // un ajout de repas ne bloque plus l'interface au moment où la carte s'anime.
  const set = useCallback((u: Upd<T>) => { const n = typeof u === 'function' ? (u as (p: T) => T)(ref.current) : u; ref.current = n; setV(n); queueSave(key, () => ref.current); }, [key]);
  return [v, set, ok];
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile, r1] = usePersisted<Profile>('profile', DEFAULT_PROFILE);
  const [meals, setMeals, rM] = usePersisted<MealEntry[]>('meals', []);
  const [slots, setSlots, rS] = usePersisted<MealSlot[]>('slots', DEFAULT_SLOTS);
  const [workouts, setWorkouts] = usePersisted<WorkoutEntry[]>('workouts', []);
  const [sessions, setSessions] = usePersisted<Session[]>('sessions', []);
  const [recipes, setRecipes] = usePersisted<Recipe[]>('recipes', []);
  const [favorites, setFavorites] = usePersisted<FavoriteMeal[]>('favorites', []);
  const [programs, setPrograms] = usePersisted<Program[]>('programs', []);
  const [weighIns, setWeighIns] = usePersisted<WeighIn[]>('weighIns', []);
  const [measures, setMeasures] = usePersisted<BodyMeasure[]>('measures', []);
  const [checkins, setCheckins] = usePersisted<CheckIn[]>('checkins', []);
  const [water, setWater] = usePersisted<WaterLog[]>('water', []);
  const [supplements, setSupplements] = usePersisted<Supplement[]>('supplements', []);
  const [suppLogs, setSuppLogs] = usePersisted<SupplementLog[]>('suppLogs', []);
  const [adjustments, setAdjustments] = usePersisted<CalorieAdjustment[]>('adjustments', []);
  const [badges, setBadges] = usePersisted<Badge[]>('badges', []);
  const [scans, setScans] = usePersisted<ScanItem[]>('scans', []);
  const [settings, setSettings, r2] = usePersisted<Settings>('settings', DEFAULT_SETTINGS);
  // Réglages du mannequin diffusés aux vignettes sans re-rendre tout l'arbre.
  React.useEffect(() => { setMannequinPrefs({ sex: settings.mannequin ?? (profile.sex === 'female' ? 'f' : 'h'), color: settings.muscleColor ?? '#C9B8FF', anim: settings.animThumbs !== false }); }, [settings.mannequin, settings.muscleColor, settings.animThumbs, profile.sex]);
  // Réparation unique : le créneau « Dîner » avait pu être perdu (suppression ou synchro). On le remet une seule fois ;
  // s'il est supprimé ensuite à la main, il reste supprimé.
  React.useEffect(() => {
    if (!rS) return;
    AsyncStorage.getItem('slots_dinner_fix').then((f) => {
      if (f) return;
      AsyncStorage.setItem('slots_dinner_fix', '1').catch(() => {});
      if (!slots.some((x) => x.id === 'dinner')) setSlots((p) => [...p, { id: 'dinner', name: 'Dîner' }]);
    }).catch(() => {});
  }, [rS]);
  // Nettoyage : les aliments rattachés à un repas supprimé (anciennes données) ne comptent plus.
  const cleaned = React.useRef(false);
  React.useEffect(() => {
    if (!rM || !rS || cleaned.current) return; cleaned.current = true;
    const ids = new Set(slots.map((x) => x.id));
    if (meals.some((m) => !ids.has(m.meal))) setMeals((p) => p.filter((m) => ids.has(m.meal)));
  }, [rM, rS, slots, meals]);
  // Valeur mémorisée : les écrans ne se re-rendent que si les données qu'ils lisent ont réellement changé.
  const value: Ctx = useMemo(() => ({
    ready: r1 && r2, profile, setProfile, meals, setMeals, slots, setSlots, workouts, sessions, recipes, setRecipes, favorites, setFavorites,
    programs, setPrograms, weighIns, setWeighIns, measures, setMeasures, checkins, setCheckins, water, setWater, supplements, setSupplements, suppLogs, setSuppLogs,
    adjustments, setAdjustments, badges, setBadges, scans, setScans, settings: { ...DEFAULT_SETTINGS, ...settings, notifications: { ...DEFAULT_SETTINGS.notifications, ...settings.notifications } }, setSettings,
    addMeal: (m) => setMeals((p) => [...p, { ...m, id: uid() }]),
    removeMeal: (id) => setMeals((p) => p.filter((x) => x.id !== id)),
    updateMeal: (id, patch) => setMeals((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x))),
    addSlot: (name) => setSlots((p) => [...p, { id: uid(), name }]),
    removeSlot: (id) => { setSlots((p) => p.filter((x) => x.id !== id)); setMeals((p) => p.filter((x) => x.meal !== id)); },
    setWorkouts, addWorkout: (w) => setWorkouts((p) => [...p, { ...w, id: uid() }]), removeWorkout: (id) => setWorkouts((p) => p.filter((x) => x.id !== id)),
    feelSession: (id, feel) => setSessions((p) => p.map((x) => (x.id === id ? { ...x, feel } : x))),
    addSession: (x) => setSessions((p) => [...p, { ...x, id: uid() }]), removeSession: (id) => setSessions((p) => p.filter((x) => x.id !== id)),
  }), [r1, r2, profile, meals, slots, workouts, sessions, recipes, favorites, programs, weighIns, measures, checkins, water, supplements, suppLogs, adjustments, badges, scans, settings]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
