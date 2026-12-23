import React, { useCallback, useEffect, useMemo } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { BackHandler, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import Animated, { Easing, SharedValue, runOnJS, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SERRE_SPORT_SVG, SERRE_SPORT_SWAY } from '../scenes/serreSport';
import { Stage } from '../serrePages';
import { hTick } from '../haptics';
import { touchedLeftEdge } from '../nav/transitions';
import { c, font, useReveal } from '../ui';

/** Couleurs de lumière des pages Sport (une par onglet, par finisher ou par muscle). */
export const LIGHT = { violet: '#B9A3FF', coral: '#F08A6C', mint: '#8FD9B6', blue: '#8EC5F5', pink: '#E8A1C4', teal: '#6FD3D9' } as const;

/** Mélange une couleur avec le fond des cartes (fond de carte teinté, opaque). */
export function tint(hex: string, k = 0.1) {
  const n = parseInt(hex.slice(1), 16), base = [12, 14, 15];
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(base[i] + (v - base[i]) * k)).join(',')})`;
}

/**
 * Pages qu'on balaie du doigt, de partout sur l'écran. `p` est la position (0, 1, 2…), suivie en direct pendant le geste :
 * la lumière et les onglets se règlent dessus. Tout le mouvement reste sur le fil d'interface.
 */
export function useSwipePages(n: number, index: number, onChange: (i: number) => void) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(-index * width), start = useSharedValue(0), dragged = useSharedValue(0);
  useEffect(() => { x.value = -index * width; }, [width]);
  const show = (i: number) => { hTick(); onChange(i); };
  // Un balayage qui part d'un bouton ne doit pas aussi l'actionner (deux pages d'un coup).
  const go = (i: number) => { if (Date.now() - dragged.value < 250) return; x.value = withTiming(-i * width, { duration: 280, easing: Easing.bezier(0.22, 1, 0.36, 1) }); onChange(i); };
  // Android garde pour lui le balayage qui part du bord gauche (retour). Ici, il montre la page précédente ;
  // sur la première, ou avec le bouton retour, on quitte normalement.
  useFocusEffect(useCallback(() => {
    const s = BackHandler.addEventListener('hardwareBackPress', () => { if (index < 1 || !touchedLeftEdge()) return false; hTick(); go(index - 1); return true; });
    return () => s.remove();
  }, [index, width]));
  const pan = useMemo(() => Gesture.Pan().activeOffsetX([-14, 14]).failOffsetY([-12, 12])
    .onBegin(() => { start.value = x.value; })
    .onUpdate((e) => {
      dragged.value = Date.now();
      const v = start.value + e.translationX, min = -(n - 1) * width;
      x.value = v > 0 ? v * 0.28 : v < min ? min + (v - min) * 0.28 : v;
    })
    .onEnd((e) => {
      dragged.value = Date.now();
      const from = Math.round(-start.value / width), moved = start.value - x.value;
      const step = moved > width * 0.2 || e.velocityX < -520 ? 1 : moved < -width * 0.2 || e.velocityX > 520 ? -1 : 0;
      const to = Math.max(0, Math.min(n - 1, from + step));
      x.value = withSpring(-to * width, { damping: 26, stiffness: 260, mass: 0.9, overshootClamping: true, velocity: e.velocityX });
      if (to !== from) runOnJS(show)(to);
    }), [width, n]);
  const p = useDerivedValue(() => -x.value / width);
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return { width, pan, p, strip, go };
}

/** Bande des pages côte à côte ; la hauteur est celle de la page affichée. */
export function SwipeStrip({ pages, strip, width, height, onHeight }: { pages: React.ReactNode[]; strip: any; width: number; height?: number; onHeight: (i: number, h: number) => void }) {
  return (
    <View style={{ marginHorizontal: -16, height: height || undefined, overflow: 'hidden' }}>
      <Animated.View style={[{ flexDirection: 'row', alignItems: 'flex-start', width: width * pages.length }, strip]}>
        {pages.map((body, i) => <View key={i} style={{ width, paddingHorizontal: 16 }}><View onLayout={(e) => onHeight(i, Math.ceil(e.nativeEvent.layout.height))}>{body}</View></View>)}
      </Animated.View>
    </View>);
}

/** Visible seulement quand sa page est la page courante (fondu qui suit le doigt). */
export function Near({ p, i, children, style }: { p: SharedValue<number>; i: number; children?: React.ReactNode; style?: any }) {
  const a = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.abs(p.value - i)) }));
  return <Animated.View pointerEvents="none" style={[style ?? StyleSheet.absoluteFill, a]}>{children}</Animated.View>;
}

const Wash = React.memo(function Wash({ col, id }: { col: string; id: string }) {
  return (
    <Svg width="100%" height="100%">
      <Defs><RadialGradient id={id} cx="50%" cy="56%" rx="56%" ry="50%"><Stop offset="0" stopColor={col} stopOpacity={0.42} /><Stop offset="0.55" stopColor={col} stopOpacity={0.15} /><Stop offset="1" stopColor={col} stopOpacity={0} /></RadialGradient></Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>);
});

/** La capsule de la page Sport : le même décor, avec une lumière dont la couleur suit la page courante. */
export function CapsuleStage({ colors, p, children }: { colors: string[]; p: SharedValue<number>; children: (k: number, Y: (y: number) => number, W: number) => React.ReactNode }) {
  const r = useReveal({ color: c.accentSoft, dur: 1700, point: (x, y, w) => ({ x: x + w / 2, y: y + 180 }) });
  return (
    <Stage xml={SERRE_SPORT_SVG} y0={60} band={392} full={500} rref={r.ref} sway={SERRE_SPORT_SWAY} v={r.v}>
      {(k, Y, W) => (<>
        <Svg pointerEvents="none" width={W} height={392 * k} viewBox="0 60 390 392" style={{ position: 'absolute' }}>
          <Defs><RadialGradient id="cap" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#0A0910" stopOpacity={0.96} /><Stop offset="0.55" stopColor="#0A0910" stopOpacity={0.86} /><Stop offset="1" stopColor="#0A0910" stopOpacity={0} /></RadialGradient></Defs>
          <Ellipse cx={195} cy={270} rx={130} ry={168} fill="url(#cap)" />
        </Svg>
        {colors.map((col, i) => <Near key={i} p={p} i={i}><Wash col={col} id={`w${i}`} /></Near>)}
        {children(k, Y, W)}
      </>)}
    </Stage>);
}

/** Titre de page dans l'en-tête : une ligne de contexte puis le nom, dans la police maison. */
export const StageTitle = ({ title, sub }: { title: string; sub?: string }) => (
  <View style={{ justifyContent: 'center' }}>
    {sub ? <Text numberOfLines={1} style={{ color: '#C6C1D3', fontFamily: font.regular, fontSize: 12.5 }}>{sub}</Text> : null}
    <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={{ color: c.text, fontFamily: font.display, fontSize: 24, lineHeight: 30 }}>{title}</Text>
  </View>);
