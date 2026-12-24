import { useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * Musique pendant la séance.
 * - Avec le module natif « HolmosMedia » (nouvelle version de l'app) : titre, artiste, pochette du morceau en cours
 *   et lecture / pause / suivant / précédent, quel que soit le lecteur (YouTube Music, Spotify, Deezer…).
 * - Sans lui (ancienne version installée) : bouton qui ouvre l'appli de musique choisie.
 */
type Native = {
  hasAccess(): boolean; openAccessSettings(): void; isMusicActive(): boolean;
  nowPlaying(): { title?: string; artist?: string; app?: string; playing?: boolean; positionMs?: number; durationMs?: number; artwork?: string };
  /** Absents des APK plus anciens. */
  queue?(): Partial<MusicQueue>; playQueueItem?(id: string): boolean; playSearch?(q: string): boolean;
  command(a: 'play' | 'pause' | 'toggle' | 'next' | 'previous'): boolean;
};
const N = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('HolmosMedia') : null;

export const musicNative = !!N;
export type MusicId = 'youtube' | 'spotify' | 'deezer' | 'apple';
/** Liens qui ouvrent vraiment l'appli installée (les liens https sont redirigés vers l'appli par Android). */
export const MUSIC_APPS: { id: MusicId; name: string; urls: string[]; pkg: string }[] = [
  { id: 'youtube', name: 'YouTube Music', urls: ['https://music.youtube.com/', 'vnd.youtube.music://'], pkg: 'com.google.android.apps.youtube.music' },
  { id: 'spotify', name: 'Spotify', urls: ['spotify:', 'https://open.spotify.com/'], pkg: 'com.spotify.music' },
  { id: 'deezer', name: 'Deezer', urls: ['deezer://www.deezer.com', 'https://www.deezer.com/'], pkg: 'deezer.android.app' },
  { id: 'apple', name: 'Apple Music', urls: ['music://', 'https://music.apple.com/'], pkg: 'com.apple.android.music' },
];
export const appName = (pkg?: string) => MUSIC_APPS.find((m) => m.pkg === pkg)?.name ?? (pkg ? 'Lecteur' : '');

export async function openMusicApp(id: MusicId) {
  const m = MUSIC_APPS.find((x) => x.id === id) ?? MUSIC_APPS[0];
  for (const u of m.urls) { try { await Linking.openURL(u); return true; } catch {} }
  return false;
}
export const musicCommand = (a: 'toggle' | 'next' | 'previous' | 'play' | 'pause') => { try { N?.command(a); } catch {} };
export const openMusicAccess = () => { try { N?.openAccessSettings(); } catch {} };

export interface NowPlaying { title?: string; artist?: string; app?: string; playing?: boolean; positionMs?: number; durationMs?: number; artwork?: string }

/** Morceau en cours, relu chaque seconde tant que l'écran est ouvert. */
export function useNowPlaying(active = true) {
  const [np, setNp] = useState<NowPlaying>({});
  const [access, setAccess] = useState(false);
  useEffect(() => {
    if (!N || !active) return;
    const read = () => {
      try {
        const a = N.hasAccess(); setAccess(a);
        const x = N.nowPlaying() ?? {};
        const n = a ? x : { playing: N.isMusicActive() };
        // Entre deux titres, le lecteur annonce « lecture » sans titre pendant un instant : on garde l'affichage précédent.
        setNp((p) => { const k = a && n.playing && !n.title && p.title ? { ...n, title: p.title, artist: p.artist, artwork: p.artwork, app: p.app ?? n.app } : n; return JSON.stringify(p) === JSON.stringify(k) ? p : k; });   // pas de re-rendu si rien n'a changé
      } catch {}
    };
    read();
    const t = setInterval(read, 1000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && read());
    return () => { clearInterval(t); sub.remove(); };
  }, [active]);
  return { np, access, native: !!N };
}

export interface QueueTrack { id: string; title: string; artist?: string; artwork?: string }
/** Titres à venir et ce que le lecteur déclare accepter ; rien n'est garanti d'une appli à l'autre. */
export interface MusicQueue { app?: string; canSkip: boolean; canSearch: boolean; items: QueueTrack[] }
const NO_QUEUE: MusicQueue = { canSkip: false, canSearch: false, items: [] };
/** Le panneau musique a besoin de l'APK qui sait lire la file du lecteur. */
export const musicPanel = typeof N?.queue === 'function';
export const readQueue = (): MusicQueue => { try { return { ...NO_QUEUE, ...(N?.queue?.() ?? {}) }; } catch { return NO_QUEUE; } };
export const playQueueItem = (id: string) => { try { return !!N?.playQueueItem?.(id); } catch { return false; } };
export const playSearch = (q: string) => { try { return !!N?.playSearch?.(q); } catch { return false; } };
