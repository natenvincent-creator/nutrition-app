import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { SharedValue, useSharedValue } from 'react-native-reanimated';
import { useDay } from '../lib/day';
import { behindLine, sportNudge } from '../services/coach';
import { useStore } from '../store';
import { today } from '../lib/nutrition';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { play } from './sounds';
import { Mood } from './types';
import { FluidTarget } from './fluid';
import { justTreated } from '../vie/activite';

/** Actions d'Olos : objets stables, ne changent jamais (les écrans qui ne font que parler à Olos ne se redessinent pas). */
interface OrbActions {
  setRoute(r: string): void;
  say(text: string, sound?: 'ok' | 'warn' | 'tap', near?: string | FluidTarget): void;
  px: SharedValue<number>; py: SharedValue<number>;   // position courante de l'orbe (cible des particules)
  absorb(): void;
  /** Olos « donne l'énergie » (fin de l'intro, fin du profil...). */
  energize(): void;
}
interface OrbState {
  mood: Mood; progress: number; route: string;
  message: string | null;
  /** Élément vers lequel Olos se déplace pour expliquer (clé `fkey` d'une carte, ou cible). Null = il reste chez lui. */
  near: string | FluidTarget | null; msgId: number;
  /** Couleur du fluide d'Olos (suit son humeur). */
  fluidColor: string;
  absorbing: number;                                   // compteur incrémenté à chaque absorption de repas
}
type OrbCtx = OrbState & OrbActions;
const A = createContext<OrbActions>(null as unknown as OrbActions);
const S = createContext<OrbState>(null as unknown as OrbState);
/** État + actions (se redessine quand Olos parle ou change d'humeur). Préférer useOrbActions quand on ne fait que parler. */
export const useOrb = (): OrbCtx => ({ ...useContext(S), ...useContext(A) });
export const useOrbActions = () => useContext(A);
const F = createContext<string>('#A78BFA');
/** Couleur du fluide d'Olos seule (ne change qu'avec son humeur) : pour les cartes, sans redessin à chaque navigation. */
export const useFluidColor = () => useContext(F);

/**
 * L'énergie d'Olos (changement d'onglet, fin de l'intro) est un signal, pas un état React : les éléments qui
 * s'allument s'y abonnent et lancent leur animation sur le thread d'interface, sans redessiner la page.
 * Avant, chaque changement d'onglet redessinait toutes les cartes au moment même de la transition.
 */
let gen = 0;
const subs = new Set<(g: number) => void>();
export const energyGen = () => gen;
export function onEnergy(cb: (g: number) => void) { subs.add(cb); return () => { subs.delete(cb); }; }
function emitEnergy() { gen += 1; subs.forEach((f) => f(gen)); }
const subscribe = (cb: () => void) => onEnergy(cb);
/** Pour les rares composants qui doivent vraiment se redessiner à chaque énergie (effet plein écran, Olos). */
export const useEnergy = () => useSyncExternalStore(subscribe, energyGen, energyGen);
/** Écrans de saisie : l'orbe se réduit à une simple lueur discrète. */
export const INPUT_ROUTES = ['MotDePasse', 'CompteSuppr', 'ComptePlan', 'CompteDev', 'Ajouter', 'DecrirePlat', 'Portion', 'Photo', 'Analyse', 'Produits', 'Scan', 'Dictée', 'Profil', 'Connexion', 'Recettes', 'Frigo', 'Onboarding', 'Mesures'];

export function OrbProvider({ children }: { children: React.ReactNode }) {
  const { progress, mood, target, eaten } = useDay();
  const [route, setRouteRaw] = useState('Accueil');
  const energize = useCallback(() => emitEnergy(), []);
  const routeRef = useRef('Accueil');
  const lastTab = useRef(0);
  // Chaque changement d'écran : Olos s'illumine et rallume la page.
  const setRoute = useCallback((r: string) => {
    const prev = routeRef.current;
    const quick = INPUT_ROUTES.includes(r) || INPUT_ROUTES.includes(prev); // pas d'animation vers/depuis une page de saisie
    if (r !== prev && r !== 'Onboarding' && !quick) { emitEnergy(); const now = Date.now(); if (now - lastTab.current > 1500) { lastTab.current = now; play('tab'); } }
    routeRef.current = r; setRouteRaw(r);
  }, []);
  const [message, setMessage] = useState<string | null>(null);
  const [near, setNear] = useState<string | FluidTarget | null>(null);
  const [msgId, setMsgId] = useState(0);
  const [absorbing, setAbsorbing] = useState(0);
  const px = useSharedValue(0), py = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastNudge = useRef(0);
  const say = useCallback((text: string, sound: 'ok' | 'warn' | 'tap' = 'tap', where?: string | FluidTarget) => {
    setMessage(text); setNear(where ?? null); setMsgId((n) => n + 1); play(sound === 'tap' ? 'speak' : sound);
    if (timer.current) clearTimeout(timer.current);
    // 4 s, puis la bulle s'efface (un peu plus pour une longue phrase) : elle ne reste jamais sur l'écran.
    timer.current = setTimeout(() => { setMessage(null); setNear(null); }, Math.min(6000, 4000 + Math.max(0, text.length - 60) * 25));
  }, []);
  // Une fois par jour, en journée, s'il n'y a encore aucune activité : petite relance sur un de tes sports.
  const { profile, sessions, workouts, ready } = useStore();
  useEffect(() => {
    if (!ready) return;
    const h = new Date().getHours(), d = today();
    if (h < 9 || h > 19 || sessions.some((x) => x.date === d) || workouts.some((x) => x.date === d)) return;
    const line = sportNudge(profile.about);
    if (!line) return;
    const t = setTimeout(async () => {
      if ((await AsyncStorage.getItem('olosSportNudge')) === d) return;
      await AsyncStorage.setItem('olosSportNudge', d);
      say(line, 'tap', 'sport');
    }, 9000);
    return () => clearTimeout(t);
  }, [ready, profile.about]);
  // Rappel discret et rare quand on prend du retard (jamais plus d'une fois toutes les 45 min).
  useEffect(() => {
    if (mood === 'ok') return;
    const t = setTimeout(() => {
      if (Date.now() - lastNudge.current < 45 * 60000 || (justTreated() && eaten.kcal > target.kcal)) return; // après une douceur, il taquine, il ne gronde pas
      lastNudge.current = Date.now();
      say(behindLine(mood, Math.round(target.kcal - eaten.kcal)), 'warn', 'energy');
    }, 4000);
    return () => clearTimeout(t);
  }, [mood]);
  const fluidColor = mood === 'angry' ? '#F87171' : mood === 'late' ? '#FB923C' : '#A78BFA';
  const absorb = useCallback(() => { play('meal'); setAbsorbing((n) => n + 1); }, []);
  // Valeur mémorisée : sans cela, chaque re-rendu du fournisseur (ex. à chaque modification des données)
  // re-rendait TOUTES les cartes et tous les écrans qui lisent Olos, d'où les saccades.
  const actions: OrbActions = useMemo(() => ({ setRoute, say, px, py, absorb, energize }), [setRoute, say, px, py, absorb, energize]);
  const state: OrbState = useMemo(() => ({ mood, progress, route, message, near, msgId, fluidColor, absorbing }),
    [mood, progress, route, message, near, msgId, fluidColor, absorbing]);
  return <A.Provider value={actions}><F.Provider value={fluidColor}><S.Provider value={state}>{children}</S.Provider></F.Provider></A.Provider>;
}
