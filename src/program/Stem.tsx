import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, SharedValue, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { StageOlos } from '../orb/StageOlos';
import { hTick } from '../haptics';
import { c, font, useReveal } from '../ui';

const FERN = require('../../assets/plants/fougere.webp');
/** Dessin en unités de 390 de large : une tige, six semaines, du bas à gauche vers le haut à droite. */
const P = [[40, 306], [104, 268], [168, 224], [232, 178], [296, 134], [350, 182]];
const SEG = ['C70 291 80 281 104 268', 'C128 255 150 238 168 224', 'C186 210 210 192 232 178', 'C254 164 274 138 296 134', 'C318 130 340 146 350 182'];
const LEAVES: [number, number, number, number, string][] = [[58, 296, -70, 0.8, '#3FAE82'], [84, 281, 60, 0.8, '#2E8A66'], [122, 256, -75, 1, '#57C79A'], [146, 240, 55, 0.95, '#3FAE82'], [186, 210, -72, 1, '#57C79A'], [212, 192, 52, 0.95, '#3FAE82'], [250, 164, -74, 0.9, '#57C79A'], [276, 146, 50, 0.9, '#2E8A66']];
const HT = 352, OL = 84;
/** Centre d'Olos à côté de la semaine en cours, sans cacher un numéro. */
const OLOS: [number, number][] = [[52, 238], [76, 196], [134, 158], [196, 112], [252, 66], [318, 112]];

/** Le cycle sur une tige : la partie faite est verte et feuillue, la suite en pointillés. On touche une semaine pour la voir. */
export function Stem({ now, sel, onSel, onOlos }: { now: number | null; sel: number; onSel: (w: number) => void; onOlos: (x: number, y: number) => void }) {
  const W = useWindowDimensions().width, k = W / 390, at = now ?? 0;
  const r = useReveal({ color: c.mint, dur: 1100 });
  const [ox, oy] = OLOS[at];
  return (
    <View ref={r.ref} collapsable={false} onLayout={(e) => onOlos(ox * k, 60 + e.nativeEvent.layout.y + oy * k)} style={{ height: HT * k, marginHorizontal: -16 }}>
      <Image source={FERN} fadeDuration={0} resizeMode="contain" style={{ position: 'absolute', right: -70 * k, bottom: -60 * k, width: 150 * k, height: 250 * k, opacity: 0.4 }} />
      <Svg pointerEvents="none" width={W} height={HT * k} viewBox={`0 0 390 ${HT}`} style={{ position: 'absolute' }}>
        <Defs><LinearGradient id="stm" x1="0" y1="1" x2="1" y2="0"><Stop offset="0" stopColor="#2E8A66" /><Stop offset="1" stopColor="#8FE3BC" /></LinearGradient></Defs>
        <Path d={`M40 306 ${SEG.join(' ')}`} fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth={4} strokeLinecap="round" strokeDasharray="1 11" />
        {at > 0 ? <Path d={`M40 306 ${SEG.slice(0, at).join(' ')}`} fill="none" stroke="url(#stm)" strokeWidth={6} strokeLinecap="round" /> : null}
      </Svg>
      {LEAVES.slice(0, at * 2).map((l, i) => <LeafV key={i} l={l} k={k} i={i} v={r.v} />)}
      <View style={{ position: 'absolute', left: ox * k - OL / 2, top: oy * k - OL / 2 }}><StageOlos route="SportCycle" size={OL} bandana /></View>
      {P.map(([x, y], i) => <Node key={i} i={i} left={x * k - 26} top={y * k - 26} on={i === sel} done={now != null && i < now} here={i === now} onPress={() => { hTick(); onSel(i); }} />)}
      <Text allowFontScaling={false} pointerEvents="none" style={{ position: 'absolute', right: 6, top: 210 * k, width: 72, textAlign: 'center', color: '#9ADAF5', fontFamily: font.semi, fontSize: 12, lineHeight: 15 }}>Semaine légère</Text>
    </View>);
}
function LeafV({ l, k, i, v }: { l: (typeof LEAVES)[number]; k: number; i: number; v: SharedValue<number> }) {
  const [x, y, a, s, col] = l, w = 52 * s * k, h = 32 * s * k;
  const st = useAnimatedStyle(() => { const g = Math.max(0, Math.min(1, (v.value - 0.12 * i * 0.6) / 0.4)); return { opacity: g, transform: [{ rotate: `${a}deg` }, { scale: 0.3 + 0.7 * g }] }; });
  // la feuille tourne autour de son pied (bord gauche)
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x * k, top: y * k - h / 2, width: w, height: h, transformOrigin: '0% 50%' } as any, st]}><Svg width={w} height={h} viewBox="0 -18 52 32"><Path d="M0 0 C10 -16 34 -18 50 -4 C36 10 12 12 0 0Z" fill={col} /><Path d="M0 0 L46 -4" stroke="#0B1B15" strokeOpacity={0.5} /></Svg></Animated.View>;
}
function Node({ i, left, top, on, done, here, onPress }: { i: number; left: number; top: number; on: boolean; done: boolean; here: boolean; onPress: () => void }) {
  const v = useSharedValue(on ? 1 : 0);
  React.useEffect(() => { v.value = withSpring(on ? 1 : 0, { damping: 12, stiffness: 180 }); }, [on]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.36 * v.value }] }));
  const easy = i === 5, bg = on ? '#EFE8FF' : done ? '#2E8A66' : easy ? '#2F6E8C' : '#1B1926', bd = on ? '#FFFFFF' : done ? '#8FE3BC' : easy ? '#9ADAF5' : here ? '#C9B8FF' : 'rgba(255,255,255,0.38)';
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Semaine ${i + 1}${here ? ', en cours' : done ? ', faite' : easy ? ', plus légère' : ''}`} onPress={onPress} style={{ position: 'absolute', left, top, width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[st.node, { backgroundColor: bg, borderColor: bd }, a]}><Text allowFontScaling={false} style={{ color: on ? '#150F22' : '#FFFFFF', fontFamily: font.semi, fontSize: 13 }}>{i + 1}</Text></Animated.View>
    </Pressable>);
}

/** Les six semaines en petit, pour la page Sport. */
export const Dots6 = ({ now }: { now: number | null }) => (
  <View style={{ flexDirection: 'row', gap: 5 }}>{[0, 1, 2, 3, 4, 5].map((i) => <View key={i} style={{ width: i === now ? 18 : 8, height: 8, borderRadius: 4, backgroundColor: now != null && i < now ? '#5FBF93' : i === now ? '#EFE8FF' : i === 5 ? 'rgba(154,218,245,0.55)' : 'rgba(255,255,255,0.2)' }} />)}</View>);

/** Charge passée (trait plein) et prévue (pointillés). Un seul dessin fixe par exercice. */
export const Curve = React.memo(function Curve({ past, next, easy }: { past: { w: number; kg: number }[]; next: { w: number; kg: number }[]; easy: number | null }) {
  const W = useWindowDimensions().width - 32, H = 250, x0 = 18, sx = (W - 2 * x0) / 10;
  const all = [...past, ...next].map((p) => p.kg), lo = Math.min(...all), hi = Math.max(...all), pad = Math.max(2, (hi - lo) * 0.14);
  const X = (w: number) => x0 + (w + 5) * sx, Y = (kg: number) => 216 - ((kg - lo + pad) / (hi - lo + 2 * pad)) * 172;
  const line = (q: { w: number; kg: number }[]) => q.map((p, i) => `${i ? 'L' : 'M'}${X(p.w).toFixed(1)} ${Y(p.kg).toFixed(1)}`).join(' ');
  const cur = past[past.length - 1], end = next.reduce((a, p) => (p.kg >= a.kg ? p : a), next[0]), kgT = (v: number) => `${String(v).replace('.', ',')} kg`;
  return (
    <Animated.View entering={FadeIn.duration(260)} accessible accessibilityLabel={`Aujourd'hui ${kgT(cur.kg)}. Prévision dans ${end.w} semaines : ${kgT(end.kg)}.`}>
      {easy != null ? <View style={{ position: 'absolute', left: X(easy) - 17, top: 22, width: 34, height: 204, borderRadius: 12, backgroundColor: 'rgba(154,218,245,0.13)' }} /> : null}
      <Svg width={W} height={H}>
        <Defs><LinearGradient id="crv" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#9B7BFF" stopOpacity={0.5} /><Stop offset="1" stopColor="#9B7BFF" stopOpacity={0} /></LinearGradient></Defs>
        {past.length > 1 ? <Path d={`${line(past)} L${X(cur.w)} 226 L${X(past[0].w)} 226Z`} fill="url(#crv)" /> : null}
        <Path d={line(past)} fill="none" stroke="#C9B8FF" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
        <Path d={line([cur, ...next])} fill="none" stroke="#EFE8FF" strokeOpacity={0.6} strokeWidth={2.5} strokeDasharray="2 7" strokeLinecap="round" />
        {past.map((p) => <Path key={p.w} d={dot(X(p.w), Y(p.kg), 4.5)} fill="#EFE8FF" />)}
        {next.map((p) => <Path key={p.w} d={dot(X(p.w), Y(p.kg), 4)} fill="#17131F" stroke={p.w === easy ? '#9ADAF5' : '#C9B8FF'} strokeWidth={2} />)}
        <Path d={dot(X(cur.w), Y(cur.kg), 13)} fill="#B9A3FF" opacity={0.3} />
      </Svg>
      {easy != null ? <Text allowFontScaling={false} style={[st.ax, { left: X(easy) - 30, width: 60, top: 3, textAlign: 'center', color: '#9ADAF5' }]}>Légère</Text> : null}
      <Text allowFontScaling={false} style={[st.ax, { left: Math.min(W - 90, X(end.w) - 45), width: 90, top: Math.max(0, Y(end.kg) - 27), textAlign: X(end.w) > W - 50 ? 'right' : 'center', color: '#EFE8FF', fontFamily: font.semi, fontSize: 14 }]}>{kgT(end.kg)}</Text>
      <Text allowFontScaling={false} style={[st.ax, { left: 0, bottom: 0 }]}>Il y a 5 sem.</Text>
      <Text allowFontScaling={false} style={[st.ax, { left: X(0) - 50, width: 100, bottom: 0, textAlign: 'center', color: '#EFE8FF' }]}>Aujourd'hui</Text>
      <Text allowFontScaling={false} style={[st.ax, { right: 0, bottom: 0 }]}>Dans 5 sem.</Text>
    </Animated.View>);
});
const dot = (x: number, y: number, r: number) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const st = StyleSheet.create({
  node: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  ax: { position: 'absolute', color: '#B9B4C8', fontFamily: font.regular, fontSize: 12 },
});
