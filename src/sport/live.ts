import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ProgramExercise, Session } from '../types';
import { info } from '../data/liftInfo';
import { restFor } from '../lib/nutrition';

/**
 * Séance en cours, partagée par toute l'app : on peut quitter la page (pour noter un repas, changer de musique)
 * et la reprendre où on en était. Le minuteur de repos repose sur une heure de fin, donc il continue
 * même si l'écran change ou si l'app passe en arrière-plan. Sauvegardée sur le téléphone à chaque changement.
 */
/** Type de série : n normale, w échauffement (non comptée), d dégressive, f échec. */
export type SetType = 'n' | 'w' | 'd' | 'f';
export interface LiveSet { kg: number; reps: number; done: boolean; prevKg?: number; prevReps?: number; type?: SetType }
export interface LiveItem { exerciseId: string; name: string; reps: number; restSec: number; sets: LiveSet[]; note?: string }
export interface Live {
  title: string; programId?: string; startedAt: number;
  items: LiveItem[]; idx: number;
  restEnd: number | null; restTotal: number; restFor?: string; // exercice dont on attend la série suivante
}

let cur: Live | null = null;
const subs = new Set<() => void>();
const KEY = 'live-session-v1';
const emit = () => { subs.forEach((f) => f()); AsyncStorage.setItem(KEY, JSON.stringify(cur)).catch(() => {}); };
AsyncStorage.getItem(KEY).then((s) => { if (s && !cur) { try { cur = JSON.parse(s); subs.forEach((f) => f()); } catch {} } }).catch(() => {});

export const live = {
  get: () => cur,
  set(u: Live | null | ((l: Live) => Live)) { cur = typeof u === 'function' ? (cur ? u(cur) : null) : u; emit(); },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
export const useLive = () => useSyncExternalStore(live.subscribe, live.get, live.get);

/** Dernières séries faites sur cet exercice (pour préremplir et afficher « précédent »). */
export function lastSets(sessions: Session[], id: string) {
  for (let i = sessions.length - 1; i >= 0; i--) { const e = sessions[i].exercises.find((x) => x.exerciseId === id); if (e?.sets.length) return e.sets; }
  return null;
}

export function makeItem(p: ProgramExercise, sessions: Session[]): LiveItem {
  const prev = lastSets(sessions, p.exerciseId);
  // Progression : si toutes les reps visées étaient faites la dernière fois, on propose +2,5 kg.
  const allHit = prev && prev.length >= p.sets && prev.every((t) => t.reps >= p.reps);
  const base = prev ? prev[prev.length - 1].weightKg : p.weightKg ?? 0;
  const kg = prev && allHit && base > 0 ? base + 2.5 : base;
  return {
    exerciseId: p.exerciseId, name: p.name, reps: p.reps, restSec: p.restSec ?? info(p.exerciseId).rest ?? restFor(p.reps),
    sets: Array.from({ length: Math.max(1, p.sets) }, (_, i) => ({ kg: p.weightKg && !prev ? p.weightKg : kg, reps: p.reps, done: false, prevKg: prev?.[i]?.weightKg, prevReps: prev?.[i]?.reps })),
  };
}

export function startLive(title: string, plan: ProgramExercise[], sessions: Session[], programId?: string) {
  live.set({ title, programId, startedAt: Date.now(), items: plan.map((p) => makeItem(p, sessions)), idx: 0, restEnd: null, restTotal: 0 });
}

export const fmt = (sec: number) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.max(0, Math.floor(sec)) % 60).padStart(2, '0')}`;
export const estMinutes = (plan: ProgramExercise[]) => Math.round(plan.reduce((t, p) => t + p.sets * (45 + (p.restSec ?? info(p.exerciseId).rest)), 0) / 60);
