import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { PointsBar } from '../scan/ScoreCloche';
import { Counted, c, font } from '../ui';

const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
export const soft = '#B9B4C8';
export const nf = (x: number) => Math.round(x).toLocaleString('fr-FR');

/** Un départ, une seule fois, quand la carte arrive à l'écran. */
function useArrive(on: boolean, ms: number, delay = 120) {
  const v = useSharedValue(0);
  useEffect(() => { if (on && v.value === 0) v.value = withDelay(delay, withTiming(1, { duration: ms, easing: Easing.inOut(Easing.cubic) })); }, [on]);
  return v;
}

/** La semaine sous cloche : la sève monte jusqu'à la note. */
export function WeekCloche({ score, color, on }: { score: number; color: string; on: boolean }) {
  const W = 124, H = 146, v = useArrive(on, 1500);
  const sap = useAnimatedStyle(() => ({ transform: [{ translateY: H * (1 - cl(v.value) * (0.04 + (0.9 * score) / 100)) }] }));
  return (
    <View accessible accessibilityLabel={`Note de la semaine : ${score} sur 100`} style={{ width: W + 18 }}>
      <View style={{ width: W, height: H, alignSelf: 'center', borderTopLeftRadius: W / 2, borderTopRightRadius: W / 2, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, borderWidth: 1.5, borderColor: 'rgba(217,207,245,0.75)', backgroundColor: 'rgba(20,18,30,0.42)', overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: H, borderTopWidth: 2, borderTopColor: '#FFFFFF', opacity: 0.62 }, sap]}><LinearGradient colors={['#C3AEFF', '#8E6BFF', '#4A2FB0']} locations={[0, 0.35, 1]} style={{ flex: 1 }} /></Animated.View>
        <View style={{ position: 'absolute', left: 13, top: 48, bottom: 26, width: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)' }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 14 }}>
          <Counted value={score} v={v} from={0} to={1}>{(n) => <Text allowFontScaling={false} style={{ color: c.text, fontFamily: font.num, fontSize: 54, lineHeight: 60 }}>{n}</Text>}</Counted>
          <Text allowFontScaling={false} style={{ color: '#E4E0EE', fontFamily: font.regular, fontSize: 13 }}>sur 100</Text>
        </View>
      </View>
      <LinearGradient colors={['#3B364B', '#D6CDEE', '#3B364B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 9, borderRadius: 3 }} />
    </View>);
}

/** Une ligne de points : intitulé, points obtenus, barre. */
export function PartRow({ label, got, max, on, i }: { label: string; got: number; max: number; on: boolean; i: number }) {
  const k = got / max;
  return (
    <View style={{ marginTop: i ? 13 : 0 }}>
      <View style={st.between}><Text style={st.row}>{label}</Text><Text style={st.val}>{got}<Text style={{ color: soft, fontFamily: font.regular }}> / {max}</Text></Text></View>
      <PointsBar pct={on ? k : 0} color={c.accentSoft} delay={300 + i * 110} />
    </View>);
}

/** Sept colonnes, une par jour, face à l'objectif en pointillé. Un jour non noté reste en creux. */
export function DayColumns({ days, target, on }: { days: { label: string; v: number }[]; target: number; on: boolean }) {
  const H = 118, max = Math.max(target * 1.15, ...days.map((d) => d.v), 1);
  return (
    <View>
      <View style={{ height: H, flexDirection: 'row' }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: H * (1 - target / max), borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.5)' }} />
        {days.map((d, i) => <Column key={i} h={(d.v / max) * H} good={d.v >= target * 0.9 && d.v <= target * 1.12} none={!d.v} on={on} i={i} label={`${d.label} : ${d.v ? `${nf(d.v)} kcal` : 'rien de noté'}`} />)}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 8 }}>{days.map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', color: soft, fontFamily: font.regular, fontSize: 12.5 }}>{d.label.charAt(0).toUpperCase()}</Text>)}</View>
    </View>);
}
function Column({ h, good, none, on, i, label }: { h: number; good: boolean; none: boolean; on: boolean; i: number; label: string }) {
  const g = useSharedValue(0);
  useEffect(() => { if (on) g.value = withDelay(120 + i * 60, withSpring(1, { damping: 16, stiffness: 90 })); }, [on]);
  const a = useAnimatedStyle(() => ({ transform: [{ scaleY: Math.max(0.01, g.value) }] }));
  return (
    <View accessible accessibilityLabel={label} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
      <Animated.View style={[{ width: 24, height: Math.max(h, 6), borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, overflow: 'hidden', transformOrigin: '50% 100%' } as any, a]}>
        <LinearGradient colors={none ? ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.12)'] : good ? ['#BFF0D8', '#3F7F68'] : ['#B9A3FF', '#4B3B8C']} style={{ flex: 1 }} />
      </Animated.View>
    </View>);
}

/** Haut de page : les six étapes, à toucher ou à faire défiler. */
export function Steps({ names, page, onGo }: { names: string[]; page: number; onGo: (i: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 5, paddingHorizontal: 16 }}>
      {names.map((n, i) => (
        <Pressable key={n} accessibilityRole="tab" accessibilityState={{ selected: i === page }} accessibilityLabel={n} onPress={() => onGo(i)} style={{ flex: 1, height: 44, justifyContent: 'center' }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: i === page ? c.accentSoft : i < page ? 'rgba(201,184,255,0.45)' : 'rgba(255,255,255,0.14)' }} />
        </Pressable>))}
    </View>);
}

export const st = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, marginBottom: 7 },
  row: { flexShrink: 1, color: c.text, fontFamily: font.medium, fontSize: 14.5 },
  val: { color: c.text, fontFamily: font.semi, fontSize: 14.5 },
  h: { color: c.text, fontFamily: font.display, fontSize: 19 },
  small: { color: soft, fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  body: { color: '#DAD6E6', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21 },
  big: { color: c.text, fontFamily: font.num, fontSize: 34, lineHeight: 40 },
});
