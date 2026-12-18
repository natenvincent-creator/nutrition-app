import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextStyle, View, useWindowDimensions } from 'react-native';
import Animated, { SharedValue, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { font } from './ui';

/**
 * La serre vit avec l'heure : quatre lumières (aube, jour, crépuscule, nuit) qui teintent le fond et le toit,
 * et une intensité qui monte avec la journée remplie (Olos recharge la serre repas après repas).
 */
export type Phase = 'aube' | 'jour' | 'crepuscule' | 'nuit';
export type Daylight = { phase: Phase; sky: [string, string, string]; light: string; lightX: number; lightY: number; second: string; frame: string };

const LIGHTS: Record<Phase, Daylight> = {
  aube: { phase: 'aube', sky: ['#1B1320', '#0D0A11', '#07060A'], light: '#F2A6C0', lightX: 0.0, lightY: 0.32, second: '#B9A3FF', frame: 'rgba(255,215,228,0.26)' },
  jour: { phase: 'jour', sky: ['#17151C', '#0C0B10', '#07060A'], light: '#FFF0D6', lightX: 0.5, lightY: -0.04, second: '#9B7BFF', frame: 'rgba(255,246,228,0.30)' },
  crepuscule: { phase: 'crepuscule', sky: ['#1C1113', '#0C0A0E', '#07060A'], light: '#E9A35E', lightX: 1.0, lightY: 0.22, second: '#9B7BFF', frame: 'rgba(245,205,160,0.26)' },
  nuit: { phase: 'nuit', sky: ['#100C1E', '#09080C', '#050409'], light: '#7C52FF', lightX: 0.1, lightY: 0.02, second: '#5B6BFF', frame: 'rgba(190,175,255,0.24)' },
};
export const phaseAt = (h: number): Phase => (h >= 5 && h < 9 ? 'aube' : h >= 9 && h < 17 ? 'jour' : h >= 17 && h < 21 ? 'crepuscule' : 'nuit');

/** Lumière du moment, mise à jour toutes les 5 minutes. */
export function useDaylight(): Daylight {
  const [h, setH] = useState(() => new Date().getHours());
  useEffect(() => { const t = setInterval(() => setH(new Date().getHours()), 5 * 60 * 1000); return () => clearInterval(t); }, []);
  return LIGHTS[phaseAt(h)];
}

const PANES = 6;
/**
 * Le toit de la serre : deux arches et des montants fins. Une vitre s'allume par sixième de journée remplie,
 * dans la couleur de l'heure. Les vitres s'allument l'une après l'autre quand Olos envoie son énergie.
 */
export function SerreRoof({ progress, v, height = 150 }: { progress: number; v?: SharedValue<number>; height?: number }) {
  const { width: W } = useWindowDimensions();
  const d = useDaylight();
  const lit = Math.max(0, Math.min(PANES, Math.round(progress * PANES)));
  const H = height, x0 = -10, x1 = W + 10, cx = W / 2;
  // Deux arches (paraboles) : extérieure et intérieure ; les montants tombent de l'une à l'autre.
  const yA = (x: number) => H * 0.74 - (H * 0.74 - H * 0.12) * (1 - ((x - cx) / (cx + 10)) ** 2);
  const yB = (x: number) => yA(x) + H * 0.22;
  const arch = (f: (x: number) => number) => { let s = `M${x0} ${f(x0)}`; for (let i = 1; i <= 24; i++) { const x = x0 + ((x1 - x0) * i) / 24; s += ` L${x.toFixed(1)} ${f(x).toFixed(1)}`; } return s; };
  const cols = Array.from({ length: PANES + 1 }, (_, i) => x0 + ((x1 - x0) * i) / PANES);
  const pane = (i: number) => {
    const a = cols[i], b = cols[i + 1], n = 6; let s = `M${a} ${yA(a)}`;
    for (let k = 1; k <= n; k++) { const x = a + ((b - a) * k) / n; s += ` L${x.toFixed(1)} ${yA(x).toFixed(1)}`; }
    for (let k = n; k >= 0; k--) { const x = a + ((b - a) * k) / n; s += ` L${x.toFixed(1)} ${yB(x).toFixed(1)}`; }
    return s + 'Z';
  };
  // Ordre d'allumage : du côté d'où vient la lumière.
  const order = Array.from({ length: PANES }, (_, i) => (d.lightX > 0.6 ? PANES - 1 - i : i));
  return (
    <View pointerEvents="none" style={{ height: H, marginHorizontal: -16, marginTop: -8 }}>
      <Svg width={W} height={H}>
        <Defs>
          <SvgGradient id="pane" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={d.light} stopOpacity={0.24} /><Stop offset="1" stopColor={d.light} stopOpacity={0.08} /></SvgGradient>
        </Defs>
        {order.slice(0, lit).map((i, k) => <PaneLit key={i} d={pane(i)} v={v} k={k} />)}
        <Path d={arch(yA)} stroke={d.frame} strokeWidth={1} fill="none" />
        <Path d={arch(yB)} stroke={d.frame} strokeWidth={1} fill="none" />
        {cols.slice(1, -1).map((x) => <Path key={x} d={`M${x} ${yA(x)} L${x} ${yB(x) + H * 0.12}`} stroke={d.frame} strokeWidth={1} />)}
      </Svg>
    </View>);
}
const APath = Animated.createAnimatedComponent(Path);
function PaneLit({ d, v, k }: { d: string; v?: SharedValue<number>; k: number }) {
  const props = useAnimatedProps(() => ({ opacity: v ? Math.max(0, Math.min(1, (v.value - 0.15 - k * 0.1) / 0.25)) : 1 }));
  return <APath d={d} fill="url(#pane)" animatedProps={props} />;
}

/**
 * Grand chiffre Holmos : police Lumen (avec sa fente), et la lumière d'Olos qui court dans la fente
 * quand son fluide arrive (`v` de 0 à 1), puis reste allumée doucement.
 */
export function SeamNumber({ value, size = 64, v, color = '#F3F1F8', glow = '#C9B8FF', style }: { value: string; size?: number; v?: SharedValue<number>; color?: string; glow?: string; style?: TextStyle }) {
  // Bande de la fente : entre 0,300 et 0,322 em au-dessus de la ligne de base (ascendante 0,9 em).
  const top = size * (0.9 - 0.322), band = Math.max(1.2, size * 0.022);
  const lit = useAnimatedStyle(() => {
    const x = v ? v.value : 0.9;
    // éclat bref à l'arrivée du fluide, puis lueur stable
    const o = x < 0.55 ? 0 : x < 0.8 ? (x - 0.55) / 0.25 : 1 - 0.35 * ((x - 0.8) / 0.2);
    return { opacity: Math.max(0, Math.min(1, o)) };
  });
  const t: TextStyle = { fontSize: size, lineHeight: size * 1.16, includeFontPadding: false, color } as TextStyle;
  return (
    <View style={style}>
      <Text style={[t, { fontFamily: font.num }]}>{value}</Text>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: -4, top, height: band, overflow: 'hidden' }, lit]}>
        <Text style={[t, { fontFamily: font.displayLight, color: glow, position: 'absolute', left: 0, top: -top, textShadowColor: '#9B7BFF', textShadowRadius: 6 }]}>{value}</Text>
      </Animated.View>
    </View>);
}
