import React, { useEffect, useMemo } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming, runOnJS } from 'react-native-reanimated';
import { perf } from './perf';

const COLORS = ['#C9B8FF', '#9B7BFF', '#E9B872', '#FFFFFF'];
const N = 34;

function Drop({ x, size, color, delay, fall, last, onDone }: { x: number; size: number; color: string; delay: number; fall: number; last: boolean; onDone: () => void }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withDelay(delay, withTiming(1, { duration: 1500, easing: Easing.in(Easing.quad) }, (fin) => { if (fin && last) runOnJS(onDone)(); })); }, []);
  const st = useAnimatedStyle(() => ({ opacity: p.value < 0.08 ? p.value / 0.08 : 1 - p.value, transform: [{ translateY: p.value * fall }] }));
  return <Animated.View style={[{ position: 'absolute', top: -20, left: x, width: size, height: size, borderRadius: size / 2, backgroundColor: color, shadowColor: color, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }, st]} />;
}

/** Pluie de lumière d'Olos quand un record tombe : 34 gouttes animées par transformation seulement (GPU), 1,7 s. Rien si les animations allégées sont actives. */
export function RecordRain({ onDone }: { onDone: () => void }) {
  const { width, height } = Dimensions.get('window');
  const drops = useMemo(() => Array.from({ length: N }, (_, i) => ({ x: Math.random() * width, size: 3 + Math.random() * 5, color: COLORS[i % COLORS.length], delay: Math.random() * 300, fall: height * (0.55 + Math.random() * 0.45) })), []);
  useEffect(() => { if (perf.light) onDone(); }, []);
  if (perf.light) return null;
  const lastIdx = drops.reduce((b, d, i) => (d.delay > drops[b].delay ? i : b), 0);
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>{drops.map((d, i) => <Drop key={i} {...d} last={i === lastIdx} onDone={onDone} />)}</View>;
}
