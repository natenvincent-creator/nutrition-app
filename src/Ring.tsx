import React, { useEffect } from 'react';
import Svg, { Circle } from 'react-native-svg';
import Animated, { useAnimatedProps, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { T, useReveal } from './ui';

const AC = Animated.createAnimatedComponent(Circle);

/**
 * Anneau façon LED. C'est le fluide d'Olos qui le remplit : à chaque énergie il repart de zéro et se remplit
 * à l'arrivée du fluide. Au-delà de 100 % l'anneau reste plein. `intensity` (0..1) module la lueur.
 */
export function Ring({ value, target, size, stroke, color, label, sub, intensity = 1, hint }: { value: number; target: number; size: number; stroke: number; color: string; label: string; sub?: string; intensity?: number; hint?: string }) {
  const r = (size - stroke * 2.2) / 2, len = 2 * Math.PI * r;
  const rv = useReveal({ color, hint, dur: 800 });
  const goal = useSharedValue(target ? Math.min(1, value / target) : 0);
  useEffect(() => { goal.value = withTiming(target ? Math.min(1, value / target) : 0, { duration: 900, easing: Easing.out(Easing.cubic) }); }, [value, target]);
  const arc = useAnimatedProps(() => { const p = goal.value * rv.v.value; return { strokeDasharray: `${len * p} ${len}`, strokeOpacity: p < 0.004 ? 0 : 1 }; });
  return (
    <Animated.View ref={rv.ref} collapsable={false} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <AC cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke * 2.2} fill="none" strokeLinecap="round" opacity={0.18 + 0.25 * intensity} animatedProps={arc} />
        <AC cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" animatedProps={arc} />
      </Svg>
      <T bold size={size > 120 ? 28 : 15}>{label}</T>{sub ? <T mute size={size > 120 ? 13 : 11}>{sub}</T> : null}
    </Animated.View>
  );
}
