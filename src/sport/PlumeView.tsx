import React, { useContext, useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { Canvas, Image as SkiaImage, SkImage, Skia, loadData } from '@shopify/react-native-skia';
import { Easing, SharedValue, cancelAnimation, useDerivedValue, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { CELL, PAD, PlumeAnim } from './plumeMap';
import { perf } from '../perf';

/** Rythme par défaut d'une répétition, en secondes : retour contrôlé, pause en position de départ, effort. */
const TEMPO: number[] = [2, 0.5, 1];
/** Contraction tenue à la fin de l'effort, en secondes. */
const HOLD = 0.6;

/** Horloge d'une répétition, en secondes : tout ce qui suit le geste (mannequin, barres de rythme) se cale dessus. */
export interface RepClock { t: SharedValue<number>; parts: number[] }
export function useRepClock(parts: number[] | undefined, running: boolean, speed = 1): RepClock {
  const p = parts ?? TEMPO, total = p.reduce((a, b) => a + b, 0) + HOLD, t = useSharedValue(0);
  useEffect(() => {
    if (!running) { cancelAnimation(t); return; }
    const run = (from: number) => withTiming(total, { duration: ((total - from) * 1000) / speed, easing: Easing.linear });
    const from = Math.min(t.value, total);
    // reprise après une pause : on finit la répétition en cours, puis la boucle repart de zéro
    t.value = from > 0 ? withSequence(run(from), withTiming(0, { duration: 0 }), withRepeat(run(0), -1)) : withRepeat(run(0), -1);
    return () => cancelAnimation(t);
  }, [running, speed, total, t]);
  return { t, parts: p };
}
/** Avancement du geste à l'instant t : 0 au départ, 1 à la contraction. */
export function repPose(t: number, parts: number[]): number {
  'worklet';
  const [back, rest, effort] = parts;
  if (t < back) return 1 - t / back;
  if (t < back + rest) return 0;
  return Math.min(1, (t - back - rest) / effort);
}

/** Lit les images une à une, par petits paquets, pour ne pas bloquer l'interface. */
function useFrames(source: number): SkImage[] | null {
  const [frames, setFrames] = useState<SkImage[] | null>(null);
  useEffect(() => {
    let dead = false, timer: ReturnType<typeof setTimeout> | undefined;
    const out: SkImage[] = [];
    const every = perf.low ? 2 : 1; // mode économe : une pose sur deux (moitié de mémoire et de décodage)
    let seen = 0;
    loadData(source, (data) => Skia.AnimatedImage.MakeAnimatedImageFromEncoded(data)).then((film) => {
      if (!film || dead) return;
      const n = film.getFrameCount();
      const step = () => {
        if (dead) return;
        for (let i = 0; i < 2 && seen < n; i++) {
          if (seen % every === 0 || seen === n - 1) {
            const f = film.getCurrentFrame();
            if (f) out.push(f);
            else { seen = n; break; }
          }
          seen += 1;
          film.decodeNextFrame();
        }
        if (seen < n) timer = setTimeout(step, perf.low ? 8 : 0);
        else setFrames(out);
      };
      step();
    }).catch(() => { /* fichier illisible : l'image fixe reste affichée */ });
    return () => { dead = true; if (timer) clearTimeout(timer); setFrames(null); };
  }, [source]);
  return frames;
}

/** Image fixe : la case de l'exercice, découpée dans sa planche de quatre. */
export function PlumeStill({ anim, size }: { anim: PlumeAnim; size: number }) {
  const k = size / CELL, step = CELL + 2 * PAD, side = 2 * step * k;
  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }}>
      <Image source={anim.sheet} fadeDuration={0} style={{ position: 'absolute', width: side, height: side, left: -((anim.cell % 2) * step + PAD) * k, top: -(Math.floor(anim.cell / 2) * step + PAD) * k }} />
    </View>);
}

/**
 * Mannequin à la plume, animé. Les poses vont du départ à la contraction ; le retour rejoue les mêmes poses en sens inverse,
 * plus lentement. Une seule pose à la fois : un fondu entre deux poses dédoublait les bras et le matériel. L'image fixe reste affichée tant que les poses ne sont pas prêtes.
 */
export function PlumeView({ anim, size, speed = 1, paused, clock }: { anim: PlumeAnim; size: number; speed?: number; paused?: boolean; clock?: RepClock }) {
  const frames = useFrames(anim.film);
  const nav = useContext(NavigationContext);
  const [shown, setShown] = useState(() => nav?.isFocused() ?? true);
  useEffect(() => { if (!nav) return; const a = nav.addListener('focus', () => setShown(true)), b = nav.addListener('blur', () => setShown(false)); return () => { a(); b(); }; }, [nav]);
  const own = useRepClock(undefined, !clock && !paused && shown && !!frames, speed);
  const { t, parts } = clock ?? own;
  const last = (frames?.length ?? 1) - 1;
  const q = useDerivedValue(() => repPose(t.value, parts), [t, parts]);
  const pose = useDerivedValue(() => (frames ? frames[Math.round(q.value * last)] : null), [frames, last, q]);
  if (!frames) return <PlumeStill anim={anim} size={size} />;
  return (
    <View pointerEvents="none">
      <Canvas style={{ width: size, height: size }}>
        <SkiaImage image={pose} x={0} y={0} width={size} height={size} fit="contain" />
      </Canvas>
    </View>);
}
