import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { useStore } from '../store';
import { hSuccess } from '../haptics';
import { homeAnchor } from '../serreHome';
import { fadeOut, play } from './sounds';
import { useOlosAnchor } from './fluid';
import { useOrbActions } from './OrbContext';
import { getPerch } from './perch';
import { endIntro, saveIntroStats, welcomeOlos } from './intro/gate';
import { BIRTH, END, FADE, REVEAL, SHORT_FROM, makeKit } from './intro/film';
import { Frame, IMAGES, Stage } from './intro/Stage';

/** Au plus long, on attend l'accueil et les images ce temps-là avant de lancer le film quand même. */
const MAX_WAIT = 3000;
/** Garde-fou : quoi qu'il arrive, l'appli s'ouvre au bout de ce temps. */
const GIVE_UP = 16000;
/** Repli : si les premières images du film durent en moyenne plus que ça (ms), le téléphone ne suit pas, on ouvre l'accueil. */
const TOO_SLOW = 45, TRIAL = 30;
/** Taille d'Olos à côté de sa phrase, sur l'accueil (OlosLine). */
const PERCH_SIZE = 100;

/**
 * Intro de Holmos (instants : intro/film.ts ; décor et acteurs : intro/Stage.tsx). Pour qu'elle ne saccade pas :
 * - rien n'est redessiné : des images fixes, déjà en mémoire vidéo, que le téléphone déplace ;
 * - elle ne part qu'une fois ces images chargées et l'accueil construit derrière ;
 * - son horloge n'avance jamais de plus de deux images à la fois : un à-coup la ralentit, il ne fait pas sauter une scène.
 * Un toucher la passe. « Intro rapide » (Préférences) ne joue que la fin.
 */
export function SplashSerre({ onStart, onReveal, onDone }: { onStart: () => void; onReveal: () => void; onDone: () => void }) {
  const { ready, settings } = useStore();
  const over = useRef(false);
  const finish = () => { if (over.current) return; over.current = true; fadeOut('splash'); fadeOut('logo'); onReveal(); endIntro(); onDone(); };
  useEffect(() => { const id = setTimeout(finish, GIVE_UP); return () => clearTimeout(id); }, []);
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 100 }]}>
      {ready ? <Film short={!!settings.quickIntro} onStart={onStart} onReveal={onReveal} onDone={finish} /> : <View style={[StyleSheet.absoluteFill, ss.black]} />}
      <Pressable accessibilityLabel="Passer l'intro" onPress={finish} style={StyleSheet.absoluteFill} />
    </View>);
}

function Film({ short, onStart, onReveal, onDone }: { short: boolean; onStart: () => void; onReveal: () => void; onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const corner = useOlosAnchor();
  const { energize } = useOrbActions();
  const kit = useMemo(makeKit, []);
  const start = short ? SHORT_FROM : 0;
  const t = useSharedValue(start), on = useSharedValue(false), slow = useSharedValue(false);
  const seen = useSharedValue({ frames: 0, ms: 0, slow: 0, worst: 0, wait: 0, skipped: false, ph: [{ slow: 0, worst: 0 }, { slow: 0, worst: 0 }, { slow: 0, worst: 0 }, { slow: 0, worst: 0 }] });
  // la cloche du film est posée là où l'accueil la montre ; Olos finit là où l'accueil l'attend
  const place = (): Frame => { const p = getPerch(); return { W, H, top: homeAnchor.y ?? H * 0.13, ...(p ? { x: p.cx, y: p.cy - 8 + PERCH_SIZE * 0.11, size: PERCH_SIZE } : { x: corner.cx, y: corner.cy + corner.size * 0.11, size: corner.size }) }; };
  const frame = useSharedValue<Frame>(place());
  const [top, setTop] = useState(() => place().top);
  const loaded = useRef(0);

  // départ : images chargées, accueil mesuré, et le fil JavaScript a rendu trois images à l'heure de suite (il a fini de construire)
  useEffect(() => {
    let id = 0, calm = 0, at = top, last = performance.now(); const from = last;
    const wait = (now: number) => {
      calm = now - last < 40 ? calm + 1 : 0; last = now;
      const g = place(), late = now - from > MAX_WAIT;
      if (g.top !== at) { at = g.top; calm = 0; setTop(at); } // la scène se recale sous le noir, puis on attend qu'elle soit dessinée
      else if ((homeAnchor.y != null && loaded.current >= IMAGES.length && calm >= 3) || (late && calm >= 1)) {
        frame.value = g; seen.value = { ...seen.value, wait: now - from }; onStart(); on.value = true; return;
      }
      id = requestAnimationFrame(wait);
    };
    id = requestAnimationFrame(wait);
    return () => cancelAnimationFrame(id);
  }, []);
  useFrameCallback((f) => {
    'worklet';
    if (!on.value || slow.value || t.value >= END) return;
    const dt = f.timeSincePreviousFrame ?? 16;
    if (t.value > start) { // la toute première image compte encore l'attente
      const s = seen.value;
      const q = t.value, n = q < 3.2 ? 0 : q < BIRTH ? 1 : q < 7 ? 2 : 3, ph = s.ph!.map((x, i) => (i === n ? { slow: x.slow + (dt > 34 ? 1 : 0), worst: Math.max(x.worst, dt) } : x));
      seen.value = { ...s, frames: s.frames + 1, ms: s.ms + dt, slow: s.slow + (dt > 34 ? 1 : 0), worst: Math.max(s.worst, dt), ph };
      if (s.frames === TRIAL && s.ms / TRIAL > TOO_SLOW && !short) { seen.value = { ...s, skipped: true }; slow.value = true; return; }
    }
    t.value = Math.min(END, t.value + Math.min(34, dt) / 1000);
  });
  // Olos a pu se percher pendant le film ; au premier lancement, il va sur la page de bienvenue
  const settle = () => { frame.value = place(); welcomeOlos.measure?.((x, y, w) => { frame.value = { ...place(), x: x + w / 2, y: y + w * 0.61, size: w }; }); };
  const reveal = () => { endIntro(); energize(); onReveal(); };
  const done = () => { saveIntroStats(seen.value); hSuccess(); onDone(); };
  // le son de lancement suit tout le film (9 s) : il part avec le cristal
  useAnimatedReaction(() => t.value > 0.1, (now, was) => { if (now && !was && !short) runOnJS(play)('splash'); });
  useAnimatedReaction(() => t.value > 7.55, (now, was) => { if (now && !was) runOnJS(settle)(); });
  useAnimatedReaction(() => t.value > REVEAL, (now, was) => { if (now && !was) runOnJS(reveal)(); });
  useAnimatedReaction(() => t.value >= END || slow.value, (now, was) => { if (now && !was) runOnJS(done)(); });

  const root = useAnimatedStyle(() => ({ opacity: 1 - Math.max(0, Math.min(1, (t.value - FADE) / (END - FADE))) }));
  const dark = useAnimatedStyle(() => ({ opacity: on.value ? 1 - Math.max(0, Math.min(1, (t.value - start) / 0.35)) : 1 }));
  return (
    <Animated.View pointerEvents="none" needsOffscreenAlphaCompositing style={[StyleSheet.absoluteFill, ss.black, { overflow: 'hidden' }, root]}>
      <Stage t={t} on={on} kit={kit} W={W} H={H} top={top} frame={frame} />
      {/* le noir du départ ; dessous, chaque image est posée une fois pour être déjà en mémoire vidéo quand le film part */}
      <Animated.View style={[StyleSheet.absoluteFill, dark]}>
        {IMAGES.map((src, i) => <Image key={i} source={src} fadeDuration={0} resizeMethod="scale" onLoad={() => { loaded.current += 1; }} style={ss.warm} />)}
        <View style={[StyleSheet.absoluteFill, ss.black]} />
      </Animated.View>
    </Animated.View>);
}
const ss = StyleSheet.create({ black: { backgroundColor: '#020203' }, warm: { position: 'absolute', left: 0, top: 0, width: 8, height: 8 } });
