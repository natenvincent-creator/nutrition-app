import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FS from 'expo-file-system/legacy';
import { useEffect, useState } from 'react';
import { Food, MealEntry } from '../types';
import { entryFor, today } from '../lib/nutrition';
import { isOnline, onBackOnline, isOfflineError } from './net';

/**
 * File d'attente des actions qui ont besoin du réseau (analyse photo, estimation d'aliment par Olos).
 * Persistée sur le téléphone ; rejouée automatiquement au retour du réseau. Le repas est enregistré à la date et au créneau de la prise de vue.
 */
const KEY = 'holmos.queue.v1';
const DIR = `${FS.documentDirectory ?? ''}queue/`;
export type Job =
  | { id: string; type: 'photo'; file: string; uri: string; date: string; meal: string; at: number }
  | { id: string; type: 'estimate'; name: string; at: number };
/** Analyse d'une photo terminée mais à vérifier par l'utilisateur (confiance insuffisante). */
export interface Review { id: string; uri: string; date: string; meal: string; items: any[] }
interface State { jobs: Job[]; reviews: Review[] }

let st: State = { jobs: [], reviews: [] };
let loaded: Promise<void> | null = null;
const subs = new Set<() => void>();
const load = () => (loaded ??= AsyncStorage.getItem(KEY).then((v) => { if (v) st = { jobs: [], reviews: [], ...JSON.parse(v) }; }).catch(() => {}));
const commit = async (n: State) => { st = n; subs.forEach((f) => f()); await AsyncStorage.setItem(KEY, JSON.stringify(st)).catch(() => {}); };
const rid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export async function enqueuePhoto(base64: string, uri: string, meal: string, date = today()) {
  await load(); const id = rid(); let file = '';
  try { await FS.makeDirectoryAsync(DIR, { intermediates: true }).catch(() => {}); file = `${DIR}${id}.b64`; await FS.writeAsStringAsync(file, base64); }
  catch { file = ''; }
  if (!file) throw new Error("Impossible de garder la photo sur le téléphone (espace insuffisant ?).");
  await commit({ ...st, jobs: [...st.jobs, { id, type: 'photo', file, uri, date, meal, at: Date.now() }] });
}
export async function enqueueEstimate(name: string) {
  await load(); if (st.jobs.some((j) => j.type === 'estimate' && j.name === name)) return;
  await commit({ ...st, jobs: [...st.jobs, { id: rid(), type: 'estimate', name, at: Date.now() }] });
}
export async function dropReview(id: string) { await load(); await commit({ ...st, reviews: st.reviews.filter((r) => r.id !== id) }); }
export const getQueue = () => st;

export interface Hooks { addMeal(m: Omit<MealEntry, 'id'>): void; say(t: string, s?: 'ok' | 'warn' | 'tap'): void }
let running = false;
/** Rejoue la file : s'arrête à la première erreur réseau (on réessaiera au prochain retour du réseau). */
export async function flushQueue(h: Hooks): Promise<void> {
  await load(); if (running || !isOnline() || !st.jobs.length) return; running = true;
  try {
    const { analyzePhoto, rememberEstimate } = await import('./queueWork');
    let done = 0, added = 0, review = 0;
    for (const j of [...st.jobs]) {
      try {
        if (j.type === 'photo') {
          const b64 = await FS.readAsStringAsync(j.file).catch(() => '');
          if (b64) {
            const a = await analyzePhoto(b64);
            const ok = a.items.filter((i) => i.food);
            if (a.autoAdd) { ok.forEach((i) => h.addMeal(entryFor(i.food as Food, i.grams, j.meal, j.date))); added++; }
            else { st = { ...st, reviews: [...st.reviews, { id: j.id, uri: j.uri, date: j.date, meal: j.meal, items: a.items }] }; review++; }
          }
          FS.deleteAsync(j.file, { idempotent: true }).catch(() => {});
        } else await rememberEstimate(j.name);
        await commit({ ...st, jobs: st.jobs.filter((x) => x.id !== j.id) }); done++;
      } catch (e: any) {
        if (isOfflineError(e)) break;
        // Erreur définitive (quota, réponse illisible) : on retire la tâche pour ne pas boucler.
        await commit({ ...st, jobs: st.jobs.filter((x) => x.id !== j.id) });
      }
    }
    if (done) h.say(added || review ? `Réseau de retour : ${added ? `${added} repas ajouté${added > 1 ? 's' : ''}` : ''}${added && review ? ', ' : ''}${review ? `${review} à vérifier` : ''}.` : `Réseau de retour : ${done} tâche${done > 1 ? 's' : ''} terminée${done > 1 ? 's' : ''}.`, 'ok');
  } finally { running = false; }
}
export function useQueue() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); subs.add(f); load().then(f); return () => { subs.delete(f); }; }, []);
  return st;
}
export function watchQueue(h: Hooks) { flushQueue(h); return onBackOnline(() => flushQueue(h)); }
