import React, { useContext, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { BlurMask, Canvas, Circle, Group, LinearGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import { SharedValue } from 'react-native-reanimated';
import Animated, { Easing, interpolate, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { onEnergy, useFluidColor } from './OrbContext';
import { diag, perf, useDiag } from '../perf';
import { useOlosAnchor } from './fluid';
import { useDay } from '../lib/day';
import { c, font } from '../ui';

/**
 * La Source : Olos remplit la page de son fluide jusqu'au niveau de ta journée (calories mangées / objectif).
 * À chaque énergie, le fluide part d'Olos et se répand en cercle, un reflet traverse la surface une fois, puis tout
 * se pose : niveau translucide et immobile, derrière le contenu (la lisibilité ne change pas).
 */
export function SourcePool({ top }: { top: number }) {
  const fluidColor = useFluidColor();
  useDiag();
  const { eaten, target } = useDay();
  const nav = useContext(NavigationContext);
  const a = useOlosAnchor();
  const p = target.kcal ? Math.min(1, eaten.kcal / target.kcal) : 0;
  const bottom = a.H - 64;
  const levelY = bottom - Math.max(0.04, p) * (bottom - top - 40);
  const t = useSharedValue(1);
  useEffect(() => onEnergy(() => {
    if ((nav && !nav.isFocused()) || perf.light) return;
    t.value = 0;
    t.value = withTiming(1, { duration: 2600, easing: Easing.linear });
  }), [nav]);
  const maxR = Math.hypot(a.W, a.H);
  // 0 -> 0,8 : le fluide se répand depuis Olos ; 0,55 -> 0,95 : un reflet traverse la surface
  const r = useDerivedValue(() => maxR * Math.min(1, Math.pow(t.value / 0.8, 1.4)));
  const sweepX = useDerivedValue(() => interpolate(t.value, [0.55, 0.95], [-a.W * 0.4, a.W * 1.1], 'clamp'));
  const sweepO = useDerivedValue(() => interpolate(t.value, [0.55, 0.6, 0.9, 0.95], [0, 1, 1, 0], 'clamp'));
  const glowO = useDerivedValue(() => interpolate(t.value, [0, 0.08, 0.6, 1], [0.18, 0.5, 0.25, 0.18]));
  const glowR = useDerivedValue(() => interpolate(t.value, [0, 0.08, 0.6], [60, 110, 80], 'clamp'));
  const lab = useSharedValue(1);
  useEffect(() => onEnergy(() => { if (!nav || nav.isFocused()) { lab.value = 0; lab.value = withDelay(1000, withTiming(1, { duration: 420 })); } }), [nav]);
  const labSt = useAnimatedStyle(() => ({ opacity: lab.value, transform: [{ translateY: (1 - lab.value) * 6 }] }));
  if (diag.toiles) return null;
  if (p <= 0) return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><Canvas style={StyleSheet.absoluteFill}>
      <Circle cx={a.cx} cy={a.cy} r={glowR} color={fluidColor} opacity={glowO}><BlurMask blur={40} style="normal" /></Circle>
    </Canvas></View>);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={StyleSheet.absoluteFill}>
        <PoolBody levelY={levelY} bottom={a.H} W={a.W} r={r} cx={a.cx} color={fluidColor} />
        <Circle cx={a.cx} cy={a.cy} r={glowR} color={fluidColor} opacity={glowO}><BlurMask blur={40} style="normal" /></Circle>
      </Canvas>
    </View>
  );
}

/** Corps du bassin, visible seulement dans le cercle qui grandit depuis Olos. */
function PoolBody({ levelY, bottom, W, r, cx, color }: { levelY: number; bottom: number; W: number; r: SharedValue<number>; cx: number; color: string }) {
  const clip = useDerivedValue(() => {
    const R = Math.max(0.1, r.value);
    return Skia.RRectXY(Skia.XYWHRect(cx - R, bottom - R, 2 * R, 2 * R), R, R);
  });
  return (
    <Group clip={clip}>
      <Rect x={0} y={levelY} width={W} height={bottom - levelY}>
        <LinearGradient start={vec(0, levelY)} end={vec(0, bottom)} colors={[`${color}1A`, '#7C3AED1A', '#4C1D9533']} positions={[0, 0.3, 1]} />
      </Rect>
    </Group>
  );
}

const st = StyleSheet.create({
  label: { position: 'absolute', right: 16, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(22,16,40,0.85)', borderWidth: 1, borderColor: 'rgba(167,139,250,0.5)', shadowColor: c.accent, shadowOpacity: 0.6, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  labelText: { color: c.text, fontFamily: font.medium, fontSize: 11.5 },
});
