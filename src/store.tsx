import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_PROFILE, DEFAULT_SLOTS, localRepo as repo } from './db';
import { MealSlot, MealEntry, Profile, WorkoutEntry, Session } from './types';

interface Ctx {
  profile: Profile; meals: MealEntry[]; workouts: WorkoutEntry[];
  setProfile(p: Profile): void; addMeal(m: Omit<MealEntry, 'id'>): void; removeMeal(id: string): void;
  slots: MealSlot[]; addSlot(name: string): void; removeSlot(id: string): void;
  sessions: Session[]; addSession(s: Omit<Session, 'id'>): void; removeSession(id: string): void;
  addWorkout(w: Omit<WorkoutEntry, 'id'>): void; removeWorkout(id: string): void;
}
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [profile, _p] = useState<Profile>(DEFAULT_PROFILE);
  const [meals, _m] = useState<MealEntry[]>([]);
  const [slots, _sl] = useState<MealSlot[]>(DEFAULT_SLOTS);
  const [sessions, _s] = useState<Session[]>([]);
  const [workouts, _w] = useState<WorkoutEntry[]>([]);
  useEffect(() => { repo.getProfile().then(_p); repo.getMeals().then(_m); repo.getWorkouts().then(_w); repo.getSessions().then(_s); repo.getSlots().then(_sl); }, []);
  const value: Ctx = {
    profile, meals, workouts, sessions, slots,
    addSlot: (name) => { const n = [...slots, { id: uid(), name }]; _sl(n); repo.saveSlots(n); },
    removeSlot: (id) => { const n = slots.filter((x) => x.id !== id); _sl(n); repo.saveSlots(n); },
    addSession: (x) => { const n = [...sessions, { ...x, id: uid() }]; _s(n); repo.saveSessions(n); },
    removeSession: (id) => { const n = sessions.filter((x) => x.id !== id); _s(n); repo.saveSessions(n); },
    setProfile: (p) => { _p(p); repo.saveProfile(p); },
    addMeal: (m) => { const n = [...meals, { ...m, id: uid() }]; _m(n); repo.saveMeals(n); },
    removeMeal: (id) => { const n = meals.filter((x) => x.id !== id); _m(n); repo.saveMeals(n); },
    addWorkout: (w) => { const n = [...workouts, { ...w, id: uid() }]; _w(n); repo.saveWorkouts(n); },
    removeWorkout: (id) => { const n = workouts.filter((x) => x.id !== id); _w(n); repo.saveWorkouts(n); },
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}
