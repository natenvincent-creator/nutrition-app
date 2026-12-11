import React, { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { useAnimatedProps, useSharedValue, withDelay, withTiming, Easing } from 'react-native-reanimated';
import { T, c } from './ui';
import { useOrb } from './orb/OrbContext';

const AC = Animated.createAnimatedComponent(Circle);

/** Anneau façon LED : remplissage animé, lueur. Au-delà de 100 % l'anneau reste plein. `intensity` (0..1) module la lueur. */
export function Ring({ value, target, size, stroke, color, label, sub, intensity = 1 }: { value: number; target: number; size: number; stroke: number; color: string; label: string; sub?: string; intensity?: number }) {
  const r = (size - stroke * 2.2) / 2, len = 2 * Math.PI * r;
  const pct = useSharedValue(0);
  const energy = (useOrb() as ReturnType<typeof useOrb> | null)?.energy ?? 1;
  const goal = target ? Math.min(1, value / target) : 0;
  useEffect(() => { pct.value = withTiming(goal, { duration: 1100, easing: Easing.out(Easing.cubic) }); }, [value, target]);
  // C'est Olos qui « dessine » les anneaux : à chaque énergie ils repartent de zéro et se remplissent.
  useEffect(() => { if (!energy) return; pct.value = 0; pct.value = withDelay(180, withTiming(goal, { duration: 750, easing: Easing.out(Easing.cubic) })); }, [energy]);
  const arc = useAnimatedProps(() => ({ strokeDasharray: `${len * pct.value} ${len}`, strokeOpacity: pct.value < 0.004 ? 0 : 1 }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <AC cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke * 2.2} fill="none" strokeLinecap="round" opacity={0.18 + 0.25 * intensity} animatedProps={arc} />
        <AC cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" animatedProps={arc} />
      </Svg>
      <T bold size={size > 120 ? 28 : 15}>{label}</T>{sub ? <T mute size={size > 120 ? 13 : 11}>{sub}</T> : null}
    </View>
  );
}
