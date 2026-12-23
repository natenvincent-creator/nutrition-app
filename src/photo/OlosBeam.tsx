import React, { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { OlosArt } from '../orb/OlosArt';

const OLOS = 114;
export type Stage = 'aim' | 'scan' | 'result';

/** Place d'Olos et de l'assiette : les mêmes dans le viseur et sur la photo prise, pour que rien ne saute entre les deux. */
export function sceneFor(W: number, H: number, safeTop: number) {
  const r = Math.min(W * 0.402, H * 0.2);
  const top = safeTop + 50;
  return { r, cx: W / 2, cy: Math.max(H * 0.457, top + OLOS + r * 0.72), top, apex: top + OLOS * 0.8 };
}

/** Olos en haut de l'écran, son cône de lumière et l'anneau qui vise l'assiette. */
export function OlosBeam({ W, H, safeTop, stage, active, children }: { W: number; H: number; safeTop: number; stage: Stage; active: boolean; children?: React.ReactNode }) {
  const g = sceneFor(W, H, safeTop);
  const gid = `cone${useId().replace(/\W/g, '')}`; // unique : le viseur et le résultat peuvent être montés ensemble
  const spin = useSharedValue(0), light = useSharedValue(0), sweep = useSharedValue(0);
  useEffect(() => {
    if (!active || stage === 'result') { cancelAnimation(spin); return; }
    spin.value = spin.value % 360;
    spin.value = withRepeat(withTiming(spin.value + 360, { duration: 16000, easing: Easing.linear }), -1);
    return () => cancelAnimation(spin);
  }, [active, stage]);
  useEffect(() => { light.value = withTiming(stage === 'scan' ? 1 : stage === 'aim' ? 0.45 : 0.16, { duration: 400 }); }, [stage]);
  useEffect(() => {
    if (stage === 'scan' && active) { sweep.value = 0; sweep.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true); }
    return () => cancelAnimation(sweep);
  }, [stage, active]);
  const ring = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const cone = useAnimatedStyle(() => ({ opacity: light.value }));
  const bar = useAnimatedStyle(() => ({ transform: [{ translateY: sweep.value * (g.r * 2 - 40) }] }));
  const R = g.r + 6, dash = (2 * Math.PI * R) / 15;
  const half = g.r * 0.985, base = g.cy + g.r * 0.17; // le cône s'ouvre jusqu'aux bords de l'assiette
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, cone]}>
        <Svg width={W} height={H}>
          <Defs>
            <LinearGradient id={gid} x1="0" y1={g.apex} x2="0" y2={g.cy + g.r} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#D9CBFF" stopOpacity={0.85} /><Stop offset="0.45" stopColor="#C9B8FF" stopOpacity={0.4} /><Stop offset="1" stopColor="#C9B8FF" stopOpacity={0.1} />
            </LinearGradient>
          </Defs>
          <Path d={`M${g.cx} ${g.apex} L${g.cx + half} ${base} A${g.r} ${g.r} 0 0 1 ${g.cx - half} ${base} Z`} fill={`url(#${gid})`} />
        </Svg>
      </Animated.View>
      {stage !== 'result' && (
        <Animated.View style={[{ position: 'absolute', left: g.cx - R - 3, top: g.cy - R - 3, width: R * 2 + 6, height: R * 2 + 6 }, ring]}>
          <Svg width={R * 2 + 6} height={R * 2 + 6}><Circle cx={R + 3} cy={R + 3} r={R} fill="none" stroke="#C9B8FF" strokeOpacity={0.6} strokeWidth={2.5} strokeDasharray={[dash * 0.72, dash * 0.28]} /></Svg>
        </Animated.View>)}
      {stage === 'scan' && (
        <View style={{ position: 'absolute', left: g.cx - g.r, top: g.cy - g.r, width: g.r * 2, height: g.r * 2, borderRadius: g.r, overflow: 'hidden' }}>
          <Animated.View style={[{ height: 40, borderBottomWidth: 2, borderColor: '#EFE8FF', backgroundColor: 'rgba(201,184,255,0.22)' }, bar]} />
        </View>)}
      {children}
      <View style={{ position: 'absolute', left: g.cx - OLOS / 2, top: g.top }}><OlosArt size={OLOS} /></View>
    </View>);
}
