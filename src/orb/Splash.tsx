import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BlurMask, Canvas, Circle, FillType, Group, Line, LinearGradient as SkLinear, Oval, Path, RadialGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import Animated, { Easing, interpolate, runOnJS, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, SharedValue } from 'react-native-reanimated';
import Svg, { Text as SvgText, SvgXml } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { hSuccess } from '../haptics';
import { play } from './sounds';
import { font } from '../ui';
import { OlosArt } from './OlosArt';
import { useOlosAnchor } from './fluid';
import { useOrb } from './OrbContext';
import { DECOR_SVG } from '../decor';

/**
 * Intro « La vitre et le regard », avec le nom caché (validée par Nathan, maquette NomCache).
 * On est derrière une vitre embuée de la serre. Deux yeux s'ouvrent de l'autre côté, regardent, se cachent,
 * reviennent, s'approchent, reculent. La buée s'efface en cercle, Olos apparaît autour de ses yeux.
 * HOLMOS se grave dans le verre et reste seul un moment (reflet + signature), puis O L O S s'allument dedans.
 * Olos traverse le verre, file dans son coin et rallume l'accueil. ~7 s.
 */
const DURATION = 7; // secondes
const ORB = 112;
const KEEP = [1, 2, 4, 5]; // O L O S
const LETTERS = ['H', 'O', 'L', 'M', 'O', 'S'];
const ADV = 38; // avance d'une lettre

type K = [number, number][];
const kv = (t: number, k: K) => { 'worklet'; return interpolate(t, k.map((p) => p[0]), k.map((p) => p[1]), 'clamp'); };

// Trajet des yeux (coordonnées de la maquette 360 x 740) : [t, x, y, échelle, opacité]
const EYES: [number, number, number, number, number][] = [
  [0, 272, 196, 0.6, 0], [0.45, 272, 196, 0.6, 0], [0.5, 272, 196, 0.6, 1], [1.25, 272, 196, 0.6, 1], [1.3, 272, 196, 0.6, 0],
  [1.45, 92, 528, 0.8, 0], [1.5, 92, 528, 0.8, 1], [1.95, 92, 528, 0.8, 1], [2.0, 92, 528, 0.8, 0],
  [2.2, 180, 360, 1.1, 0], [2.28, 180, 360, 1.2, 1], [2.5, 180, 360, 1.75, 1], [2.7, 184, 356, 1.15, 0.8], [2.95, 180, 360, 1.8, 1],
  [3.3, 180, 360, 1.8, 1], [3.7, 180, 360, 0.66, 1], [3.85, 180, 360, 0.66, 0], [DURATION, 180, 360, 0.66, 0],
];
const col = (j: number): K => EYES.map((e) => [e[0], e[j]]);
const EX = col(1), EY = col(2), ES = col(3), EO = col(4);
const LOOK: K = [[0, 0], [0.7, 0], [0.78, -5], [0.9, -5], [0.98, 5], [1.1, 5], [1.15, 0], [1.6, 0], [1.65, 5], [1.9, 5], [1.95, 0], [2.7, 0], [2.75, -4], [2.88, -4], [2.92, 0], [3.3, 0], [3.36, 3], [3.46, 3], [3.52, 0]];
const LID: K = [[0, 0], [0.5, 0], [0.62, 1], [1.15, 1], [1.18, 0.1], [1.21, 1], [1.27, 0.05], [1.5, 0], [1.6, 1], [1.9, 1], [1.95, 0.05], [2.28, 0], [2.4, 1], [3.1, 1], [3.13, 0.1], [3.18, 1]];
const GLARES = [{ t: 0.5, w: 90, o: 0.14 }, { t: 1.5, w: 40, o: 0.22 }, { t: 2.1, w: 130, o: 0.1 }, { t: 3.4, w: 60, o: 0.16 }];

const ASvgText = Animated.createAnimatedComponent(SvgText);

function Glare({ t, g, W, H }: { t: SharedValue<number>; g: (typeof GLARES)[number]; W: number; H: number }) {
  const tr = useDerivedValue(() => [{ translateX: interpolate(t.value, [g.t, g.t + 0.45], [-W * 0.8, W * 1.6], 'clamp') }, { rotate: 0.42 }]);
  const o = useDerivedValue(() => (t.value > g.t && t.value < g.t + 0.45 ? 1 : 0));
  return (
    <Group transform={tr} opacity={o}>
      <Rect x={0} y={-H * 0.4} width={g.w} height={H * 1.8}>
        <SkLinear start={vec(0, 0)} end={vec(g.w, 0)} colors={['#FFFFFF00', `rgba(255,255,255,${g.o})`, `rgba(255,255,255,${g.o * 2})`, `rgba(255,255,255,${g.o})`, '#FFFFFF00']} />
      </Rect>
    </Group>);
}

function Letter({ t, i, x }: { t: SharedValue<number>; i: number; x: number }) {
  const keep = KEEP.includes(i);
  const k = KEEP.indexOf(i);
  const fill = useAnimatedProps(() => {
    const v = t.value;
    const outline = interpolate(v, [3.6, 3.85], [0, 1], 'clamp') * interpolate(v, [6.5, 6.9], [1, 0], 'clamp');
    let f = interpolate(v, [3.95 + i * 0.05, 4.3 + i * 0.05], [0, 1], 'clamp');
    if (!keep) f *= interpolate(v, [5.3, 5.6], [1, 0], 'clamp');
    f *= interpolate(v, [6.5, 6.9], [1, 0], 'clamp');
    return { fillOpacity: f, strokeOpacity: keep ? outline : outline * interpolate(v, [5.3, 5.6], [1, 0.6], 'clamp') };
  });
  const halo = useAnimatedProps(() => ({
    strokeOpacity: keep ? interpolate(t.value, [5.3 + k * 0.08, 5.6 + k * 0.08, 6.5, 6.9], [0, 0.38, 0.3, 0], 'clamp') : 0,
  }));
  return (
    <>
      <ASvgText x={x} y={46} textAnchor="middle" fontSize={42} fontFamily={font.medium} fill="none" stroke="#A78BFA" strokeWidth={7} strokeLinejoin="round" animatedProps={halo}>{LETTERS[i]}</ASvgText>
      <ASvgText x={x} y={46} textAnchor="middle" fontSize={42} fontFamily={font.medium} fill="#F3E8FF" stroke="#C4B5FD" strokeWidth={1} animatedProps={fill}>{LETTERS[i]}</ASvgText>
    </>);
}

export function Splash({ onDone }: { onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const a = useOlosAnchor();
  const { energize } = useOrb();
  const t = useSharedValue(0);
  const sx = W / 360, sy = H / 740;
  const cx = W / 2, cy = 360 * sy; // centre de la vitre, là où Olos se montre
  const wordY = 556 * sy;
  useEffect(() => {
    t.value = withTiming(DURATION, { duration: DURATION * 1000, easing: Easing.linear }, (fin) => { if (fin) { runOnJS(hSuccess)(); runOnJS(onDone)(); } });
  }, []);
  // La montée sonore démarre à 1,4 s : l'allumage d'Olos (note-signature) tombe sur son apparition (~3,7 s).
  useAnimatedReaction(() => t.value > 1.4, (on, prev) => { if (on && !prev) runOnJS(play)('splash'); });
  // Olos posé dans son coin : il donne l'énergie, l'accueil s'allume.
  useAnimatedReaction(() => t.value > 6.5, (on, prev) => { if (on && !prev) runOnJS(energize)(); });

  // ---- yeux et lueur derrière la vitre
  const eyeTr = useDerivedValue(() => [
    { translateX: kv(t.value, EX) * sx + kv(t.value, LOOK) }, { translateY: kv(t.value, EY) * sy }, { scale: kv(t.value, ES) },
  ]);
  const eyeO = useDerivedValue(() => kv(t.value, EO));
  const lid = useDerivedValue(() => kv(t.value, LID));
  const eyeL = useDerivedValue(() => Skia.XYWHRect(-14, -8 * lid.value, 10, 16 * lid.value));
  const eyeR = useDerivedValue(() => Skia.XYWHRect(4, -8 * lid.value, 10, 16 * lid.value));
  const eyeBlur = useDerivedValue(() => interpolate(t.value, [2.9, 3.3], [2.2, 0.2], 'clamp'));
  const glowO = useDerivedValue(() => kv(t.value, EO) * (t.value < 2.2 ? 0.55 : 0.6));

  // ---- buée : voile sombre percé d'un cercle qui s'ouvre
  const hole = useDerivedValue(() => interpolate(t.value, [2.95, 3.6, 6.2, 6.8], [0, 150 * sx, 170 * sx, Math.hypot(W, H)], 'clamp'));
  const frost = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    b.addRect(Skia.XYWHRect(-30, -30, W + 60, H + 60));
    const r = hole.value;
    if (r > 0.5) b.addOval(Skia.XYWHRect(cx - r, cy - r, r * 2, r * 2));
    b.setFillType(FillType.EvenOdd);
    return b.build();
  });
  const glassO = useDerivedValue(() => interpolate(t.value, [6.4, 6.95], [1, 0], 'clamp'));

  // ---- Olos : apparaît autour de ses yeux, puis file dans son coin
  const ease = (v: number) => { 'worklet'; const x = interpolate(v, [5.8, 6.5], [0, 1], 'clamp'); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
  const orbTop = cy - ORB * 0.62;
  const orbSt = useAnimatedStyle(() => {
    const m = ease(t.value);
    const born = interpolate(t.value, [3.45, 3.85], [0, 1], 'clamp');
    return {
      opacity: born * interpolate(t.value, [6.85, 7], [1, 0], 'clamp'),
      transform: [
        { translateX: (a.cx - cx) * m }, { translateY: (a.cy - (orbTop + ORB / 2)) * m },
        { scale: (0.94 + 0.06 * born) * (1 - (1 - a.size / ORB) * m) },
      ],
    };
  });
  const bodyO = useDerivedValue(() => interpolate(t.value, [3.2, 3.9, 5.6, 6.3], [0, 0.55, 0.45, 0], 'clamp'));
  const floodR = useDerivedValue(() => interpolate(t.value, [6.45, 6.95], [10, Math.hypot(W, H)], 'clamp'));
  const floodO = useDerivedValue(() => interpolate(t.value, [6.45, 6.55, 7], [0, 0.6, 0], 'clamp'));

  // ---- décor, texte
  const decorSt = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0, 2.9, 3.6, 6.4, 6.95], [0.35, 0.35, 0.8, 0.8, 0], 'clamp') }));
  const glassSt = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [6.4, 6.95], [1, 0], 'clamp') }));
  const scanSt = useAnimatedStyle(() => ({ opacity: t.value > 3.6 && t.value < 3.98 ? 1 : 0, transform: [{ translateY: interpolate(t.value, [3.6, 3.95], [-4, 60], 'clamp') }] }));
  const sheenSt = useAnimatedStyle(() => ({ opacity: t.value > 4.4 && t.value < 5.05 ? 0.85 : 0, transform: [{ translateX: interpolate(t.value, [4.4, 5.0], [-150, W], 'clamp') }] }));
  const tagSt = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [4.5, 4.9, 5.2, 5.4], [0, 0.85, 0.85, 0], 'clamp'), letterSpacing: interpolate(t.value, [4.5, 5.0], [7, 4], 'clamp') }));
  const labSt = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [5.5, 5.8, 6.5, 6.9], [0, 0.6, 0.6, 0], 'clamp') }));
  const root = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [6.95, 7], [1, 0], 'clamp') }));

  const xs = LETTERS.map((_, i) => W / 2 + (i - 2.5) * ADV);
  const xml = useMemo(() => DECOR_SVG, []);
  const mx = [W / 3, (2 * W) / 3], my = [250 * sy, 500 * sy];
  const lab = { fontFamily: font.medium, fontSize: 7.5, letterSpacing: 1.2, color: 'rgba(196,181,253,0.45)' } as const;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 100 }, root]} pointerEvents="auto">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, glassSt]} />
      <Animated.View style={[StyleSheet.absoluteFill, decorSt]} pointerEvents="none">
        <SvgXml xml={xml} width={W} height={H} preserveAspectRatio="xMidYMid slice" />
      </Animated.View>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* de l'autre côté du verre */}
        <Group transform={eyeTr}>
          <Circle cx={0} cy={0} r={60} opacity={glowO}>
            <RadialGradient c={vec(0, 0)} r={60} colors={['#FFFFFF', '#E9D5FF', '#8B5CF6', 'rgba(124,58,237,0.3)', 'rgba(124,58,237,0)']} positions={[0, 0.14, 0.4, 0.62, 1]} />
            <BlurMask blur={6} style="normal" />
          </Circle>
          <Group opacity={eyeO}>
            <Oval rect={eyeL} color="#FFFFFF"><BlurMask blur={eyeBlur} style="normal" /></Oval>
            <Oval rect={eyeR} color="#FFFFFF"><BlurMask blur={eyeBlur} style="normal" /></Oval>
          </Group>
        </Group>
        <Circle cx={cx} cy={cy} r={150 * sx} opacity={bodyO}>
          <RadialGradient c={vec(cx, cy)} r={150 * sx} colors={['rgba(196,181,253,0.35)', 'rgba(124,58,237,0.18)', 'rgba(124,58,237,0)']} positions={[0, 0.55, 1]} />
        </Circle>
        {/* la vitre : buée, montants, reflets */}
        <Group opacity={glassO}>
          <Path path={frost} color="rgba(12,9,24,0.78)"><BlurMask blur={14} style="normal" /></Path>
          {mx.map((x) => <Line key={`v${x}`} p1={vec(x, 0)} p2={vec(x, H)} color="rgba(196,181,253,0.16)" strokeWidth={2} />)}
          {my.map((y) => <Line key={`h${y}`} p1={vec(0, y)} p2={vec(W, y)} color="rgba(196,181,253,0.16)" strokeWidth={2} />)}
          {mx.flatMap((x) => my.map((y) => <Circle key={`r${x}${y}`} cx={x} cy={y} r={2} color="rgba(196,181,253,0.3)" />))}
          {GLARES.map((g) => <Glare key={g.t} t={t} g={g} W={W} H={H} />)}
        </Group>
        <Circle cx={a.cx} cy={a.cy} r={floodR} opacity={floodO}>
          <RadialGradient c={vec(a.cx, a.cy)} r={floodR} colors={['#C4B5FD66', '#8B5CF62A', '#8B5CF600']} positions={[0, 0.5, 1]} />
        </Circle>
      </Canvas>
      <Animated.View style={[StyleSheet.absoluteFill, glassSt]} pointerEvents="none">
        <Text style={[lab, { position: 'absolute', left: 16, bottom: 18 }]}>HOLMOS · SERRE 01 · VITRE B</Text>
        <Text style={[lab, { position: 'absolute', left: mx[1] + 6, top: my[0] + 6 }]}>ÉCHANT. 07</Text>
      </Animated.View>

      {/* HOLMOS gravé dans le verre, puis le nom caché */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: wordY - 8, height: 100, overflow: 'hidden' }} pointerEvents="none">
        <Animated.View style={[{ position: 'absolute', top: 0, width: 130, height: 64, opacity: 0 }, sheenSt]}>
          <LinearGradient colors={['rgba(124,58,237,0)', 'rgba(233,213,255,0.45)', 'rgba(124,58,237,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1, borderRadius: 32 }} />
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: 24, right: 24, top: 0, height: 1, backgroundColor: '#E9D5FF', shadowColor: '#A78BFA', shadowOpacity: 1, shadowRadius: 8 }, scanSt]} />
        <Svg width={W} height={60}>
          {LETTERS.map((_, i) => <Letter key={i} t={t} i={i} x={xs[i]} />)}
        </Svg>
        <Animated.Text style={[{ position: 'absolute', top: 64, left: 0, right: 0, textAlign: 'center', fontFamily: font.medium, fontSize: 9.5, color: '#C4B5FD' }, tagSt]}>NUTRITION · PERFORMANCE</Animated.Text>
        <Animated.Text style={[{ position: 'absolute', top: 64, left: 0, right: 0, textAlign: 'center', fontFamily: font.medium, fontSize: 9, letterSpacing: 3.5, color: '#C4B5FD' }, labSt]}>SERRE 01 · ÉVEIL</Animated.Text>
      </View>

      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - ORB / 2, top: orbTop, width: ORB, height: ORB }, orbSt]}>
        <OlosArt size={ORB} />
      </Animated.View>
    </Animated.View>
  );
}
