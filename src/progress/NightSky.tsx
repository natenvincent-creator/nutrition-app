import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Path, Stop } from 'react-native-svg';
import { dur, hhmm } from '../lib/suivi';
import { perf } from '../perf';
import { c, font } from '../ui';

const AP = Animated.createAnimatedComponent(Path);
export const SKY_H = 336;
const STARS = [[0.1, 26, 1.4], [0.23, 12, 1.2], [0.38, 30, 1], [0.64, 10, 1.4], [0.85, 24, 1.2], [0.94, 76, 1.5], [0.06, 104, 1.2], [0.31, 92, 1], [0.72, 84, 1.2], [0.52, 58, 0.9]];

/** Le ciel de la nuit : la lune parcourt l'arc jusqu'à la durée dormie. L'arc plein, c'est l'objectif. Un seul passage, puis tout s'immobilise. */
export function NightSky({ label, hours, goal, bed, wake }: { label: string; hours: number | null; goal: number; bed?: number; wake?: number }) {
  const { width: W } = useWindowDimensions();
  const R = Math.min(150, W / 2 - 44), cx = W / 2, cy = 208, len = Math.PI * R, pct = hours == null ? 0 : Math.max(0.02, Math.min(1, hours / goal));
  const v = useSharedValue(0);
  useEffect(() => { v.value = withDelay(180, withTiming(pct, { duration: perf.light ? 400 : 1700, easing: Easing.inOut(Easing.cubic) })); }, [pct]);
  const arc = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - v.value) }));
  const run = useAnimatedStyle(() => ({ transform: [{ rotate: `${-90 + 180 * v.value}deg` }] }));
  const back = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 - 180 * v.value}deg` }] })); // la lune reste droite
  const miss = hours == null ? 0 : Math.round((goal - hours) * 60);
  const gap = miss >= 60 ? dur(miss / 60) : `${miss} min`;
  const sub = hours == null ? 'Ajoute tes heures juste en dessous' : miss > 5 ? `${gap} sous ton objectif` : 'Objectif atteint';
  const d = `M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy}`;
  return (
    <View accessible accessibilityLabel={`${label} : ${hours == null ? 'pas encore notée' : dur(hours)}. ${sub}`} style={{ height: SKY_H, marginHorizontal: -16 }}>
      <LinearGradient pointerEvents="none" colors={['#14143C', '#0F1633', 'rgba(9,10,13,0)']} locations={[0.17, 0.62, 1]} style={[StyleSheet.absoluteFill, { top: -80, bottom: -60 }]} />
      <Svg pointerEvents="none" width={W} height={SKY_H + 40} style={{ position: 'absolute', top: 0 }}>
        <Defs>
          <SvgLinear id="nhill" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#0B1814" /><Stop offset="1" stopColor="#090A0D" stopOpacity="0" /></SvgLinear>
          <SvgLinear id="narc" gradientUnits="userSpaceOnUse" x1={cx - R} y1="0" x2={cx + R} y2="0"><Stop offset="0" stopColor="#7F7BE8" /><Stop offset="0.6" stopColor="#C9C3FF" /><Stop offset="1" stopColor="#FFD9B0" /></SvgLinear>
        </Defs>
        {STARS.map(([x, y, r], i) => <Circle key={i} cx={x * W} cy={y} r={r} fill="#E6E2FF" opacity={0.4 + (i % 3) * 0.2} />)}
        <Path d={`M0 ${cy + 62} C${W * 0.18} ${cy + 30} ${W * 0.28} ${cy + 52} ${W * 0.41} ${cy + 36} C${W * 0.56} ${cy + 18} ${W * 0.77} ${cy + 48} ${W} ${cy + 28} V${SKY_H + 40} H0Z`} fill="url(#nhill)" />
        <Path d={d} stroke="rgba(255,255,255,0.12)" strokeWidth={16} strokeLinecap="round" fill="none" />
        {hours != null && <AP animatedProps={arc} d={d} stroke="url(#narc)" strokeWidth={16} strokeLinecap="round" fill="none" strokeDasharray={`${len} ${len}`} />}
      </Svg>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - R, top: cy - R, width: R * 2, height: R * 2 }, run]}>
        <Animated.View style={[{ position: 'absolute', left: R - 18, top: -18, width: 36, height: 36 }, back]}>
          <Svg width={36} height={36} viewBox="0 0 36 36"><Circle cx={18} cy={18} r={17} fill="#0E1024" /><Path d="M27 23a11 11 0 1 1-10-15 8.5 8.5 0 0 0 10 15z" fill="#EDEAFF" /></Svg>
        </Animated.View>
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', left: cx - R + 22, right: cx - R + 22, top: cy - 88, alignItems: 'center' }}>
        <Text style={st.lab}>{label}</Text>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={st.big}>{hours == null ? 'À noter' : dur(hours)}</Text>
        <Text style={[st.sub, { color: hours != null && miss <= 5 ? c.mint : '#A9C8F5' }]}>{sub}</Text>
      </View>
      {hours != null && bed != null && wake != null && <>
        <View style={[st.end, { left: cx - R - 40 }]}><Text style={st.hour}>{hhmm(bed)}</Text><Text style={st.small}>Coucher</Text></View>
        <View style={[st.end, { left: cx + R - 40 }]}><Text style={st.hour}>{hhmm(wake)}</Text><Text style={st.small}>Lever</Text></View>
      </>}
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
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: 0, alignSelf: 'center', width: 24, height: Math.max(h, 6), borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, overflow: 'hidden', transformOrigin: '50% 100%' } as any, a]}>
        <LinearGradient colors={!h ? ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.1)'] : on ? ['#EFE8FF', '#9B7BFF'] : ['#8E88E6', '#3B386E']} style={{ flex: 1 }} />
      </Animated.View>
    </Pressable>);
}

const st = StyleSheet.create({
  lab: { color: '#D5D0E2', fontFamily: font.regular, fontSize: 13.5 },
  big: { color: c.text, fontFamily: font.num, fontSize: 56, lineHeight: 64 },
  sub: { fontFamily: font.regular, fontSize: 13.5, textAlign: 'center' },
  end: { position: 'absolute', top: 236, width: 80, alignItems: 'center' },
  hour: { color: c.text, fontFamily: font.semi, fontSize: 16 },
  small: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 12.5, marginTop: 1 },
});
