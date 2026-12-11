import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia';
import { Easing, interpolate, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { useOrb } from './OrbContext';
import { useOlosAnchor } from './Orb';

/**
 * Vague de lumière qui part d'Olos et traverse l'écran à chaque changement d'onglet (~0,6 s).
 * Les cartes s'allument au passage de la vague (voir `Card`), les anneaux se remplissent ensuite.
 */
export function EnergyFX() {
  const { energy, mood } = useOrb();
  const { width: W, height: H } = useWindowDimensions();
  const a = useOlosAnchor();
  const t = useSharedValue(1);
  useEffect(() => { if (energy) { t.value = 0; t.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) }); } }, [energy]);
  const R = Math.hypot(W, a.cy) * 1.05;
  const r = useDerivedValue(() => 30 + R * t.value);
  const o = useDerivedValue(() => interpolate(t.value, [0, 0.15, 1], [0, 1, 0]));
  const col = mood === 'angry' ? '#EF4444' : mood === 'late' ? '#F97316' : '#A78BFA';
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><Canvas style={StyleSheet.absoluteFill}>
      <Circle cx={a.cx} cy={a.cy} r={r} opacity={o}>
        <RadialGradient c={vec(a.cx, a.cy)} r={r} colors={[`${col}22`, `${col}08`, `${col}00`, `${col}55`, `${col}00`]} positions={[0, 0.5, 0.82, 0.93, 1]} />
      </Circle>
    </Canvas></View>
  );
}
