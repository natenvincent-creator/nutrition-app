import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { Canvas, LinearGradient as SkGradient, Path as SkPath, Skia, vec } from '@shopify/react-native-skia';
import { dur, hhmm } from '../lib/suivi';
import { Decor } from './Decor';
import { perf } from '../perf';
import { c, font } from '../ui';

/** La fenêtre de la serre, la nuit : la lune suit le cintre jusqu'à la durée dormie. Le cintre plein, c'est l'objectif. Un seul passage, puis tout s'immobilise. */
export function NightSky({ label, hours, goal, bed, wake }: { label: string; hours: number | null; goal: number; bed?: number; wake?: number }) {
  const { width: W } = useWindowDimensions(), k = W / 390;
  // repères du dessin (scripts/progres/render.cjs) : centre du cintre 195,186, gouttière au rayon 148
  const R = 148 * k, cx = 195 * k, cy = 186 * k, len = Math.PI * R, pct = hours == null ? 0 : Math.max(0.02, Math.min(1, hours / goal)), M = 60 * k;
  const v = useSharedValue(0);
  useEffect(() => { v.value = withDelay(180, withTiming(pct, { duration: perf.light ? 400 : 1700, easing: Easing.inOut(Easing.cubic) })); }, [pct]);
  // l'arc se trace sur le GPU (Skia, tracé partiel) : avant, un SVG redessiné par le processeur à chaque image
  const arcPath = React.useMemo(() => Skia.Path.MakeFromSVGString(`M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy}`)!, [cx, cy, R]);
  const run = useAnimatedStyle(() => ({ transform: [{ rotate: `${-90 + 180 * v.value}deg` }] }));
  const back = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 - 180 * v.value}deg` }] })); // la lune reste droite
  const miss = hours == null ? 0 : Math.round((goal - hours) * 60);
  const gap = miss >= 60 ? dur(miss / 60) : `${miss} min`;
  const sub = hours == null ? 'Ajoute tes heures juste en dessous' : miss > 5 ? `${gap} sous ton objectif` : 'Objectif atteint';
  const d = `M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy}`;
  return (
    <View accessible accessibilityLabel={`${label} : ${hours == null ? 'pas encore notée' : dur(hours)}. ${sub}`} style={{ height: 372 * k, marginHorizontal: -16 }}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}><Decor name="fenetre" k={k} /></View>
      {hours != null && <Canvas pointerEvents="none" style={{ position: 'absolute', top: 0, width: W, height: 200 * k }}>
        <SkPath path={arcPath} style="stroke" strokeWidth={13 * k} start={0} end={v}>
          <SkGradient start={vec(cx - R, 0)} end={vec(cx + R, 0)} colors={['#6F5BE0', '#B9A6FF', '#F3EEFF']} positions={[0, 0.6, 1]} />
        </SkPath>
      </Canvas>}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - R, top: cy - R, width: R * 2, height: R * 2 }, run]}>
        <Animated.View style={[{ position: 'absolute', left: R - M / 2, top: -M / 2, width: M, height: M }, back]}><Decor name="lune" k={k} /></Animated.View>
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 66 * k, right: 66 * k, top: 116 * k, alignItems: 'center' }}>
        <Text style={st.lab}>{label}</Text>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={st.big}>{hours == null ? 'À noter' : dur(hours)}</Text>
        <Text style={[st.sub, { color: hours != null && miss <= 5 ? c.mint : '#C9D9F7' }]}>{sub}</Text>
      </View>
      {hours != null && bed != null && wake != null && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 30 * k, right: 30 * k, top: 328 * k, height: 38 * k, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={st.small}>Coucher  <Text style={st.hour}>{hhmm(bed)}</Text></Text><Text style={st.small}>Lever  <Text style={st.hour}>{hhmm(wake)}</Text></Text>
        </View>)}
    </View>);
}

/** Les 7 dernières nuits, une colonne par jour, face à l'objectif en pointillé. Toucher une colonne donne sa durée. */
export function WeekNights({ nights, goal, sel, onSel }: { nights: { date: string; day: string; hours: number | null }[]; goal: number; sel: string; onSel: (date: string) => void }) {
  const H = 112, max = Math.max(goal + 1, ...nights.map((n) => n.hours ?? 0));
  return (
    <View>
      <View style={{ height: H, flexDirection: 'row' }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: H * (1 - goal / max), borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.5)' }} />
        {nights.map((n, i) => <Column key={n.date} h={n.hours == null ? 0 : (n.hours / max) * H} on={n.date === sel} i={i} label={`${n.day}, ${n.hours == null ? 'nuit non notée' : dur(n.hours)}`} onPress={() => onSel(n.date)} />)}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 8 }}>{nights.map((n) => <Text key={n.date} style={{ flex: 1, textAlign: 'center', color: n.date === sel ? c.text : '#B9B4C8', fontFamily: n.date === sel ? font.semi : font.regular, fontSize: 12.5 }}>{n.day.charAt(0).toUpperCase()}</Text>)}</View>
    </View>);
}
function Column({ h, on, i, label, onPress }: { h: number; on: boolean; i: number; label: string; onPress: () => void }) {
  const g = useSharedValue(0);
  useEffect(() => { g.value = withDelay(i * 60, withSpring(1, { damping: 16, stiffness: 90 })); }, []);
  const a = useAnimatedStyle(() => ({ transform: [{ scaleY: Math.max(0.01, g.value) }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} style={{ flex: 1 }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: 0, alignSelf: 'center', width: 26, height: Math.max(h, 6), borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, overflow: 'hidden', transformOrigin: '50% 100%' } as any, a]}>
        <LinearGradient colors={!h ? ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.1)'] : on ? ['#EFE8FF', '#9B7BFF'] : ['#8E88E6', '#3B386E']} style={{ flex: 1 }} />
      </Animated.View>
    </Pressable>);
}

const st = StyleSheet.create({
  lab: { color: '#D5D0E2', fontFamily: font.regular, fontSize: 13.5 },
  big: { color: c.text, fontFamily: font.num, fontSize: 56, lineHeight: 64 },
  sub: { fontFamily: font.regular, fontSize: 13.5, textAlign: 'center' },
  hour: { color: c.text, fontFamily: font.semi, fontSize: 16 },
  small: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 13 },
});
