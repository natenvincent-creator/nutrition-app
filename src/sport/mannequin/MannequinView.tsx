import React, { useContext, useEffect, useMemo, useState } from 'react';
import { NavigationContext } from '@react-navigation/native';
import { BlurMask, Canvas, Group, LinearGradient, Oval, Path, SkPath, Skia, usePathInterpolation, vec } from '@shopify/react-native-skia';
import { Easing, SharedValue, cancelAnimation, useDerivedValue, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Anim, KEY_T, REP_S, Sex, shapes, sidesOf } from './engine';
import { GEAR } from './svg';

/**
 * Mannequin animé (Skia, thread UI) : chaque forme est interpolée entre 5 images clés.
 * Sert aux grandes vues (fiche, séance en direct, carte mise en avant) ; les vignettes fixes
 * sont des PNG pré-rendus (scripts/raster-figures.mjs).
 */
const mk = (d: string) => Skia.Path.MakeFromSVGString(d || 'M0 0') ?? Skia.Path.Make();
const REP_MS = REP_S * 1000;

function IPath({ p, frames, ...paint }: { p: SharedValue<number>; frames: SkPath[] } & Record<string, any>) {
  const ok = frames.every((f) => frames[0].isInterpolatable(f));
  const path = usePathInterpolation(p, KEY_T, ok ? frames : frames.map(() => frames[0]));
  return <Path path={path} {...paint} />;
}

export function MannequinView({ anim, sex, size, accent, paused, speed = 1 }: { anim: Anim; sex: Sex; size: number; accent: string; paused?: boolean; speed?: number }) {
  const F = useMemo(() => {
    const sides = sidesOf(anim, sex), S = KEY_T.map((t) => shapes(anim, t, sides));
    const col = (get: (i: number) => string) => KEY_T.map((_, i) => mk(get(i)));
    const body = col((i) => S[i].near.join('') + S[i].arm.join(''));
    const far = S[0].far.length ? col((i) => S[i].far.join('')) : null;
    const gear = S[0].gear.map((g, gi) => ({ kind: g.kind, front: !!g.front, d: col((i) => S[i].gear[gi].d), d2: g.d2 != null ? col((i) => S[i].gear[gi].d2 ?? '') : null, d3: g.d3 != null ? col((i) => S[i].gear[gi].d3 ?? '') : null }));
    return { body, far, mus: col((i) => S[i].mus), detail: col((i) => S[i].detail), gear };
  }, [anim, sex]);

  const p = useSharedValue(0);
  // page cachée (une autre page par-dessus, autre onglet) : l'animation s'arrête, elle redessinait le canevas pour rien
  const nav = useContext(NavigationContext);
  const [shown, setShown] = useState(() => nav?.isFocused() ?? true);
  useEffect(() => { if (!nav) return; const a = nav.addListener('focus', () => setShown(true)), b = nav.addListener('blur', () => setShown(false)); return () => { a(); b(); }; }, [nav]);
  paused = paused || !shown;
  useEffect(() => {
    if (paused) { cancelAnimation(p); p.value = withTiming(0, { duration: 300 }); return; }
    const e = Easing.inOut(Easing.cubic), rep = REP_MS / speed, up = rep * 0.4, hold = rep * 0.1;
    p.value = withRepeat(withSequence(withTiming(1, { duration: up, easing: e }), withTiming(1, { duration: hold }), withTiming(0, { duration: up, easing: e }), withTiming(0, { duration: hold })), -1);
    return () => cancelAnimation(p);
  }, [paused, speed, p]);
  const pulse = useDerivedValue(() => 0.55 + 0.45 * p.value);
  const haloOp = useDerivedValue(() => 0.55 * (0.55 + 0.45 * p.value));
  const k = size / 100;

  const gearEl = (front: boolean) => F.gear.map((g, i) => {
    if (g.front !== front) return null;
    const K = `${front ? 'f' : 'b'}${i}`;
    switch (g.kind) {
      case 'bench': return <Group key={K}><IPath p={p} frames={g.d} color="#1E2029" /><IPath p={p} frames={g.d} color={GEAR} style="stroke" strokeWidth={0.8} />{g.d2 ? <IPath p={p} frames={g.d2} color={GEAR} style="stroke" strokeWidth={1.3} strokeCap="round" /> : null}</Group>;
      case 'bar': return <IPath key={K} p={p} frames={g.d} color={GEAR} style="stroke" strokeWidth={1.6} strokeCap="round" />;
      case 'band': return <IPath key={K} p={p} frames={g.d} color="#8FD9B6" opacity={0.8} style="stroke" strokeWidth={1.1} strokeCap="round" />;
      case 'post': return <Group key={K}><IPath p={p} frames={g.d} color="#2A2D38" style="stroke" strokeWidth={3.2} strokeCap="round" /><IPath p={p} frames={g.d} color={GEAR} opacity={0.5} style="stroke" strokeWidth={0.5} /></Group>;
      case 'pad': return <Group key={K}><IPath p={p} frames={g.d} color="#1E2029" /><IPath p={p} frames={g.d} color={GEAR} style="stroke" strokeWidth={0.8} /></Group>;
      case 'cable': return <Group key={K}><IPath p={p} frames={g.d} color={GEAR} opacity={0.8} style="stroke" strokeWidth={0.6} strokeCap="round" />{g.d2 ? <><IPath p={p} frames={g.d2} color="#1E2029" /><IPath p={p} frames={g.d2} color={GEAR} style="stroke" strokeWidth={0.9} /></> : null}</Group>;
      case 'rope': return <Group key={K}><IPath p={p} frames={g.d} color={GEAR} opacity={0.8} style="stroke" strokeWidth={0.6} />{g.d3 ? <IPath p={p} frames={g.d3} color="#B9A98C" style="stroke" strokeWidth={1.2} strokeCap="round" /> : null}{g.d2 ? <IPath p={p} frames={g.d2} color={GEAR} style="stroke" strokeWidth={0.9} /> : null}</Group>;
      case 'lever': return <Group key={K}><IPath p={p} frames={g.d} color={GEAR} style="stroke" strokeWidth={1.8} strokeCap="round" />{g.d2 ? <IPath p={p} frames={g.d2} color={GEAR} style="stroke" strokeWidth={0.8} /> : null}{g.d3 ? <IPath p={p} frames={g.d3} color="#2C2F3B" /> : null}</Group>;
      case 'plate': case 'ez': return <Group key={K}><IPath p={p} frames={g.d} color="#1A1C24" /><IPath p={p} frames={g.d} color={GEAR} style="stroke" strokeWidth={1.1} />{g.d2 ? <IPath p={p} frames={g.d2} color={GEAR} opacity={0.45} style="stroke" strokeWidth={0.6} /> : null}{g.d3 ? <IPath p={p} frames={g.d3} color={GEAR} style={g.kind === 'ez' ? 'stroke' : 'fill'} strokeWidth={0.9} /> : null}</Group>;
      default: return <Group key={K}><IPath p={p} frames={g.d} color="#23252F" /><IPath p={p} frames={g.d} color={GEAR} style="stroke" strokeWidth={0.8} /></Group>;
    }
  });

  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale: k }]}>
        <Oval x={12} y={86.4} width={76} height={4.4} color="#9B7BFF" opacity={0.1} />
        <Path path="M8 88.6H92" color={GEAR} opacity={0.3} style="stroke" strokeWidth={0.6} />
        {gearEl(false)}
        <IPath p={p} frames={F.body} color="#7C5CFF" opacity={0.32}><BlurMask blur={1.8} style="normal" /></IPath>
        {F.far ? <><IPath p={p} frames={F.far} color="#2E2468" /><IPath p={p} frames={F.far} color="#B9A3FF" opacity={0.35} style="stroke" strokeWidth={0.5} /></> : null}
        <IPath p={p} frames={F.body} color="#EEE8FF" opacity={0.75} style="stroke" strokeWidth={1} />
        <IPath p={p} frames={F.body}><LinearGradient start={vec(82, 8)} end={vec(28, 92)} colors={['#9C8BE6', '#5E4AB8', '#2E2470', '#1A1442']} positions={[0, 0.35, 0.75, 1]} /></IPath>
        {size >= 90 ? <IPath p={p} frames={F.detail} color="#1A1240" opacity={0.45} style="stroke" strokeWidth={0.5} strokeCap="round" /> : null}
        <Group opacity={pulse}>
          <IPath p={p} frames={F.mus} color="#FFFFFF" opacity={0.6}><BlurMask blur={2.4} style="normal" /></IPath>
          <IPath p={p} frames={F.mus} color="#FFFBFF"><BlurMask blur={0.9} style="normal" /></IPath>
        </Group>
        {gearEl(true)}
        <Group opacity={haloOp}><IPath p={p} frames={F.mus} color={accent}><BlurMask blur={2.4} style="normal" /></IPath></Group>
      </Group>
    </Canvas>
  );
}
