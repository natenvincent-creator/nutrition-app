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
/** Le curseur (0 à 1) suit une courbe carrée : le bas de course est presque imperceptible (0,05 = environ -58 dB), le départ 0,5 vaut l'ancien 0,25. */
export const DEFAULT_AMBIANCE = 0.5;
const level = (v?: number) => 0.5 * (v ?? DEFAULT_AMBIANCE) ** 2;
let vol = level();
let ramp: ReturnType<typeof setInterval> | undefined;
let cur = 0;
/** Fondu du volume vers `to` en `ms`, puis `done`. */
function fadeTo(to: number, ms: number, done?: () => void) {
  if (ramp) clearInterval(ramp);
  const from = cur, t0 = Date.now();
  ramp = setInterval(() => {
    const k = Math.min(1, (Date.now() - t0) / ms);
    cur = from + (to - from) * k;
    try { if (player) player.volume = cur; } catch {}
    if (k >= 1) { clearInterval(ramp); ramp = undefined; done?.(); }
  }, 50);
}
function start() {
  try {
    if (!player) { player = createAudioPlayer(require('../../assets/sounds/ambiance-nuit.mp3')); player.loop = true; }
    cur = 0; player.volume = 0;
    player.play();
    fadeTo(vol, 4000);
  } catch {}
}
const launchedAt = Date.now();
function stop() {
  if (!player) return;
  fadeTo(0, 700, () => { try { player?.pause(); } catch {} });
  // si l'app est gelée en arrière-plan avant la fin du fondu, on coupe quand même
  setTimeout(() => { try { if (cur === 0 || !ramp) player?.pause(); } catch {} }, 900);
}

export function Ambiance() {
  const { settings } = useStore();
  const introDone = useIntroDone();
  const on = !!settings.ambiance && introDone;
  vol = level(settings.ambianceVolume);
  useEffect(() => { if (!ramp && player) { cur = vol; try { player.volume = vol; } catch {} } else if (ramp) fadeTo(vol, 400); }, [settings.ambianceVolume]);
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
