import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { BlurMask, Canvas, Circle, Path, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import Animated, { Easing, interpolate, runOnJS, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, SharedValue } from 'react-native-reanimated';
import { hSuccess } from '../haptics';
import { play } from './sounds';
import { font } from '../ui';
import { OlosArt } from './OlosArt';
import { useOlosAnchor } from './fluid';
import { useOrb } from './OrbContext';

const LETTERS = ['H', 'O', 'L', 'M', 'O', 'S'];
const GONE = [0, 3]; // H et M s'effacent : il reste OLOS
const LW = 40, ORB = 150, DURATION = 3800;
const AURORA = ['#7C3AED', '#A78BFA', '#C084FC', '#6D28D9', '#8B5CF6', '#DDD6FE', '#9333EA'];

/** Ruban d'aurore boréale : part d'un bord de l'écran, ondule et vient se poser sur le mot. */
function Ribbon({ t, i, W, H }: { t: SharedValue<number>; i: number; W: number; H: number }) {
  const path = useMemo(() => {
    const a = (i / 7) * Math.PI * 2 + 0.35, R = Math.hypot(W, H) * 0.62;
    const cx = W / 2, cy = H / 2, sx = cx + Math.cos(a) * R, sy = cy + Math.sin(a) * R;
    const nx = -Math.sin(a), ny = Math.cos(a), bend = (i % 2 ? 1 : -1) * R * 0.28;
    const n = (v: number) => v.toFixed(1);
    return Skia.Path.MakeFromSVGString(`M${n(sx)} ${n(sy)} C${n(sx + (cx - sx) * 0.33 + nx * bend)} ${n(sy + (cy - sy) * 0.33 + ny * bend)} ${n(sx + (cx - sx) * 0.66 - nx * bend * 0.6)} ${n(sy + (cy - sy) * 0.66 - ny * bend * 0.6)} ${n(cx + Math.cos(a) * 30)} ${n(cy + Math.sin(a) * 18)}`)!;
  }, [W, H, i]);
  const d = 0.04 * (i % 4);
  const end = useDerivedValue(() => interpolate(t.value, [0.08 + d, 0.42 + d], [0, 1], 'clamp'));
  const start = useDerivedValue(() => interpolate(t.value, [0.3 + d, 0.6], [0, 0.85], 'clamp'));
  const o = useDerivedValue(() => interpolate(t.value, [0.08 + d, 0.25, 0.5, 0.62], [0, 0.85, 0.7, 0], 'clamp'));
  return (
    <Path path={path} start={start} end={end} style="stroke" strokeWidth={26 + (i % 3) * 18} strokeCap="round" color={AURORA[i % AURORA.length]} opacity={o}>
      <BlurMask blur={22} style="normal" />
    </Path>);
}

function Letter({ ch, i, t }: { ch: string; i: number; t: SharedValue<number> }) {
  const gone = GONE.includes(i);
  const st = useAnimatedStyle(() => {
    const appear = interpolate(t.value, [0.02 + i * 0.022, 0.16 + i * 0.022], [0, 1], 'clamp');
    const fadeGone = interpolate(t.value, [0.4, 0.5], [1, 0], 'clamp');
    const shrink = interpolate(t.value, [0.56, 0.66], [1, 0.15], 'clamp');
    return {
      width: gone ? interpolate(t.value, [0.42, 0.54], [LW, 0], 'clamp') : LW,
      opacity: gone ? appear * fadeGone : appear * interpolate(t.value, [0.6, 0.67], [1, 0], 'clamp'),
      transform: [{ translateY: (1 - appear) * 10 }, { scale: gone ? 1 : shrink * interpolate(t.value, [0.48, 0.56], [1, 1.08], 'clamp') }],
      textShadowRadius: gone ? 0 : interpolate(t.value, [0.44, 0.58], [0, 26], 'clamp'),
    };
  });
  return <Animated.Text numberOfLines={1} style={[{ color: '#FFFFFF', fontSize: 46, fontFamily: font.semi, textAlign: 'center', textShadowColor: '#A78BFA', overflow: 'hidden', letterSpacing: 2 }, st]}>{ch}</Animated.Text>;
}

/**
 * Intro : fond noir, HOLMOS apparaît en blanc, des rubans d'aurore violets convergent vers le mot,
 * H et M s'effacent, OLOS s'illumine et devient Olos, qui part dans son coin et rallume l'accueil. ~3,8 s.
 */
export function Splash({ onDone }: { onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const a = useOlosAnchor();
  const { energize } = useOrb();
  const t = useSharedValue(0);
  useEffect(() => {
    play('scan');
    t.value = withTiming(1, { duration: DURATION, easing: Easing.linear }, (fin) => { if (fin) { runOnJS(hSuccess)(); runOnJS(onDone)(); } });
  }, []);
  // Une fois Olos dans son coin, il donne l'énergie : l'accueil s'allume.
  useAnimatedReaction(() => t.value > 0.84, (on, prev) => { if (on && !prev) runOnJS(energize)(); });
  const flashO = useDerivedValue(() => interpolate(t.value, [0.6, 0.64, 0.8], [0, 1, 0], 'clamp'));
  const orbFlash = useDerivedValue(() => interpolate(t.value, [0.6, 0.66, 0.9], [0, 1, 0], 'clamp'));
  const burstR = useDerivedValue(() => interpolate(t.value, [0.6, 0.8], [20, Math.max(W, H) * 0.7], 'clamp'));
  // inondation de lumière depuis le coin d'Olos
  const floodR = useDerivedValue(() => interpolate(t.value, [0.8, 0.95], [10, Math.hypot(W, H) * 1.1], 'clamp'));
  const floodO = useDerivedValue(() => interpolate(t.value, [0.8, 0.86, 0.97], [0, 0.9, 0], 'clamp'));

  const k = (v: number) => { 'worklet'; const x = interpolate(v, [0.7, 0.84], [0, 1], 'clamp'); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
  const orbSt = useAnimatedStyle(() => {
    const born = interpolate(t.value, [0.58, 0.68], [0, 1], 'clamp');
    const m = k(t.value);
    return {
      opacity: born * interpolate(t.value, [0.96, 1], [1, 0], 'clamp'),
      transform: [
        { translateX: (a.cx - W / 2) * m }, { translateY: (a.cy - H / 2) * m },
        { scale: (0.4 + 0.6 * Easing.out(Easing.back(2.2))(born)) * (1 - (1 - a.size / ORB) * m) },
      ],
    };
  });
  const bg = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0.84, 0.98], [1, 0], 'clamp') }));
  const root = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0.97, 1], [1, 0], 'clamp') }));
  const ribbons = Array.from({ length: 7 }, (_, i) => i);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 100 }, root]} pointerEvents="auto">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }, bg]} />
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        {ribbons.map((i) => <Ribbon key={i} t={t} i={i} W={W} H={H} />)}
        <Circle cx={W / 2} cy={H / 2} r={burstR} opacity={flashO}>
          <RadialGradient c={vec(W / 2, H / 2)} r={burstR} colors={['#FFFFFFCC', '#A78BFA66', '#7C3AED00']} positions={[0, 0.35, 1]} />
        </Circle>
        <Circle cx={a.cx} cy={a.cy} r={floodR} opacity={floodO}>
          <RadialGradient c={vec(a.cx, a.cy)} r={floodR} colors={['#C4B5FD88', '#8B5CF633', '#8B5CF600']} positions={[0, 0.5, 1]} />
        </Circle>
      </Canvas>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
        <View style={{ flexDirection: 'row' }}>{LETTERS.map((ch, i) => <Letter key={i} ch={ch} i={i} t={t} />)}</View>
      </View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: W / 2 - ORB / 2, top: H / 2 - ORB / 2, width: ORB, height: ORB }, orbSt]}>
        <OlosArt size={ORB} flash={orbFlash} />
      </Animated.View>
    </Animated.View>
  );
}
