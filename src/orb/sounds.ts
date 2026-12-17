import { createAudioPlayer } from 'expo-audio';
const src = {
  tap: require('../../assets/sounds/tap.wav'), ok: require('../../assets/sounds/ok.wav'), warn: require('../../assets/sounds/warn.wav'),
  absorb: require('../../assets/sounds/absorb.wav'), scan: require('../../assets/sounds/scan.wav'), alarm: require('../../assets/sounds/alarm.wav'),
};
export type SoundName = keyof typeof src;
const cache: Partial<Record<SoundName, ReturnType<typeof createAudioPlayer>>> = {};
export let soundsOn = true;
export const setSoundsOn = (v: boolean) => { soundsOn = v; };
/** Sons doux d'Olos ; silencieux en cas d'échec (jamais bloquant). */
export function play(n: SoundName, force = false) {
  if (!soundsOn && !force) return;
  try {
    const p = cache[n] ?? (cache[n] = createAudioPlayer(src[n]));
    p.seekTo(0); p.play();
  } catch {}
}
