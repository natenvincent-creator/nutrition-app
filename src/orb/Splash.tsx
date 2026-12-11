import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Canvas, Circle, Line, RadialGradient, vec } from '@shopify/react-native-skia';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, SharedValue } from 'react-native-reanimated';
import { hSuccess } from '../haptics';
import { play } from './sounds';
import { font } from '../ui';

const LETTERS = ['H', 'O', 'L', 'M', 'O', 'S'];
const GONE = [0, 3]; // H et M disparaissent -> OLOS
const LW = 44;

function Beam({ t, angle, W, H }: { t: SharedValue<number>; angle: number; W: number; H: number }) {
  const cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
  const sx = cx + Math.cos(angle) * R, sy = cy + Math.sin(angle) * R;
  const p1 = useDerivedValue(() => { const k = interpolate(t.value, [0.05, 0.35], [0, 0.92], 'clamp'); return vec(sx + (cx - sx) * Math.max(0, k - 0.35), sy + (cy - sy) * Math.max(0, k - 0.35)); });
  const p2 = useDerivedValue(() => { const k = interpolate(t.value, [0.05, 0.35], [0, 0.92], 'clamp'); return vec(sx + (cx - sx) * k, sy + (cy - sy) * k); });
  const o = useDerivedValue(() => interpolate(t.value, [0.05, 0.3, 0.45], [0, 0.9, 0], 'clamp'));
  return <Line p1={p1} p2={p2} color="#A78BFA" strokeWidth={2} opacity={o} />;
}
function Letter({ ch, i, t }: { ch: string; i: number; t: SharedValue<number> }) {
  const gone = GONE.includes(i);
  const st = useAnimatedStyle(() => ({
    width: gone ? interpolate(t.value, [0.4, 0.55], [LW, 0], 'clamp') : LW,
    opacity: gone ? interpolate(t.value, [0.38, 0.5], [1, 0], 'clamp') : interpolate(t.value, [0.05, 0.2], [0, 1], 'clamp'),
    transform: [{ scale: gone ? 1 : interpolate(t.value, [0.55, 0.7, 0.85], [1, 1.12, 0.2], 'clamp') }],
    textShadowRadius: interpolate(t.value, [0.5, 0.7], [0, 22], 'clamp'),
  }));
  return <Animated.Text numberOfLines={1} style={[{ color: '#fff', fontSize: 54, fontFamily: font.bold, textAlign: 'center', textShadowColor: '#8B5CF6', overflow: 'hidden' }, st]}>{ch}</Animated.Text>;
}

/** Animation d'ouverture : HOLMOS -> faisceaux -> H et M s'effacent -> OLOS s'illumine -> orbe -> flash plein écran. ~3,4 s. */
export function Splash({ onDone }: { onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const t = useSharedValue(0);
  useEffect(() => {
    play('scan');
    t.value = withTiming(1, { duration: 3400, easing: Easing.inOut(Easing.quad) }, (fin) => { if (fin) { runOnJS(hSuccess)(); runOnJS(onDone)(); } });
  }, []);
  const orbR = useDerivedValue(() => interpolate(t.value, [0.7, 0.85, 0.97], [0, 38, Math.hypot(W, H)], 'clamp'));
  const orbCols = useDerivedValue(() => [t.value > 0.88 ? '#EDE9FE' : '#FFFFFF', '#8B5CF6', '#8B5CF600']);
  const root = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0.95, 1], [1, 0], 'clamp') }));
  const beams = Array.from({ length: 18 }, (_, i) => (i / 18) * Math.PI * 2 + 0.2);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#07070D', zIndex: 100 }, root]} pointerEvents="auto">
      <Canvas style={StyleSheet.absoluteFill}>
        {beams.map((a, i) => <Beam key={i} t={t} angle={a} W={W} H={H} />)}
        <Circle cx={W / 2} cy={H / 2} r={orbR}>
          <RadialGradient c={vec(W / 2, H / 2)} r={orbR} colors={orbCols} positions={[0.0, 0.45, 1]} />
        </Circle>
      </Canvas>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
        <View style={{ flexDirection: 'row' }}>{LETTERS.map((ch, i) => <Letter key={i} ch={ch} i={i} t={t} />)}</View>
      </View>
    </Animated.View>
  );
}
