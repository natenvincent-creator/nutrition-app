import React from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import * as Updates from 'expo-updates';
import { c, font } from './ui';

/**
 * Mises à jour : on cherche une version à l'ouverture ET à chaque retour dans l'appli
 * (Android garde l'appli en mémoire : sans ça, « fermer/rouvrir » ne vérifiait jamais rien).
 * Quand une version est téléchargée, un bandeau propose de redémarrer tout de suite.
 */
type State = 'idle' | 'checking' | 'downloading' | 'ready' | 'uptodate' | 'error' | 'off';
let state: State = Updates.isEnabled ? 'idle' : 'off';
let detail = '';
const subs = new Set<() => void>();
const set = (s: State, d = '') => { state = s; detail = d; subs.forEach((f) => f()); };

export async function checkForUpdate(): Promise<void> {
  if (__DEV__ || !Updates.isEnabled) return set('off', 'Mises à jour désactivées (mode développement)');
  if (state === 'checking' || state === 'downloading') return;
  try {
    set('checking');
    const r = await Updates.checkForUpdateAsync();
    if (!r.isAvailable) return set('uptodate');
    set('downloading');
    await Updates.fetchUpdateAsync();
    set('ready');
  } catch (e: any) {
    set('error', String(e?.message ?? e));
  }
}

export function useUpdateState() {
  const [, force] = React.useReducer((x: number) => x + 1, 0);
  React.useEffect(() => { subs.add(force); return () => { subs.delete(force); }; }, []);
  return { state, detail };
}

export function useAutoUpdate() {
  React.useEffect(() => {
    checkForUpdate();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') checkForUpdate(); });
    return () => sub.remove();
  }, []);
}

/** Bandeau « Nouvelle version prête » en bas de l'écran. */
export function UpdateBanner() {
  const { state: s } = useUpdateState();
  if (s !== 'ready') return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 96, zIndex: 999 }}>
      <Pressable onPress={() => Updates.reloadAsync()} style={{ padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.accentSoft, backgroundColor: 'rgba(20,14,40,0.96)', alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontFamily: font.semi, fontSize: 14 }}>Nouvelle version prête · toucher pour redémarrer</Text>
      </Pressable>
    </View>);
}

/** Ligne d'état sous le numéro de version : quelle version tourne, et où en est la recherche. Un échec se voit aussi. */
export function updateLine(s: State): string {
  if (s === 'checking') return 'Recherche d\'une mise à jour…';
  if (s === 'downloading') return 'Téléchargement de la mise à jour, garde l\'app ouverte…';
  if (s === 'ready') return 'Mise à jour prête, il reste à redémarrer.';
  if (s === 'error') return 'Vérification impossible. Regarde ta connexion, puis réessaie.';
  const d = Updates.isEmbeddedLaunch ? null : Updates.createdAt;
  const v = d ? `Version du ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : 'Version d\'origine de l\'installation';
  return s === 'uptodate' ? `${v}, à jour` : v;
}

/** Texte de diagnostic pour la page Profil. */
export function updateSummary(): string {
  const id = Updates.updateId ? Updates.updateId.slice(0, 8) : 'intégrée (APK)';
  const when = Updates.createdAt ? ` · publiée le ${Updates.createdAt.toLocaleString('fr-FR')}` : '';
  return `Version : ${id}${when}\nCanal : ${Updates.channel ?? '—'} · compatibilité : ${Updates.runtimeVersion ?? '—'}`;
}
export const STATE_LABEL: Record<State, string> = {
  idle: '', checking: 'Recherche…', downloading: 'Téléchargement…', ready: 'Nouvelle version prête : redémarre l\'appli.',
  uptodate: 'Tu as la dernière version.', error: 'Échec de la vérification (connexion ?)', off: 'Mises à jour désactivées.',
};
