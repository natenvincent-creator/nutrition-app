import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FinisherPlan, Program, ProgramExercise, Session } from '../types';
import { info } from '../data/liftInfo';
import { holdValue, isHold, loadedHold } from '../data/holds';
import { restFor } from '../lib/nutrition';
import { feelOf, nextKg } from '../lib/feel';
import { WarmMode, cooldownItems, finisherItem, warmupItems } from './blocks';

/**
 * Séance en cours, partagée par toute l'app : on peut quitter la page (pour noter un repas, changer de musique)
 * et la reprendre où on en était. Le minuteur de repos repose sur une heure de fin, donc il continue
 * même si l'écran change ou si l'app passe en arrière-plan. Sauvegardée sur le téléphone à chaque changement.
 */
/** Type de série : n normale, w échauffement (non comptée), d dégressive, f échec. */
export type SetType = 'n' | 'w' | 'd' | 'f';
/**
 * added : série non prévue au départ ; label : nom affiché (« Activation », « Bas »…) ; rest : repos propre à la série
 * (0 = on enchaîne) ; unit 's' : la valeur « reps » est une durée en secondes (tenue, cardio, étirement).
 */
export interface LiveSet { kg: number; reps: number; done: boolean; prevKg?: number; prevReps?: number; type?: SetType; added?: boolean; label?: string; rest?: number; unit?: 's' }
/** Bloc de la séance : échauffement, corps de séance, finisher, retour au calme. */
export type Block = 'warmup' | 'main' | 'finisher' | 'cooldown';
/** Mouvement guidé sans charge (cardio léger, mobilité, étirement) : affiché avec une posture du mannequin. */
export interface Drill { pose: string; cue: string }
export interface LiveItem {
  exerciseId: string; name: string; reps: number; restSec: number; sets: LiveSet[]; note?: string;
  block?: Block; added?: boolean; /** charge déjà réduite pour une douleur */ eased?: boolean; superset?: string; drill?: Drill;
  fin?: { id: string; startedAt?: number; score?: number };
  /** Première fois sur cet exercice : dernière série dont on a donné le ressenti, et ce qui a changé ensuite. */
  felt?: { set: number; text: string };
  /** Pas de la charge (kg) choisi pour cet exercice, retenu d'une séance à l'autre. */
  step?: number;
  /** Schéma des séries restantes : n identiques, up croissant, down dégressif. */
  scheme?: 'n' | 'up' | 'down';
}
export interface Live {
  title: string; programId?: string; startedAt: number;
  items: LiveItem[]; idx: number;
  restEnd: number | null; restTotal: number; restFor?: string; // exercice dont on attend la série suivante
  restKind?: 'rest' | 'timer'; // timer : minuteur d'un mouvement guidé (cardio, tenue), pas un repos
  /** Tenue chronométrée en cours : on se place, on tient, puis l'autre côté si besoin (voir hold.ts). */
  hold?: { exerciseId: string; set: number; side: 0 | 1; phase: 'ready' | 'go' } | null;
  note?: string;
  /** Séance type telle qu'elle était au lancement, pour lister les changements à la fin. */
  base?: { exercises: ProgramExercise[]; finisher?: FinisherPlan | null };
}

/** Pas de charge retenu par exercice (kg). */
const STEP_KEY = 'kg-step-v1';
let steps: Record<string, number> = {};
AsyncStorage.getItem(STEP_KEY).then((s) => { if (s) { try { steps = JSON.parse(s); } catch {} } }).catch(() => {});
export const rememberStep = (id: string, step: number) => { steps[id] = step; AsyncStorage.setItem(STEP_KEY, JSON.stringify(steps)).catch(() => {}); };
/** Pas par défaut : 2,5 kg dès 20 kg, 1 kg en dessous. */
export const defaultStep = (kg: number) => (kg >= 20 ? 2.5 : 1);
export const stepFor = (it: LiveItem, kg: number) => it.step ?? defaultStep(kg);

/**
 * Applique un schéma aux séries pas encore faites, à partir de la série `from` (qui sert de référence) :
 * croissant = +pas à chaque série, dégressif = −pas et séries marquées dégressives, normal = charge identique.
 */
export function applyScheme(it: LiveItem, scheme: 'n' | 'up' | 'down', from: number): LiveItem {
  const anchor = it.sets[from]; if (!anchor) return it;
  const step = stepFor(it, anchor.kg); let k = 0;
  const sets = it.sets.map((t, i) => {
    if (i < from || t.done || (t.type ?? 'n') === 'w' || t.unit === 's') return t;
    const n = i === from ? 0 : ++k;
    const kg = Math.max(0, Math.round((anchor.kg + (scheme === 'up' ? n : scheme === 'down' ? -n : 0) * step) * 100) / 100);
    const type: SetType = scheme === 'down' && n > 0 ? 'd' : (t.type === 'd' ? 'n' : t.type ?? 'n');
    return { ...t, kg, type };
  });
  return { ...it, scheme, sets };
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
  let light = null;
  for (let i = sessions.length - 1; i >= 0; i--) {
    const e = sessions[i].exercises.find((x) => x.exerciseId === id && x.sets.length);
    if (e && !e.eased) return e.sets;
    // une séance allégée ne sert de repère que s'il n'y a rien d'autre
    light ??= e?.sets ?? null;
  }
  return light;
}

export function makeItem(p: ProgramExercise, sessions: Session[]): LiveItem {
  const prev = lastSets(sessions, p.exerciseId), k = Math.min(p.lighter ?? 1, p.deload ?? 1);
  // Progression : si toutes les reps visées étaient faites la dernière fois, on propose +2,5 kg. Le ressenti donné à Olos la corrige.
  const allHit = prev && prev.length >= p.sets && prev.every((t) => t.reps >= p.reps);
  const base = prev ? prev[prev.length - 1].weightKg : p.weightKg ?? 0;
  // zone douloureuse ou semaine légère : charge réduite, sans progression
  const ease = (v: number) => (k < 1 && v > 0 ? (v * k >= 20 ? Math.round((v * k) / 2.5) * 2.5 : Math.max(1, Math.round(v * k))) : v);
  const kg = k < 1 ? ease(base) : p.startKg ? p.startKg : prev ? nextKg(base, !!allHit, feelOf(sessions, p.exerciseId)) : base;
  // Tenue (gainage…) : des secondes, et on ne reprend pas un ancien « 10 reps » comme repère. Charge seulement pour une marche chargée.
  if (isHold(p.exerciseId)) {
    const secs = holdValue(p.exerciseId, p.reps), pv = prev?.filter((t) => t.unit === 's' || t.reps >= 15), load = loadedHold(p.exerciseId) ? ease(base) : 0;
    return {
      exerciseId: p.exerciseId, name: p.name, reps: secs, ...(k < 1 ? { eased: true } : {}), restSec: p.restSec ?? info(p.exerciseId).rest,
      sets: Array.from({ length: Math.max(1, p.sets) }, (_, i) => ({ kg: load, reps: secs, done: false, unit: 's' as const, prevKg: pv?.[i]?.weightKg, prevReps: pv?.[i]?.reps })),
    };
  }
  return {
    ...(steps[p.exerciseId] ? { step: steps[p.exerciseId] } : {}),
    exerciseId: p.exerciseId, name: p.name, reps: p.reps, ...(k < 1 ? { eased: true } : {}), restSec: p.restSec ?? info(p.exerciseId).rest ?? restFor(p.reps),
    sets: Array.from({ length: Math.max(1, p.sets) }, (_, i) => ({ kg: p.weightKg && !prev ? ease(p.weightKg) : kg, reps: p.reps, done: false, prevKg: prev?.[i]?.weightKg, prevReps: prev?.[i]?.reps })),
  };
}

export interface LaunchOpts { warmup: WarmMode; finisher: FinisherPlan | null; cooldown: boolean }
/** Choix par défaut d'une séance type (feuille « Avant de commencer » ou lancement direct depuis un raccourci). */
export const defaultOpts = (p?: Program | null): LaunchOpts => ({ warmup: p && p.warmup !== 'off' && p.exercises.length ? 'full' : 'off', finisher: p?.finisher ?? null, cooldown: !!p?.cooldown });

export function startLive(title: string, plan: ProgramExercise[], sessions: Session[], programId?: string, opts?: LaunchOpts) {
  const main: LiveItem[] = plan.map((p) => ({ ...makeItem(p, sessions), block: 'main' as Block, superset: p.superset }));
  const items: LiveItem[] = [...main];
  const o = opts ?? { warmup: 'off', finisher: null, cooldown: false };
  if (o.warmup !== 'off') items.unshift(...warmupItems(main, o.warmup));
  if (o.finisher) items.push(finisherItem(o.finisher, sessions, plan));
  if (o.cooldown) items.push(...cooldownItems(items));
  live.set({ title, programId, startedAt: Date.now(), items, idx: 0, restEnd: null, restTotal: 0, base: programId ? { exercises: plan, finisher: o.finisher } : undefined });
}

export const fmt = (sec: number) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.max(0, Math.floor(sec)) % 60).padStart(2, '0')}`;
/** Série enregistrée et comptée dans la récupération : ni approche, ni mouvement guidé, ni tenue d'un finisher (son score suffit). */
export const countedSet = (it: LiveItem, t: LiveSet) => t.done && (t.type ?? 'n') !== 'w' && !it.drill && (t.unit !== 's' || !it.fin);
/** Kilos soulevés sur une série : une tenue n'a pas de volume. */
export const setVolume = (t: LiveSet) => (t.unit === 's' ? 0 : t.kg * t.reps);
export const estMinutes = (plan: ProgramExercise[]) => Math.round(plan.reduce((t, p) => t + p.sets * (45 + (p.restSec ?? info(p.exerciseId).rest)), 0) / 60);
