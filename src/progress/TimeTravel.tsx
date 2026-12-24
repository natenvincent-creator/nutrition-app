import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient as SvgLinear, Path, Stop } from 'react-native-svg';
import { SERRE_PROGRES_SVG } from '../scenes/serreProgres';
import { GROUND } from '../plants';
import { Stage } from '../serrePages';
import { StageOlos } from '../orb/StageOlos';
import { Voyage } from '../lib/voyage';
import { fnum } from '../lib/suivi';
import { hTick } from '../haptics';
import { Card, c, font, useReveal } from '../ui';

const FERN = require('../../assets/plants/fougere.webp');
// Repères du décor (unités du dessin, largeur 390) : la colonne graduée et le bocal de la fougère.
const Y0 = 90, CX = 102, CY = 122, CW = 36, CH = 298, BASE = 420;
const FW = 100, FH = (FW * 359) / 206;
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
const OLOS = 84;

/** La colonne de poids, la fougère qui pousse avec elle, et la ligne du temps : Olos t'emmène dans 1, 3 ou 6 mois. */
export function TimeTravel({ v, start, target, onOlos }: { v: Voyage; start: number; target: number; onOlos?: (x: number, y: number) => void }) {
  const r = useReveal({ color: c.accent, dur: 1700, point: (x, y) => ({ x: x + 120, y: y + 300 }) });
  const [i, setI] = useState(0);
  const s = v.stops[i], now = v.stops[0].kg;
  const all = v.stops.map((x) => x.kg), lo0 = Math.floor(Math.min(start, target, ...all)) - 1, hi0 = Math.ceil(Math.max(start, target, ...all)) + 1;
  const span = 14 * Math.max(1, Math.ceil((hi0 - lo0) / 14)), lo = lo0 - Math.floor((span - (hi0 - lo0)) / 2);
  const part = (kg: number) => Math.max(0.03, Math.min(1, (kg - lo) / span));
  // la fougère grandit entre le poids de départ et l'objectif, dans un sens comme dans l'autre ; elle ne rapetisse jamais sous sa taille de pousse
  const grown = (kg: number) => 0.42 + 0.66 * cl(Math.abs(target - start) < 0.1 ? 1 : (kg - start) / (target - start));
  const lvl = useSharedValue(part(now)), fern = useSharedValue(grown(now)), at = useSharedValue(0);
  useEffect(() => {
    lvl.value = withTiming(part(s.kg), { duration: 850, easing: Easing.out(Easing.cubic) });
    fern.value = withSpring(grown(s.kg), { damping: 14, stiffness: 70 });
    at.value = withTiming(i, { duration: 620, easing: Easing.inOut(Easing.cubic) });
  }, [i, s.kg, lo, span, start, target]);
  const text = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.25) / 0.4) }));
  const marks = Array.from({ length: span + 1 }, (_, k) => lo + k).filter((kg) => kg % (span > 28 ? 10 : 5) === 0 && Math.abs(kg - target) > span * 0.05);
  const [tw, setTw] = useState(0);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: (tw / 5) * (at.value + 0.5) - OLOS / 2 }] }));
  return (
    <View>
        <Stage xml={SERRE_PROGRES_SVG} y0={Y0} band={352} full={470} rref={r.ref} sway={GROUND.progres} v={r.v}>
          {(k, Y) => (<>
            <View pointerEvents="none" style={{ position: 'absolute', left: CX * k, top: Y(CY), width: CW * k, height: CH * k, borderRadius: 18 * k, overflow: 'hidden' }}>
              <Fill v={r.v} lvl={lvl} h={CH * k} />
            </View>
            <Svg pointerEvents="none" width={74 * k} height={4} style={{ position: 'absolute', left: (CX - 14) * k, top: Y(CY + CH * (1 - part(target))) - 2 }}><Path d={`M0 2 H${74 * k}`} stroke={c.mint} strokeWidth={2} strokeDasharray="6 4" /></Svg>
            <Text allowFontScaling={false} style={[st.goal, { width: (CX - 20) * k, top: Y(CY + CH * (1 - part(target))) - 9 }]}>Objectif</Text>
            {marks.map((kg) => <Text key={kg} allowFontScaling={false} style={[st.mark, { left: 158 * k, top: Y(CY + CH * (1 - (kg - lo) / span)) - 8 }]}>{kg}</Text>)}
            <Fern v={r.v} g={fern} style={{ left: 230 * k, top: Y(BASE) - FH * k, width: FW * k, height: FH * k }} />
            <Animated.View accessible accessibilityLabel={`${s.when} : ${fnum(s.kg)} kilos. ${s.sub}`} style={[{ position: 'absolute', left: 192 * k, right: 12, top: Y(108) }, text]}>
              <Animated.View key={s.key} entering={FadeIn.duration(320)}>
                <Text style={st.when}>{s.when}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: c.text, fontFamily: font.num, fontSize: Math.round(56 * Math.min(1.1, k)), lineHeight: Math.round(64 * Math.min(1.1, k)) }}>{s.kg.toFixed(1).replace('.', ',')}<Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 15 }}> kg</Text></Text>
                <Text style={st.sub}>{s.sub}</Text>
              </Animated.View>
            </Animated.View>
          </>)}
        </Stage>
      <View onLayout={(e) => { const { y, width } = e.nativeEvent.layout; setTw(width - 2); onOlos?.(16 + ((width - 2) / 5) * (i + 0.5), y + 44); }}>
        <Card pad={0} accent={c.accentSoft}>
          <View style={{ height: 108 }}>
            {tw > 0 && <>
              <Svg pointerEvents="none" width={tw} height={12} style={{ position: 'absolute', top: 38 }}>
                <Defs><SvgLinear id="ttl" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#B9A3FF" /><Stop offset="1" stopColor="#8FD9B6" /></SvgLinear></Defs>
                <Path d={`M${tw / 10} 4 H${tw * 0.9} V8 H${tw / 10}Z`} fill="url(#ttl)" />
              </Svg>
              {v.stops.map((x, j) => <View key={x.key} pointerEvents="none" style={[st.dot, { left: (tw / 5) * (j + 0.5) - 6 }]} />)}
              <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 44 - OLOS / 2 - 10 }, thumb]}>
                <StageOlos route="Progrès" size={OLOS} touch={false} rest={<View style={st.pearl} />} />
              </Animated.View>
            </>}
            <View style={{ flexDirection: 'row', height: 108 }}>
              {v.stops.map((x, j) => (
                <Pressable key={x.key} accessibilityRole="button" accessibilityState={{ selected: j === i }} accessibilityLabel={x.label} onPress={() => { if (j === i) return; hTick(); setI(j); }} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 12, paddingHorizontal: 6 }}>
                  <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: j === i ? c.text : '#B9B4C8', fontFamily: j === i ? font.semi : font.regular, fontSize: 12 }}>{x.label}</Text>
                </Pressable>))}
            </View>
          </View>
        </Card>
      </View>
      <Text style={st.caption}>{v.caption}</Text>
    </View>);
}

function Fill({ v, lvl, h }: { v: any; lvl: any; h: number }) {
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: h * (1 - lvl.value * cl((v.value - 0.12) / 0.6)) }] }));
  return (
    <Animated.View style={[{ height: h }, a]}>
      <LinearGradient colors={['#B9A3FF', '#7E5CE6', '#5B3BC4']} style={{ flex: 1, borderTopWidth: 2, borderTopColor: '#EFE8FF' }} />
    </Animated.View>);
}
function Fern({ v, g, style }: { v: any; g: any; style: any }) {
  const a = useAnimatedStyle(() => ({ opacity: cl((v.value - 0.1) / 0.3), transform: [{ scale: g.value * (0.7 + 0.3 * cl((v.value - 0.1) / 0.6)) }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', transformOrigin: '50% 100%' } as any, style, a]}><Image source={FERN} fadeDuration={0} style={{ width: '100%', height: '100%' }} /></Animated.View>;
}

const st = StyleSheet.create({
  goal: { position: 'absolute', left: 0, textAlign: 'right', color: c.mint, fontFamily: font.semi, fontSize: 13, lineHeight: 18 },
  mark: { position: 'absolute', color: '#B9B4C8', fontFamily: font.regular, fontSize: 12, lineHeight: 16 },
  when: { color: '#D5D0E2', fontFamily: font.regular, fontSize: 13.5 },
  sub: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 13, lineHeight: 18, marginTop: 2 },
  dot: { position: 'absolute', top: 38, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#D9CCFF', backgroundColor: '#0E0C14' },
  pearl: { width: 24, height: 24, borderRadius: 12, backgroundColor: c.accentSoft, borderWidth: 3, borderColor: '#0E0C14' },
  caption: { color: '#B9B4C8', fontFamily: font.regular, fontSize: 12.5, textAlign: 'center', marginTop: -2, marginBottom: 12 },
});
