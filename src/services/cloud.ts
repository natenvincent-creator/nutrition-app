import 'react-native-url-polyfill/auto';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { vaultGet, vaultSet } from './vault';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { HAS_BACKEND, SUPABASE_ANON, SUPABASE_URL } from '../config';
import { reloadListeners, saveListeners } from '../db';
import { isOnline, onBackOnline } from './net';
import { SyncPlan, syncPlan } from '../lib/syncPlan';

/**
 * Sauvegarde / synchro cloud Supabase (optionnelle, activable plus tard).
 * Modèle : une ligne par clé de données (table `kv`, voir docs/supabase.sql), dernier écrit gagne.
 * L'URL et la clé « anon » du projet sont saisies dans Profil et stockées dans le trousseau : rien n'est codé en dur.
 */
const CFG = 'supabase_cfg';
const TS = '__sync_ts';
/** Compte auquel appartiennent les données de ce téléphone. « ? » = choix en attente : aucune synchro d'ici là. */
const OWNER = '__sync_owner';
export const SYNC_KEYS = ['profile', 'meals', 'slots', 'workouts', 'sessions', 'recipes', 'favorites', 'programs', 'weighIns', 'measures', 'checkins', 'water', 'supplements', 'suppLogs', 'adjustments', 'badges', 'scans', 'custom-lifts', 'holmos.mesplats.v1', 'settings'];
let client: SupabaseClient | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const dirty = new Set<string>();
const DIRTY = '__sync_dirty';
/** Date du dernier envoi confirmé par le serveur. */
const LAST = '__sync_last';
const lastSubs = new Set<(t: number) => void>();
const markSaved = () => { const t = Date.now(); AsyncStorage.setItem(LAST, String(t)).catch(() => {}); lastSubs.forEach((f) => f(t)); };
const pendSubs = new Set<() => void>();
let dirtyLoaded: Promise<void> | null = null;
/** Modifications locales pas encore envoyées au cloud : conservées sur disque (survivent à un redémarrage hors-ligne). */
const loadDirty = () => (dirtyLoaded ??= AsyncStorage.getItem(DIRTY).then((v) => { if (v) JSON.parse(v).forEach((k: string) => dirty.add(k)); pendSubs.forEach((f) => f()); }).catch(() => {}));
const persistDirty = () => { AsyncStorage.setItem(DIRTY, JSON.stringify([...dirty])).catch(() => {}); pendSubs.forEach((f) => f()); };

export const saveConfig = (url: string, anonKey: string) => vaultSet(CFG, JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() }));
export const hasConfig = async () => HAS_BACKEND || !!(await vaultGet(CFG));
export async function getClient(): Promise<SupabaseClient | null> {
  if (client) return client;
  const raw = HAS_BACKEND ? JSON.stringify({ url: SUPABASE_URL, anonKey: SUPABASE_ANON }) : await vaultGet(CFG); if (!raw) return null;
  const { url, anonKey } = JSON.parse(raw);
  client = createClient(url, anonKey, { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'pkce' } });
  return client;
}
const EMAIL_RE = /^\S+@\S+\.\S+$/;
/** Traduit les erreurs du serveur d'authentification en phrases claires. */
export const friendly = (m: string) =>
  /invalid login|invalid credentials/i.test(m) ? 'E-mail ou mot de passe incorrect.'
  : /already|registered/i.test(m) ? 'Cet e-mail a déjà un compte : connecte-toi.'
  : /anonymous/i.test(m) ? 'Entre ton e-mail et ton mot de passe.'
  : /database error/i.test(m) ? "Nom d'utilisateur déjà pris."
  : /email not confirmed/i.test(m) ? "Confirme d'abord ton adresse : ouvre le lien reçu par e-mail."
  : /rate limit|too many|security purposes/i.test(m) ? 'Trop de tentatives. Réessaie dans une minute.'
  : /token.*(expired|invalid)|otp/i.test(m) ? 'Code incorrect ou expiré. Demande un nouveau code.'
  : /same.*password|different from the old/i.test(m) ? "Choisis un mot de passe différent de l'ancien."
  : /weak|password should/i.test(m) ? 'Mot de passe trop faible : au moins 6 caractères.'
  : /fetch|network/i.test(m) ? 'Pas de connexion internet. Vérifie ton réseau puis réessaie.'
  : /user not found/i.test(m) ? 'Aucun compte avec cet e-mail.'
  : 'Une erreur est survenue. Réessaie dans un instant.';
/** Connexion : `login` = e-mail ou nom d'utilisateur. */
export async function signIn(login: string, password: string, create = false, username = '') {
  const c = await getClient(); if (!c) throw new Error("Renseigne d'abord l'URL et la clé Supabase.");
  let email = login.trim();
  if (!email) throw new Error(create ? 'Entre ton adresse e-mail.' : "Entre ton e-mail ou ton nom d'utilisateur.");
  if (password.length < 6) throw new Error('Le mot de passe doit faire au moins 6 caractères.');
  if (create) {
    if (!EMAIL_RE.test(email)) throw new Error('Entre une adresse e-mail valide.');
    const u = username.trim();
    if (u) {
      if (!/^[A-Za-z0-9_.-]{3,20}$/.test(u)) throw new Error("Nom d'utilisateur : 3 à 20 caractères (lettres, chiffres, _ . -).");
      const free = await c.rpc('username_free', { p_u: u });
      if (free.data === false) throw new Error("Nom d'utilisateur déjà pris.");
    }
    const r = await c.auth.signUp({ email, password, options: { data: u ? { username: u } : {} } });
    if (r.error) throw new Error(friendly(r.error.message));
    return;
  }
  if (!EMAIL_RE.test(email)) {
    // Le serveur ne rend l'e-mail que si le mot de passe est le bon.
    let r = await c.rpc('login_check', { p_login: email, p_password: password });
    if (r.error && /function|schema cache/i.test(r.error.message)) r = await c.rpc('login_email', { p_login: email }); // serveur pas encore à jour
    if (r.error) throw new Error(friendly(r.error.message));
    if (r.data === 'trop') throw new Error('Trop de tentatives. Réessaie dans un quart d\'heure, ou connecte-toi avec ton e-mail.');
    if (!r.data) throw new Error("Nom d'utilisateur ou mot de passe incorrect.");
    email = r.data as string;
  }
  const r = await c.auth.signInWithPassword({ email, password });
  if (r.error) throw new Error(friendly(r.error.message));
}
/** Connexion Google : présente seulement dans les APK qui embarquent le navigateur sécurisé (expo-web-browser). */
export const GOOGLE_REDIRECT = 'holmos://auth-callback';
/** Google activé côté Supabase ? (lu une fois dans les réglages publics d'authentification) */
let googleOn: Promise<boolean> | null = null;
export const googleEnabled = (): Promise<boolean> => googleOn ??= (async () => {
  if (!HAS_BACKEND) return false;
  try { const r = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON } }); const j = await r.json(); return !!j?.external?.google; }
  catch { googleOn = null; return false; }
})();
export const hasGoogle = (): boolean => { try { return !!require('expo').requireOptionalNativeModule('ExpoWebBrowser'); } catch { return false; } };
/** Ouvre la page Google dans un onglet sécurisé, puis échange le code reçu contre une session Holmos. false = annulé. */
export async function signInWithGoogle(): Promise<boolean> {
  const c = await getClient(); if (!c) throw new Error('Service indisponible.');
  if (!hasGoogle()) throw new Error('Installe la dernière version de Holmos pour te connecter avec Google.');
  const WebBrowser = require('expo-web-browser');
  const { data, error } = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: GOOGLE_REDIRECT, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } } });
  if (error || !data?.url) throw new Error(friendly(error?.message ?? 'Connexion Google indisponible.'));
  const res = await WebBrowser.openAuthSessionAsync(data.url, GOOGLE_REDIRECT);
  if (res.type !== 'success' || !res.url) return false;
  const q = new URLSearchParams(res.url.split('?')[1]?.split('#')[0] ?? '');
  const h = new URLSearchParams(res.url.split('#')[1] ?? '');
  const err = q.get('error_description') ?? h.get('error_description');
  if (err) throw new Error(friendly(err));
  const code = q.get('code');
  if (code) { const r = await c.auth.exchangeCodeForSession(code); if (r.error) throw new Error(friendly(r.error.message)); return true; }
  const at = h.get('access_token'), rt = h.get('refresh_token');
  if (at && rt) { const r = await c.auth.setSession({ access_token: at, refresh_token: rt }); if (r.error) throw new Error(friendly(r.error.message)); return true; }
  throw new Error('Réponse de Google incomplète, réessaie.');
}
/** Mot de passe oublié, étape 1 : envoie un code à 6 chiffres par e-mail. */
export async function sendResetCode(email: string) {
  const c = await getClient(); if (!c) throw new Error('Service indisponible.');
  const e = email.trim(); if (!EMAIL_RE.test(e)) throw new Error('Entre une adresse e-mail valide.');
  const r = await c.auth.resetPasswordForEmail(e); if (r.error) throw new Error(friendly(r.error.message));
}
/** Mot de passe oublié, étape 2 : vérifie le code reçu puis enregistre le nouveau mot de passe (l'utilisateur est connecté). */
export async function resetWithCode(email: string, code: string, password: string) {
  const c = await getClient(); if (!c) throw new Error('Service indisponible.');
  if (!/^\d{6,8}$/.test(code.trim())) throw new Error('Entre le code à 6 chiffres reçu par e-mail.');
  if (password.length < 6) throw new Error('Le mot de passe doit faire au moins 6 caractères.');
  const v = await c.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' }); if (v.error) throw new Error(friendly(v.error.message));
  const u = await c.auth.updateUser({ password }); if (u.error) throw new Error(friendly(u.error.message));
}
/** Supprime définitivement le compte et la sauvegarde cloud (fonction SQL delete_my_account), puis déconnecte. */
export async function deleteAccount() {
  const c = await getClient(); if (!c) throw new Error('Service indisponible.');
  if (!isOnline()) throw new Error('Pas de connexion internet. Vérifie ton réseau puis réessaie.');
  const r = await c.rpc('delete_my_account');
  if (r.error) throw new Error(/function|not find|schema cache/i.test(r.error.message) ? `La suppression automatique n'est pas encore disponible. Écris-nous pour supprimer ton compte.` : friendly(r.error.message));
  await c.auth.signOut({ scope: 'local' });
  dirty.clear(); persistDirty(); await AsyncStorage.multiRemove([OWNER, TS, LAST]);
}
/** Déconnecte ce téléphone seulement (les autres appareils restent connectés). Marche aussi hors-ligne. */
export async function signOut() { const c = await getClient(); await c?.auth.signOut({ scope: 'local' }); }
/** Envoie tout de suite ce qui attend. Lève une erreur si quelque chose n'a pas pu partir. */
export async function flushPending() { await loadDirty(); if (dirty.size) await push([...dirty]); if (dirty.size) throw new Error('non envoyé'); }
export async function isSignedIn() { const c = await getClient(); return !!(await c?.auth.getSession())?.data.session; }

/** Les données du téléphone ne partent jamais vers un autre compte que le leur. */
async function claim(uid: string) {
  const o = await AsyncStorage.getItem(OWNER);
  if (o && o !== uid) throw new Error('compte différent');
  if (!o) await AsyncStorage.setItem(OWNER, uid);
}
const localData = async () => Object.fromEntries(await Promise.all(SYNC_KEYS.map(async (k) => [k, JSON.parse((await AsyncStorage.getItem(k)) ?? 'null')])));
/** Juste après une connexion : décide quoi faire, et suspend toute synchro tant que ce n'est pas appliqué. */
export async function planAfterSignIn(): Promise<SyncPlan> {
  const c = await getClient(); const uid = (await c?.auth.getSession())?.data.session?.user.id; if (!c || !uid) throw new Error('non connecté');
  const owner = await AsyncStorage.getItem(OWNER);
  if (owner === uid) return 'sync';
  await AsyncStorage.setItem(OWNER, '?');
  const { data, error } = await c.from('kv').select('key,value'); if (error) throw new Error(error.message);
  return syncPlan(owner, uid, await localData(), Object.fromEntries((data ?? []).map((x: any) => [x.key, x.value])));
}
/** Applique la décision, puis active la sauvegarde automatique (sauf même compte : son réglage est gardé). */
export async function applyPlan(plan: Exclude<SyncPlan, 'ask'>) {
  if (plan === 'sync') { if (JSON.parse((await AsyncStorage.getItem('settings')) ?? 'null')?.cloudBackup) await syncNow(); return; }
  const c = await getClient(); const uid = (await c?.auth.getSession())?.data.session?.user.id; if (!c || !uid) throw new Error('non connecté');
  await loadDirty();
  const { data, error } = plan === 'pull' ? await c.from('kv').select('key,value,updated_at') : { data: [], error: null }; if (error) throw new Error(error.message);
  const ts: Record<string, number> = {};
  for (const x of (data ?? []) as any[]) if (SYNC_KEYS.includes(x.key) && x.value != null) { await AsyncStorage.setItem(x.key, JSON.stringify(x.value)); ts[x.key] = Date.parse(x.updated_at); }
  await AsyncStorage.setItem(TS, JSON.stringify(ts));
  const st = JSON.parse((await AsyncStorage.getItem('settings')) ?? 'null');
  if (st) await AsyncStorage.setItem('settings', JSON.stringify({ ...st, cloudBackup: true }));
  dirty.clear(); (plan === 'pull' ? ['settings'] : SYNC_KEYS).forEach((k) => dirty.add(k)); persistDirty();
  await AsyncStorage.setItem(OWNER, uid);
  reloadListeners.slice().forEach((f) => f());
  await push([...dirty]);
}

const readTs = async (): Promise<Record<string, number>> => JSON.parse((await AsyncStorage.getItem(TS)) ?? '{}');
async function push(keys: string[]) {
  const c = await getClient(); const uidv = (await c?.auth.getUser())?.data.user?.id; if (!c || !uidv) throw new Error('non connecté');
  await claim(uidv);
  const ts = await readTs(); const now = Date.now();
  if (!isOnline()) throw new Error('hors-ligne');
  const rows = await Promise.all(keys.map(async (k) => ({ user_id: uidv, key: k, value: JSON.parse((await AsyncStorage.getItem(k)) ?? 'null'), updated_at: new Date(now).toISOString() })));
  const { error } = await c.from('kv').upsert(rows); if (error) throw new Error(error.message);
  keys.forEach((k) => { ts[k] = now; dirty.delete(k); }); persistDirty(); await AsyncStorage.setItem(TS, JSON.stringify(ts)); markSaved();
}
/** Récupère les clés plus récentes côté cloud, envoie les autres. Retourne le nombre de clés reçues. */
export async function syncNow(): Promise<number> {
  const c = await getClient(); if (!c) throw new Error('Cloud non configuré.');
  await loadDirty();
  const uid = (await c.auth.getSession()).data.session?.user.id; if (!uid) throw new Error('non connecté');
  await claim(uid);
  const { data, error } = await c.from('kv').select('key,value,updated_at'); if (error) throw new Error(error.message);
  const ts = await readTs(); let pulled = 0; const toPush: string[] = [];
  const remote = new Map((data ?? []).map((r: any) => [r.key as string, r]));
  for (const k of SYNC_KEYS) {
    const r: any = remote.get(k), rt = r ? Date.parse(r.updated_at) : 0;
    // Une clé modifiée hors-ligne et jamais envoyée fait foi : on l'envoie au lieu de l'écraser.
    if (r && rt > (ts[k] ?? 0) && !dirty.has(k)) { ts[k] = rt; if (r.value != null) { await AsyncStorage.setItem(k, JSON.stringify(r.value)); pulled++; } } else toPush.push(k);
  }
  await AsyncStorage.setItem(TS, JSON.stringify(ts));
  if (toPush.length) await push(toPush); else markSaved();
  if (pulled) reloadListeners.slice().forEach((f) => f());
  return pulled;
}
/** Sauvegarde automatique : regroupe les écritures locales et pousse après 5 s d'inactivité. */
export function startAutoBackup(enabled: () => boolean) {
  loadDirty();
  const flush = async () => {
    if (!enabled() || !dirty.size || !isOnline()) return;
    const ks = [...dirty]; try { await push(ks); } catch {}
  };
  saveListeners.push((k) => {
    if (!enabled() || !SYNC_KEYS.includes(k)) return;
    dirty.add(k); persistDirty(); if (timer) clearTimeout(timer);
    timer = setTimeout(() => { setTimeout(flush, 0); }, 5000);
  });
  // Retour du réseau (ou relance de l'app) : envoie ce qui attendait, puis récupère ce qui a changé ailleurs.
  const resume = async () => { if (!enabled() || !(await isSignedIn())) return; await loadDirty(); try { await syncNow(); } catch {} };
  onBackOnline(resume); setTimeout(resume, 4000);
}
/** Heure du dernier envoi confirmé, ou null si ce téléphone n'a encore rien envoyé. */
export function useLastSync(): number | null {
  const [t, setT] = useState<number | null>(null);
  useEffect(() => { lastSubs.add(setT); AsyncStorage.getItem(LAST).then((v) => { if (v) setT(+v); }).catch(() => {}); return () => { lastSubs.delete(setT); }; }, []);
  return t;
}
/** Nombre de clés modifiées hors-ligne en attente d'envoi. */
export function usePendingSync(): number {
  const [n, setN] = useState(dirty.size);
  useEffect(() => { const f = () => setN(dirty.size); pendSubs.add(f); loadDirty().then(f); return () => { pendSubs.delete(f); }; }, []);
  return n;
}

async function stored(cl: SupabaseClient): Promise<any | null> {
  try { const u = JSON.parse((await AsyncStorage.getItem((cl.auth as any).storageKey)) ?? 'null')?.user; return u && !u.is_anonymous ? u : null; } catch { return null; }
}
/** Compte connecté, lu sur le téléphone. Hors-ligne avec un jeton expiré, la session enregistrée fait foi : l'utilisateur reste connecté. */
async function readUser(cl: SupabaseClient): Promise<any | null> {
  const r = await cl.auth.getSession();
  let u: any = r.data.session?.user;
  if (!u && r.error) return stored(cl);
  return u && !u.is_anonymous ? u : null;
}
/** undefined = en cours de lecture, null = déconnecté. */
function useCloudUser(): any | null | undefined {
  const [u, setU] = useState<any | null | undefined>(undefined);
  useEffect(() => {
    let on = true, sub: { unsubscribe: () => void } | undefined;
    getClient().then((cl) => {
      if (!on) return;
      if (!cl) { setU(null); return; }
      const read = () => { readUser(cl).then((x) => on && setU(x)).catch(() => on && setU(null)); };
      // La session enregistrée s'affiche tout de suite, sans attendre un éventuel renouvellement en ligne.
      stored(cl).then((x) => { if (on && x) setU((v: any) => v ?? x); }).finally(read);
      // Hors du rappel : getSession y attendrait le verrou d'authentification.
      sub = cl.auth.onAuthStateChange(() => { setTimeout(read, 0); }).data.subscription;
    });
    return () => { on = false; sub?.unsubscribe(); };
  }, []);
  return u;
}
/** Suit l'état de connexion : null = en cours de lecture, false = déconnecté, true = connecté. */
export function useSignedIn(): boolean | null { const u = useCloudUser(); return u === undefined ? null : !!u; }

/** Nom affiché du compte connecté (nom d'utilisateur, sinon début de l'e-mail), ou null. */
export function useAccountName(): string | null {
  const u = useCloudUser();
  return u ? u.user_metadata?.username || String(u.email ?? '').split('@')[0] || 'Compte' : null;
}

/** Infos du compte connecté (e-mail, nom d'utilisateur, date de création), ou null si déconnecté. */
export function useAccountInfo(): { email: string; username: string; since: string } | null {
  const u = useCloudUser();
  return u ? { email: String(u.email ?? ''), username: String(u.user_metadata?.username ?? ''), since: String(u.created_at ?? '') } : null;
}
