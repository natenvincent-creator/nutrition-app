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
const VOLUME = 0.5;
function start() {
  try {
    if (!player) { player = createAudioPlayer(require('../../assets/sounds/ambiance-nuit.mp3')); player.loop = true; player.volume = VOLUME; }
    player.play();
  } catch {}
}
function stop() { try { player?.pause(); } catch {} }

export function Ambiance() {
  const { settings } = useStore();
  const introDone = useIntroDone();
  const on = !!settings.ambiance && introDone;
  useEffect(() => {
    if (!on) { stop(); return; }
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') start(); else stop(); });
    return () => { sub.remove(); stop(); };
  }, [on]);
  return null;
}
