import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SharedValue, useSharedValue } from 'react-native-reanimated';
import { useDay } from '../lib/day';
import { behindLine, sportNudge } from '../services/coach';
import { useStore } from '../store';
import { today } from '../lib/nutrition';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { play } from './sounds';
import { Mood } from './types';
import { FluidTarget } from './fluid';

interface OrbCtx {
  mood: Mood; progress: number; route: string; setRoute(r: string): void;
  message: string | null; say(text: string, sound?: 'ok' | 'warn' | 'tap', near?: string | FluidTarget): void;
  /** Élément vers lequel Olos se déplace pour expliquer (clé `fkey` d'une carte, ou cible). Null = il reste chez lui. */
  near: string | FluidTarget | null; msgId: number;
  /** Couleur du fluide d'Olos (suit son humeur). */
  fluidColor: string;
  px: SharedValue<number>; py: SharedValue<number>;   // position courante de l'orbe (cible des particules)
  absorbing: number; absorb(): void;                   // compteur incrémenté à chaque absorption de repas
  /** Compteur incrémenté à chaque fois qu'Olos « donne l'énergie » (changement d'onglet, fin de l'intro). */
  energy: number; energize(): void;
}
const C = createContext<OrbCtx>(null as unknown as OrbCtx);
export const useOrb = () => useContext(C);
/** Écrans de saisie : l'orbe se réduit à une simple lueur discrète. */
export const INPUT_ROUTES = ['Ajouter', 'Portion', 'Photo', 'Analyse', 'Scan', 'Dictée', 'Profil', 'Connexion', 'Recettes', 'Onboarding', 'Mesures'];

export function OrbProvider({ children }: { children: React.ReactNode }) {
  const { progress, mood, target, eaten } = useDay();
  const [route, setRouteRaw] = useState('Accueil');
  const [energy, setEnergy] = useState(0);
  const energize = useCallback(() => setEnergy((n) => n + 1), []);
  const routeRef = useRef('Accueil');
  const lastTab = useRef(0);
  // Chaque changement d'écran : Olos s'illumine et rallume la page.
  const setRoute = useCallback((r: string) => {
    const prev = routeRef.current;
    const quick = INPUT_ROUTES.includes(r) || INPUT_ROUTES.includes(prev); // pas d'animation vers/depuis une page de saisie
    if (r !== prev && r !== 'Onboarding' && !quick) { setEnergy((n) => n + 1); const now = Date.now(); if (now - lastTab.current > 1500) { lastTab.current = now; play('tab'); } }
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
    timer.current = setTimeout(() => { setMessage(null); setNear(null); }, where ? 6000 : 5500);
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
      if (Date.now() - lastNudge.current < 45 * 60000) return;
      lastNudge.current = Date.now();
      say(behindLine(mood, Math.max(0, Math.round(target.kcal - eaten.kcal))), 'warn', 'energy');
    }, 4000);
    return () => clearTimeout(t);
  }, [mood]);
  const fluidColor = mood === 'angry' ? '#F87171' : mood === 'late' ? '#FB923C' : '#A78BFA';
  const absorb = useCallback(() => { play('meal'); setAbsorbing((n) => n + 1); }, []);
  // Valeur mémorisée : sans cela, chaque re-rendu du fournisseur (ex. à chaque modification des données)
  // re-rendait TOUTES les cartes et tous les écrans qui lisent Olos, d'où les saccades.
  const value: OrbCtx = useMemo(() => ({ mood, progress, route, setRoute, message, say, near, msgId, fluidColor, px, py, absorbing, absorb, energy, energize }),
    [mood, progress, route, setRoute, message, say, near, msgId, fluidColor, px, py, absorbing, absorb, energy, energize]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
