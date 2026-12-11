import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Canvas, Circle, Group, RadialGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, interpolateColor, runOnJS, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { INPUT_ROUTES, useOrb } from './OrbContext';
import { tapLine } from '../services/coach';
import { hTap, hWarn } from '../haptics';
import { c, font } from '../ui';

const BOX = 120, HIT = 64;
const MOOD_IDX = { ok: 0, late: 1, angry: 2 } as const;

/**
 * Olos : orbe d'énergie globale, coach IA.
 * - Apparence constante (jamais d'évolution), intensité = avancement ; couleur violet -> orange -> rouge si retard.
 * - Se cache à moitié dans un coin après quelques secondes, sort au toucher ; glisser = changer de coin.
 * - Écrans de saisie : simple lueur discrète. Section Sport : bandana de coach.
 * - Une seule animation Reanimated en boucle (pas de timer JS) : économe en batterie.
 */
export function Olos() {
  const { progress, mood, route, message, say, px, py } = useOrb();
  const { width: W, height: H } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const compact = INPUT_ROUTES.includes(route) || route === 'Profil';
  const coach = route === 'Sport' || route === 'Séance';
  const corners = [
    { x: 4, y: ins.top + 56 }, { x: W - BOX - 4, y: ins.top + 56 },
    { x: 4, y: H - ins.bottom - 220 }, { x: W - BOX - 4, y: H - ins.bottom - 220 },
  ];
  const [corner, setCorner] = useState(3);
  const hidden = useSharedValue(1);
  const x = useSharedValue(corners[3].x), y = useSharedValue(corners[3].y);
  const breath = useSharedValue(0), pulse = useSharedValue(0), shake = useSharedValue(0);
  const moodV = useSharedValue(0), inten = useSharedValue(0.25);
  const hideTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => { breath.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true); }, []);
  useEffect(() => { moodV.value = withTiming(MOOD_IDX[mood], { duration: 1200 }); }, [mood]);
  useEffect(() => { inten.value = withTiming(0.25 + 0.75 * Math.max(0, Math.min(1, progress)), { duration: 1200 }); }, [progress]);
  useEffect(() => { // repositionne si la taille change
    x.value = withSpring(corners[corner].x); y.value = withSpring(corners[corner].y);
  }, [W, H, corner, ins.top, ins.bottom]);
  const scheduleHide = () => { if (hideTimer.current) clearTimeout(hideTimer.current); hideTimer.current = setTimeout(() => { hidden.value = withTiming(1, { duration: 700 }); }, 9000); };
  useEffect(() => { hidden.value = 1; return () => hideTimer.current && clearTimeout(hideTimer.current); }, []);
  useEffect(() => { if (message) { hidden.value = withTiming(0, { duration: 400 }); scheduleHide(); } }, [message]);
  useEffect(() => { if (mood === 'angry' && message) { shake.value = withSequence(withTiming(1, { duration: 60 }), withRepeat(withTiming(-1, { duration: 80 }), 6, true), withTiming(0, { duration: 80 })); } }, [message]);

  const react = () => {
    hTap(); if (mood !== 'ok') hWarn();
    hidden.value = withTiming(0, { duration: 300 }); scheduleHide();
    pulse.value = withSequence(withTiming(1, { duration: 150 }), withTiming(0, { duration: 700 }));
    say(tapLine(mood), mood === 'ok' ? 'tap' : 'warn');
  };
  const snap = (fx: number, fy: number) => {
    const best = corners.map((p, i) => ({ i, d: (p.x - fx) ** 2 + (p.y - fy) ** 2 })).sort((a, b) => a.d - b.d)[0].i;
    setCorner(best); scheduleHide();
  };
  const tap = Gesture.Tap().onEnd(() => runOnJS(react)());
  const pan = Gesture.Pan().minDistance(8)
    .onChange((e) => { x.value += e.changeX; y.value += e.changeY; hidden.value = 0; })
    .onEnd(() => runOnJS(snap)(x.value, y.value));
  const gesture = Gesture.Race(pan, tap);

  const isRight = corner % 2 === 1;
  const wrap = useAnimatedStyle(() => {
    const hide = hidden.value * (compact ? 0.35 : 0.55) * BOX * 0.7;
    const dx = (isRight ? 1 : -1) * hide + shake.value * 5;
    px.value = x.value + BOX / 2; py.value = y.value + BOX / 2;
    return { transform: [{ translateX: x.value + dx }, { translateY: y.value }], opacity: interpolate(hidden.value, [0, 1], [1, compact ? 0.55 : 0.8]) };
  });
  const r = compact ? 14 : 26;
  const cx = BOX / 2, cy = BOX / 2;
  const col = useDerivedValue(() => interpolateColor(moodV.value, [0, 1, 2], [c.accent, '#F59E0B', '#EF4444']));
  const glowCols = useDerivedValue(() => [col.value, interpolateColor(moodV.value, [0, 1, 2], ['#8B5CF600', '#F59E0B00', '#EF444400'])]);
  const glowR = useDerivedValue(() => r * (1.9 + 0.9 * inten.value + 0.25 * breath.value + 0.6 * pulse.value));
  const coreR = useDerivedValue(() => r * (0.42 + 0.1 * breath.value + 0.15 * pulse.value));
  const coreO = useDerivedValue(() => (compact ? 0.5 : 0.55) + 0.45 * inten.value);
  const bodyO = useDerivedValue(() => 0.5 + 0.5 * inten.value);

  return (
    <Animated.View pointerEvents="box-none" style={[st.wrap, wrap]}>
      <Canvas style={{ width: BOX, height: BOX }} pointerEvents="none">
        <Circle cx={cx} cy={cy} r={glowR} opacity={bodyO}>
          <RadialGradient c={vec(cx, cy)} r={glowR} colors={glowCols} />
        </Circle>
        <Circle cx={cx} cy={cy} r={r * 0.85} color={col} opacity={0.9} />
        <Circle cx={cx} cy={cy} r={coreR} color="#FFFFFF" opacity={coreO} />
        {coach && !compact && (
          <Group transform={[{ rotate: -0.25 }]} origin={vec(cx, cy - r * 0.35)}>
            <RoundedRect x={cx - r * 0.95} y={cy - r * 0.55} width={r * 1.9} height={r * 0.34} r={4} color="#E11D48" />
            <RoundedRect x={cx + r * 0.7} y={cy - r * 0.45} width={r * 0.5} height={r * 0.22} r={3} color="#E11D48" />
          </Group>)}
      </Canvas>
      <GestureDetector gesture={gesture}>
        <View style={st.hit} />
      </GestureDetector>
      {message && !compact && (
        <View pointerEvents="none" style={[st.bubble, isRight ? { right: BOX - 20 } : { left: BOX - 20 }, corner < 2 ? { top: 8 } : { bottom: 8 }]}>
          <Text style={st.bubbleText}>{message}</Text>
        </View>)}
    </Animated.View>
  );
}
const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, top: 0, width: BOX, height: BOX },
  hit: { position: 'absolute', left: (BOX - HIT) / 2, top: (BOX - HIT) / 2, width: HIT, height: HIT, borderRadius: HIT / 2 },
  bubble: { position: 'absolute', width: 210, backgroundColor: 'rgba(20,18,32,0.92)', borderRadius: 16, padding: 11, borderWidth: 1, borderColor: 'rgba(139,92,246,0.5)', shadowColor: c.accent, shadowOpacity: 0.5, shadowRadius: 12 },
  bubbleText: { color: c.text, fontFamily: font.medium, fontSize: 13, lineHeight: 18 },
});
