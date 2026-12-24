import { PAGE_END } from '../lib/pageEnd';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import Animated, { SharedValue, useAnimatedStyle, useDerivedValue, withTiming, Easing } from 'react-native-reanimated';
import { Counted, SheetCtx, c, font, useReveal } from '../ui';
import { Icon } from '../icons';
import { hTick } from '../haptics';
import { fnum } from '../lib/suivi';
import { Tuft } from '../plants';
import { WeekCloche } from '../review/parts';

/**
 * « Une scène par page » : chaque sous-page s'ouvre sur un objet de la serre qui porte la vraie donnée,
 * posé sur une tablette d'acier. Pas de halo ni de dégradé de couleur : un fond uni, un trait net, et des
 * animations en transformation seule, lancées une fois par la lumière d'Olos.
 */
export const SOFT = '#B9B4C8', SAP = '#8E6BFF', STEEL = ['#55515F', '#D9D5E6', '#55515F'] as const;
const GLASS = '#8F8B9E';
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };

export const Shelf = () => <LinearGradient colors={STEEL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 5 }} />;

/** Scène pleine largeur, posée sur sa tablette. `h` est la hauteur au-dessus de la tablette. */
function Scene({ h, label, children }: { h: number; label: string; children: (v: SharedValue<number>, W: number) => React.ReactNode }) {
  const { width: W } = useWindowDimensions();
  const r = useReveal({ dur: 1500 });
  return (
    <View ref={r.ref} collapsable={false} accessible={false} accessibilityLabel={label} style={{ marginHorizontal: -16 }}>
      <View style={{ height: h }}>{children(r.v, W)}</View>
      <Shelf />
      <View style={{ height: 16, backgroundColor: '#121017' }} />
    </View>);
}

/** La feuille unie sous la scène : les blocs s'y écrivent directement, sans boîte dans la boîte. */
export function Sheet({ children }: { children: React.ReactNode }) {
  return <SheetCtx.Provider value={true}><View style={st.sheet}>{children}</View></SheetCtx.Provider>;
}

/** La sève s'éclaire en surface et s'assombrit au fond, comme sous la lumière d'Olos. */
const LIQ: Record<string, readonly [string, string, string]> = { [SAP]: ['#C3AEFF', '#8E6BFF', '#5636C4'] };
/** Liquide qui monte jusqu'à `pct` de la hauteur `h`. */
function Sap({ v, h, pct, color = SAP, delay = 0 }: { v: SharedValue<number>; h: number; pct: number; color?: string; delay?: number }) {
  // le niveau glisse quand la valeur change (activité, durée), au lieu de sauter
  const lvl = useDerivedValue(() => withTiming(pct, { duration: 380, easing: Easing.out(Easing.cubic) }), [pct]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: h * (1 - cl((v.value - delay) / (1 - delay)) * lvl.value) }] }));
  return <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: h, borderTopWidth: 2, borderTopColor: '#F6F1FF', overflow: 'hidden' }, a]}><LinearGradient colors={LIQ[color] ?? [color, color]} locations={[0, 0.35, 1]} style={{ height: 170 }} /><View style={{ flex: 1, backgroundColor: (LIQ[color] ?? [color, color, color])[2] }} /></Animated.View>;
}

/** Activité : un flacon gradué en kilocalories, qui se remplit avec la durée et l'intensité choisies. */
export function EffortScene({ kcal, name, time }: { kcal: number; name: string; time: string }) {
  const H = 172, full = 0.92, max = Math.max(1000, Math.ceil(kcal / 500) * 500), marks = [1, 2, 3, 4].map((i) => (max / 4) * i);
  return (
    <Scene h={226} label={`${name}, ${time} : environ ${kcal} kilocalories`}>{(v, W) => {
      const x = W - 168;
      return (<>
        <Tuft v={v} kind="c" cx={W - 8} h={86} flip /><Tuft v={v} kind="b" cx={x - 26} h={80} />
        <View style={{ position: 'absolute', left: 20, top: 34, width: x - 34 }}>
          <Text numberOfLines={2} style={[st.soft, { color: c.text }]}>{name}</Text>
          <Text allowFontScaling={false} style={st.big}>{kcal}</Text>
          <Text style={st.soft}>kcal environ, en {time}</Text>
        </View>
        <View style={{ position: 'absolute', left: x + 23, bottom: H - 2, width: 38, height: 26, borderWidth: 1.5, borderBottomWidth: 0, borderColor: GLASS, borderTopLeftRadius: 5, borderTopRightRadius: 5 }} />
        <View style={{ position: 'absolute', left: x, bottom: 0, width: 84, height: H, borderRadius: 22, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, borderWidth: 1.5, borderColor: GLASS, backgroundColor: '#14121B', overflow: 'hidden' }}>
          <Sap v={v} h={H} pct={(kcal / max) * full} />
          <View style={{ position: 'absolute', left: 10, top: 26, height: 84, width: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.16)' }} />
        </View>
        {marks.map((m) => (
          <View key={m} style={{ position: 'absolute', left: x + 90, bottom: H * full * (m / max) - 8, height: 16, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 1.5, backgroundColor: GLASS }} /><Text allowFontScaling={false} style={st.tick}>{m}</Text>
          </View>))}
      </>);
    }}</Scene>);
}

/** Photos : deux cadres posés, verrouillés ou non. Les images restent dans le comparateur, jamais ici. */
export function PhotosScene({ locked, first, last, count }: { locked: boolean; first?: string; last?: string; count: number }) {
  const Frame = ({ title, date }: { title: string; date?: string }) => (
    <View style={{ width: 118, height: 150, borderWidth: 5, borderColor: '#4A4657', backgroundColor: '#14121B', alignItems: 'center', justifyContent: 'center', borderRadius: 4 }}>
      {date ? <Icon name={locked ? 'lock' : 'check'} size={24} color={c.text} stroke={1.5} /> : <Icon name="camera" size={24} color={GLASS} stroke={1.5} />}
      <Text style={[st.strong, { marginTop: 10 }]}>{title}</Text><Text style={[st.soft, { fontSize: 12 }]}>{date ?? 'À prendre'}</Text>
    </View>);
  return (
    <Scene h={190} label={`${count} photos`}>{(v, W) => (<>
      <Tuft v={v} kind="b" cx={22} h={104} /><Tuft v={v} kind="c" cx={W - 22} h={90} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'center', gap: 22 }}><Frame title="Avant" date={first} /><Frame title="Après" date={last} /></View>
    </>)}</Scene>);
}

/** Bilan : la note de la semaine sous sa cloche, la même que dans le bilan hebdo. */
export function ScoreScene({ score, color, label, sub }: { score: number; color: string; label: string; sub: string }) {
  return (
    <Scene h={172} label={`Note de la semaine : ${score} sur 100, ${label}`}>{(v, W) => (<>
      <Tuft v={v} kind="a" cx={W - 18} h={66} />
      <View style={{ position: 'absolute', left: 14, bottom: 0 }}><WeekCloche score={score} color={color} on /></View>
      <View style={{ position: 'absolute', left: 178, right: 20, top: 48 }}><Text style={{ color: c.text, fontFamily: font.display, fontSize: 24 }}>{label}</Text><Text style={[st.soft, { marginTop: 6, lineHeight: 19 }]}>{sub}</Text></View>
    </>)}</Scene>);
}

/** Rendez-vous de pesée : la lampe éclaire le jour choisi ; toucher une étiquette déplace la lampe. */
export function DayLamp({ day, names, onPick }: { day: number; names: string[]; onPick: (i: number) => void }) {
  const [w, setW] = useState(0), step = w / 7;
  const pos = useAnimatedStyle(() => ({ transform: [{ translateX: withTiming(step * (day + 0.5) - 40, { duration: 420, easing: Easing.out(Easing.cubic) }) }] }), [day, step]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 176, marginTop: 4 }}>
      <LinearGradient colors={STEEL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 4, borderRadius: 2 }} />
      {w > 0 ? <>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 4, width: 80 }, pos]}>
          <Svg width={80} height={168}>
            <Path d="M40 0V26" stroke={GLASS} strokeWidth={2} /><Path d="M31 52L6 168H74L49 52z" fill="#B79CFF" opacity={0.15} />
            <Path d="M26 52q0-26 14-26t14 26z" fill="#3A3548" stroke={GLASS} strokeWidth={1.5} /><Path d="M30 52a10 3.5 0 1 0 20 0a10 3.5 0 1 0 -20 0" fill="#F0ECFA" />
          </Svg>
        </Animated.View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 4, flexDirection: 'row' }}>
          {names.map((n, i) => (
            <Pressable key={n} accessibilityRole="button" accessibilityState={{ selected: i === day }} accessibilityLabel={n} onPress={() => { hTick(); onPick(i); }} style={{ width: step, height: 54, paddingHorizontal: 3 }}>
              <View style={{ flex: 1, borderTopLeftRadius: 5, borderTopRightRadius: 5, borderWidth: 1, borderBottomWidth: 0, alignItems: 'center', justifyContent: 'center', borderColor: i === day ? '#C9B8FF' : '#4A4756', backgroundColor: i === day ? 'rgba(151,120,255,0.28)' : '#1B1922' }}>
                <Text allowFontScaling={false} style={{ color: i === day ? c.text : SOFT, fontFamily: font.medium, fontSize: 12.5 }}>{n.slice(0, 3)}</Text>
              </View>
            </Pressable>))}
        </View>
        <LinearGradient colors={STEEL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, borderRadius: 2 }} />
      </> : null}
    </View>);
}

const st = StyleSheet.create({
  sheet: { flexGrow: 1, marginHorizontal: -16, paddingHorizontal: 16, paddingTop: 4, paddingBottom: PAGE_END, borderTopLeftRadius: 22, borderTopRightRadius: 22, marginTop: -16, backgroundColor: '#15131B' },
  soft: { color: SOFT, fontFamily: font.regular, fontSize: 13 },
  strong: { color: c.text, fontFamily: font.medium, fontSize: 13.5, marginTop: 8 },
  big: { color: c.text, fontFamily: font.num, fontSize: 52, lineHeight: 60 },
  mid: { color: c.text, fontFamily: font.display, fontSize: 21 },
  tick: { color: SOFT, fontFamily: font.regular, fontSize: 12 },
});
