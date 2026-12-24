import { useEffect } from 'react';
import { AppState } from 'react-native';
import { createAudioPlayer } from 'expo-audio';
import { useStore } from '../store';
import { useIntroDone } from './intro/gate';

/**
 * Ambiance de fond « nuit dans la jungle » (nappes chaudes, pluie légère, petits oiseaux), 2 min bouclées sans coupure audible.
 * Éteinte par défaut (réglage Profil > Préférences). Le mode audio de sounds.ts est « mixWithOthers » : elle ne coupe ni ne baisse
 * YouTube Music, et les alarmes de repos passent par-dessus. Elle s'arrête quand l'app quitte le premier plan et rien n'est chargé pendant l'intro.
 * Fichier : assets/sounds/ambiance-nuit.mp3 (généré par synthèse, voir docs/AMBIANCE.md).
 */
let player: ReturnType<typeof createAudioPlayer> | null = null;
/** Le curseur (0 à 1) règle jusqu'à la moitié du volume du fichier ; départ à 0,25, soit 12 dB sous la première version, jugée trop forte. */
export const DEFAULT_AMBIANCE = 0.25;
const level = (v?: number) => 0.5 * (v ?? DEFAULT_AMBIANCE);
let vol = level();
function start() {
  try {
    if (!player) { player = createAudioPlayer(require('../../assets/sounds/ambiance-nuit.mp3')); player.loop = true; }
    player.volume = vol;
    player.play();
  } catch {}
}
const launchedAt = Date.now();
function stop() { try { player?.pause(); } catch {} }

export function Ambiance() {
  const { settings } = useStore();
  const introDone = useIntroDone();
  const on = !!settings.ambiance && introDone;
  vol = level(settings.ambianceVolume);
  useEffect(() => { try { if (player) player.volume = vol; } catch {} }, [settings.ambianceVolume]);
  useEffect(() => {
    if (!on) { stop(); return; }
    // le son de lancement finit de résonner après l'intro : l'ambiance entre 3 s plus tard (tout de suite si on l'allume depuis Profil)
    const wait = Date.now() - launchedAt < 15000 ? 3000 : 0;
    let h: ReturnType<typeof setTimeout> | undefined;
    if (AppState.currentState === 'active') h = setTimeout(start, wait);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') start(); else stop(); });
    return () => { if (h) clearTimeout(h); sub.remove(); stop(); };
  }, [on]);
  return null;
}
