import { useEffect, useState } from 'react';
import { HAS_BACKEND, SUPABASE_URL } from '../config';

/**
 * État du réseau, sans module natif (fonctionne par mise à jour OTA) : une petite requête de sondage,
 * relancée quand l'app revient au premier plan, périodiquement, et dès qu'un appel réseau échoue.
 */
const PROBE_URL = HAS_BACKEND ? `${SUPABASE_URL}/auth/v1/health` : 'https://www.gstatic.com/generate_204';
export class OfflineError extends Error {
  offline = true;
  constructor(m = "Pas de réseau pour l'instant. Le reste de Holmos fonctionne hors-ligne.") { super(m); }
}
export const isOfflineError = (e: any) => !!e && (e.offline === true || /network request failed|failed to fetch|network error|timeout|aborted/i.test(String(e.message ?? e)));

let online = true;
let started = false;
const subs = new Set<(o: boolean) => void>();
const upSubs = new Set<() => void>();
const set = (o: boolean) => { if (o === online) return; online = o; subs.forEach((f) => f(o)); if (o) upSubs.forEach((f) => f()); };
export const isOnline = () => online;

/** fetch avec délai maximal : un réseau « fantôme » ne bloque plus l'écran. */
export async function fetchT(url: string, init: RequestInit = {}, ms = 12000): Promise<Response> {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { ...init, signal: ctl.signal }); }
  catch (e: any) { reportNetworkFailure(); throw new OfflineError(); }
  finally { clearTimeout(t); }
}
let probing: Promise<boolean> | null = null;
export function probe(): Promise<boolean> {
  probing ??= (async () => {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
    try { await fetch(PROBE_URL, { method: 'GET', signal: ctl.signal, headers: { 'cache-control': 'no-cache' } }); set(true); }
    catch { set(false); }
    finally { clearTimeout(t); probing = null; }
    return online;
  })();
  return probing;
}
/** À appeler quand un appel réseau vient d'échouer : vérifie vite l'état réel. */
export function reportNetworkFailure() { probe(); }
/** Exécute `f` à chaque retour du réseau. */
export function onBackOnline(f: () => void) { upSubs.add(f); return () => { upSubs.delete(f); }; }

export function startNetMonitor() {
  if (started) return; started = true;
  probe();
  // Chargé à la demande : garde ce module testable hors React Native.
  const { AppState } = require('react-native');
  AppState.addEventListener('change', (s: string) => { if (s === 'active') probe(); });
  const tick = () => { probe().finally(() => setTimeout(tick, online ? 60000 : 15000)); };
  setTimeout(tick, 15000);
}
export function useOnline(): boolean {
  const [o, setO] = useState(online);
  useEffect(() => { subs.add(setO); setO(online); return () => { subs.delete(setO); }; }, []);
  return o;
}
