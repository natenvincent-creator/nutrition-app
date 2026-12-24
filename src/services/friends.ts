import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getClient, friendly } from './cloud';
import { isOnline } from './net';
import { Days, Runner } from '../lib/race';

/** Amis : tout passe par les fonctions « amis_… » de Supabase (docs/supabase-amis.sql). */
export interface Contact { id: string; name: string }
export interface Board { uid: string; joined: boolean; name?: string; friends: Runner[]; asks: Contact[]; sent: Contact[]; cheers: string[]; blocked: Contact[] }
interface State { board: Board | null; error: any | null; loading: boolean }

const CACHE = '__amis';
let st: State = { board: null, error: null, loading: false };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { st = { ...st, ...p }; subs.forEach((f) => f()); };
export function useFriends(): State {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return st;
}
/** Le serveur n'a pas encore reçu docs/supabase-amis.sql. */
export const isMissing = (e: any) => /could not find the function|schema cache/i.test(String(e?.message ?? ''));
const REASONS: Record<string, string> = { prenom: 'Écris un prénom, sans chiffre ni symbole.', non_connecte: 'Connecte-toi à ton compte Holmos.', pas_inscrit: 'Rejoins d\'abord la course.' };

export async function myId(): Promise<string | null> {
  const u = (await (await getClient())?.auth.getSession())?.data.session?.user;
  return u && !u.is_anonymous ? u.id : null;
}
async function call<T>(fn: string, args: object = {}): Promise<T> {
  const c = await getClient(); if (!c) throw new Error('Service indisponible.');
  if (!isOnline()) throw new Error('hors-ligne');
  const r = await c.rpc(fn, args);
  if (r.error) { if (isMissing(r.error)) throw r.error; throw new Error(REASONS[r.error.message] ?? friendly(r.error.message)); }
  return r.data as T;
}
const people = (l: any[]): Contact[] => (l ?? []).map((x) => ({ id: x.id, name: x.prenom }));

/** Ce qui est gardé sur le téléphone ne s'affiche que pour le compte à qui c'est. */
export async function loadCached() {
  if (st.board) return;
  const [raw, uid] = await Promise.all([AsyncStorage.getItem(CACHE), myId()]);
  try { const b = JSON.parse(raw ?? 'null') as Board | null; if (b && uid && b.uid === uid && !st.board) set({ board: b }); } catch {}
}
export async function refresh() {
  const uid = await myId();
  if (!uid) { set({ board: null, error: null, loading: false }); AsyncStorage.removeItem(CACHE).catch(() => {}); return; }
  if (st.board && st.board.uid !== uid) set({ board: null });
  set({ loading: true });
  try {
    const d = await call<any>('amis_tableau');
    const board: Board = { uid, joined: !!d.inscrit, name: d.prenom, asks: people(d.demandes), sent: people(d.envoyees), cheers: d.bravos ?? [], blocked: people(d.bloques),
      friends: (d.amis ?? []).map((x: any) => ({ id: x.id, name: x.prenom, goal: x.objectif, days: x.jours ?? {}, cheered: !!x.encourage })) };
    set({ board, error: null, loading: false });
    AsyncStorage.setItem(CACHE, JSON.stringify(board)).catch(() => {});
  } catch (e) { set({ error: e, loading: false }); }
}
/** `join` seulement quand la personne appuie sur « Rejoindre » : l'envoi automatique ne réinscrit jamais après un départ. */
export const publish = (name: string, goal: number, days: Days, join = false) => call<void>('amis_publier', { p_prenom: name, p_objectif: goal, p_jours: days, p_rejoindre: join });
export const NOT_IN = REASONS.pas_inscrit;
export const myCode = (fresh = false) => call<{ code: string; fin: string }>('amis_code', { p_neuf: fresh });
const NO: Record<string, string> = {
  inconnu: 'Ce code n\'existe pas ou n\'est plus valable. Demande à ton ami de te le renvoyer.', moi: 'C\'est ton propre code : envoie-le à un ami.', deja: 'Vous êtes déjà amis.',
  plein: 'Tu as déjà cinq amis. Retires-en un pour en ajouter un autre.', plein_lui: 'Cet ami a déjà cinq amis dans sa course.', trop: 'Trop d\'essais. Réessaie dans une heure.',
};
const checked = <T extends { non?: string }>(r: T) => { if (r?.non) throw new Error(NO[r.non] ?? 'Une erreur est survenue. Réessaie dans un instant.'); return r; };
export const ask = async (code: string) => { const r = checked(await call<any>('amis_demander', { p_code: code })); await refresh(); return { name: r.ok as string, friend: !!r.ami }; };
export const answer = async (id: string, yes: boolean) => { checked(await call<any>('amis_repondre', { p_qui: id, p_oui: yes })); await refresh(); };
export const remove = async (id: string) => { await call('amis_retirer', { p_qui: id }); await refresh(); };
export const block = async (id: string, report: boolean) => { await call('amis_bloquer', { p_qui: id, p_signaler: report }); await refresh(); };
export const unblock = async (id: string) => { await call('amis_debloquer', { p_qui: id }); await refresh(); };
export const leave = async () => { await call('amis_quitter'); await refresh(); };
export async function cheer(id: string) {
  await call('amis_encourager', { p_qui: id });
  if (st.board) set({ board: { ...st.board, friends: st.board.friends.map((f) => (f.id === id ? { ...f, cheered: true } : f)) } });
}
/** Encouragements lus : le serveur les oublie, la page les garde jusqu'à la prochaine ouverture. */
export const seen = () => { call('amis_vu').catch(() => {}); };
