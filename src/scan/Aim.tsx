import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { c } from '../ui';

/** Le cadre qui vise le code-barres : un trait de lumière le balaie, puis le cadre se referme en vert quand le code est lu. */
export function Aim({ w, h, active, locked }: { w: number; h: number; active: boolean; locked: boolean }) {
  const y = useSharedValue(0), lock = useSharedValue(0);
  useEffect(() => {
    if (!active || locked) { cancelAnimation(y); return; }
    y.value = -1; y.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(y);
  }, [active, locked]);
  useEffect(() => { lock.value = locked ? withSequence(withTiming(1.25, { duration: 130 }), withSpring(1, { damping: 12, stiffness: 220 })) : withTiming(0, { duration: 160 }); }, [locked]);
  const laser = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, lock.value), transform: [{ translateY: y.value * (h / 2 - 16) }] }));
  const frame = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.08 * lock.value }] }));
  const col = locked ? c.mint : '#E9DFFF', q = 26;
  return (
    <Animated.View pointerEvents="none" style={[{ width: w, height: h, justifyContent: 'center' }, frame]}>
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}><Path fill="none" stroke={col} strokeWidth={3.5} strokeLinecap="round"
        d={`M3 ${q}V13Q3 3 13 3H${q} M${w - q} 3H${w - 13}Q${w - 3} 3 ${w - 3} 13V${q} M${w - 3} ${h - q}V${h - 13}Q${w - 3} ${h - 3} ${w - 13} ${h - 3}H${w - q} M${q} ${h - 3}H13Q3 ${h - 3} 3 ${h - 13}V${h - q}`} /></Svg>
      <Animated.View style={[{ marginHorizontal: 14, height: 14, justifyContent: 'center' }, laser]}><View style={{ position: 'absolute', left: 0, right: 0, height: 12, borderRadius: 6, backgroundColor: 'rgba(155,123,255,0.4)' }} /><View style={{ height: 2.5, borderRadius: 2, backgroundColor: '#F1EAFF' }} /></Animated.View>
    </Animated.View>);
}
