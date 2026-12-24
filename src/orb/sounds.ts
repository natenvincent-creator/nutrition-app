import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
// Les sons d'Olos se superposent à la musique de fond (YouTube Music, Spotify…) sans la couper ni baisser son volume.
setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
const src = {
  tap: require('../../assets/sounds/tap.wav'), tab: require('../../assets/sounds/tab.wav'),
  ok: require('../../assets/sounds/ok.wav'),
  warn: require('../../assets/sounds/warn.wav'),
  absorb: require('../../assets/sounds/absorb.wav'),
  scan: require('../../assets/sounds/scan.wav'),
  alarm: require('../../assets/sounds/alarm.wav'),
  error: require('../../assets/sounds/error.wav'),
  logo: require('../../assets/sounds/logo.wav'),
  splash: require('../../assets/sounds/splash.wav'),

  water: require('../../assets/sounds/water.wav'),
  meal: require('../../assets/sounds/meal.wav'),
  set: require('../../assets/sounds/set.wav'),
  start: require('../../assets/sounds/start.wav'),
  pr: require('../../assets/sounds/pr.wav'),
  badge: require('../../assets/sounds/badge.wav'),
  streak: require('../../assets/sounds/streak.wav'),
  goal: require('../../assets/sounds/goal.wav'),
  proud: require('../../assets/sounds/proud.wav'), speak: require('../../assets/sounds/speak.wav'), think: require('../../assets/sounds/think.wav'),
  inhale: require('../../assets/sounds/inhale.wav'), exhale: require('../../assets/sounds/exhale.wav'),
};
export type SoundName = keyof typeof src;
const cache: Partial<Record<SoundName, ReturnType<typeof createAudioPlayer>>> = {};
export let soundsOn = true;
export const setSoundsOn = (v: boolean) => { soundsOn = v; };
/** Identité sonore d'Olos : style « Éclat » : pulsation grave, souffle organique, crépitements d'instrument, notes tenues vibrantes (aucune cloche). Régénérer : python3 scripts/gen-sounds.py assets/sounds */
/** Sons doux d'Olos ; silencieux en cas d'échec (jamais bloquant). */
export function play(n: SoundName, force = false) {
  if (!soundsOn && !force) return;
  try {
    const p = cache[n] ?? (cache[n] = createAudioPlayer(src[n]));
    p.seekTo(0); p.play();
  } catch {}
}
/** Coupe un son en cours (pause de la respiration guidée). */
export function hush(...names: SoundName[]) { names.forEach((n) => { try { cache[n]?.pause(); } catch {} }); }
/** Coupe un son en fondu (ex. le son de l'intro quand on la passe). */
export function fadeOut(n: SoundName, ms = 350) {
  const p = cache[n]; if (!p) return;
  const from = p.volume ?? 1, t0 = Date.now();
  const h = setInterval(() => {
    const k = Math.min(1, (Date.now() - t0) / ms);
    try { p.volume = from * (1 - k); if (k >= 1) { p.pause(); p.volume = from; } } catch {}
    if (k >= 1) clearInterval(h);
  }, 30);
}
