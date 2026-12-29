import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView as RNScroll, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from '@react-navigation/native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeInUp, SharedValue, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { FoodGlyph } from '../foodIcons';
import { SERRE_JOURNAL_SVG } from '../scenes/serreJournal';
import { GROUND } from '../plants';
import { DayGlow, Stage } from '../serrePages';
import { hSuccess, hTap } from '../haptics';
import { Counted, c, font, useReveal } from '../ui';

const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
const n = (v: number) => Math.round(v).toLocaleString('fr-FR');
export interface Jar { id: string; name: string; kcal: number; color: string; foods: string[]; ghost?: string }
export interface RecentFood { key: string; name: string; kcal: number }

// Repères du décor (unités du dessin, largeur 390) : la lanterne finit à 214, l'étagère est à 414.
const Y0 = 70, SHELF = 414, JAR_H = 112, CHIP_Y = 470;
/** Place de chaque aliment dans le bocal, en part de la largeur (x, y depuis le fond, taille). */
const PILE = [[0.1, 0.1, 0.38], [0.49, 0.14, 0.37], [0.27, 0.56, 0.35], [0.56, 0.62, 0.31]];

/** Journal : l'étagère, un bocal par repas, rempli de ce que tu y as mis. Toucher un bocal ouvre ce repas dessous. */
export function JarShelf({ total, target, title, jars, sel, onSel, recent, onDrop, shake }: { shake?: { id: string; n: number }; total: number; target: number; title: string; jars: Jar[]; sel: string; onSel: (id: string) => void; recent: RecentFood[]; onDrop: (slot: string, key: string) => void }) {
  const r = useReveal({ color: c.accent, dur: 1700, point: (x, y, w) => ({ x: x + w / 2, y: y + 140 }) });
  const [hover, setHover] = useState(-1);
  const org = useRef({ x: 0, y: 0 }), scrolled = useRef(0);
  const text = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.2) / 0.4) }));
  const share = target / Math.max(1, jars.length), many = jars.length > 5;
  const cell = many ? 74 : 378 / Math.max(4, jars.length), jw = Math.min(72, cell - 12), x0 = many ? 6 : (390 - cell * jars.length) / 2;
  const left = target - total;
  // même fonction d'une image à l'autre : les bocaux déjà dessinés ne se redessinent pas quand un autre change
  const tap = useCallback((id: string, on: boolean) => { if (!on) hTap(); onSel(id); }, [onSel]);
  return (
    <Stage xml={SERRE_JOURNAL_SVG} y0={Y0} band={recent.length ? 480 : 388} full={490} rref={r.ref} sway={GROUND.journal} v={r.v}>
      {(k, Y, W) => {
        const hit = (ax: number, ay: number) => { const x = ax - org.current.x + scrolled.current, y = ay - org.current.y, i = Math.floor((x / k - x0) / cell); return i >= 0 && i < jars.length && y > Y(SHELF - JAR_H - 30) && y < Y(SHELF + 40) ? i : -1; };
        const locate = () => r.ref.current?.measureInWindow?.((x: number, y: number) => { org.current = { x, y }; });
        const row = jars.map((j, i) => <JarView key={j.id} j={j} i={i} k={k} w={jw} cell={cell} pct={share ? j.kcal / share : 0} on={j.id === sel} hot={hover === i} v={r.v} onTap={tap} shake={shake?.id === j.id ? shake.n : 0} />);
        return (<>
          <DayGlow cx={195 * k} cy={Y(160)} pct={target ? total / target : 0} v={r.v} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: Y(209), alignItems: 'center' }, text]}>
            <Counted value={total} v={r.v} from={0.3} to={0.95}>{(shown) => <Text allowFontScaling={false} style={{ color: c.text, fontFamily: font.num, fontSize: Math.round(46 * Math.min(1.1, k)), lineHeight: Math.round(50 * Math.min(1.1, k)) }}>{n(shown)}</Text>}</Counted>
            <Text maxFontSizeMultiplier={1.1} style={{ color: '#D5D0E2', fontFamily: font.regular, fontSize: 13 }}>kcal {title}, {left >= 0 ? `il en reste ${n(left)}` : `${n(-left)} de plus que l'objectif`}</Text>
          </Animated.View>
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: Y(SHELF - JAR_H - 24), height: (JAR_H + 24 + 42) * k }}>
            {many ? <RNScroll overScrollMode="never" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: x0 * k }} onScroll={(e) => { scrolled.current = e.nativeEvent.contentOffset.x; }} scrollEventThrottle={32}>{row}</RNScroll>
              : <View pointerEvents="box-none" style={{ flexDirection: 'row', justifyContent: 'center' }}>{row}</View>}
          </View>
          {recent.length > 0 && (
            <View style={{ position: 'absolute', left: 16, right: 16, top: Y(CHIP_Y) }}>
              <Text style={{ color: '#A9A3BC', fontFamily: font.regular, fontSize: 12, marginBottom: 7, marginLeft: 2 }}>Récents : maintiens, puis glisse dans un bocal</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {recent.map((f) => <DragChip key={f.key} f={f} locate={locate} hit={hit} onHover={setHover} onDrop={(i) => { if (jars[i]) { onDrop(jars[i].id, f.key); onSel(jars[i].id); } }} />)}
              </View>
            </View>)}
        </>);
      }}
    </Stage>);
}

const JarView = React.memo(function JarView({ j, i, k, w: w0, cell, pct, on, hot, v, onTap, shake }: { shake: number; j: Jar; i: number; k: number; w: number; cell: number; pct: number; on: boolean; hot: boolean; v: SharedValue<number>; onTap: (id: string, on: boolean) => void }) {
  const w = w0 * k, h = JAR_H * k, neck = 12 * k, body = h - neck, over = pct > 1.02;
  // un fond de liquide dès le premier aliment, pour qu'il ne flotte jamais dans le vide
  const level = j.foods.length ? Math.max(0.24, Math.min(0.94, pct * 0.9)) : 0;
  const lift = useSharedValue(on ? 1 : 0), lvl = useSharedValue(level), lid = useSharedValue(over ? 1 : 0), breath = useSharedValue(0);
  const focused = useIsFocused();
  useEffect(() => { lift.value = withSpring(on || hot ? 1 : 0, { damping: 13, stiffness: 170 }); }, [on, hot]);
  useEffect(() => { lvl.value = withTiming(level, { duration: 800, easing: Easing.out(Easing.cubic) }); }, [level]);
  // Repas plus copieux que sa part : le couvercle se soulève et trois étincelles s'échappent, puis tout se pose (pas de boucle sans fin).
  useEffect(() => {
    lid.value = withSpring(over ? 1 : 0, { damping: 9 });
    breath.value = 0;
    if (over && focused) breath.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.linear }), 3, false);
  }, [over, focused]);
  // Lipides dépassés à l'ajout : le bocal du repas tremble et son couvercle saute une fois.
  const wob = useSharedValue(0);
  useEffect(() => { if (!shake) return; wob.value = 0; wob.value = withDelay(500, withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) })); }, [shake]);
  const up = useAnimatedStyle(() => ({ transform: [{ translateY: -5 * k * lift.value }, { rotate: `${Math.sin(wob.value * 26) * 4 * (1 - wob.value)}deg` }] }));
  const halo = useAnimatedStyle(() => ({ opacity: Math.max(lift.value, over ? 0.55 + 0.45 * Math.sin(breath.value * Math.PI) : 0) }));
  const fill = useAnimatedStyle(() => ({ transform: [{ translateY: body * (1 - lvl.value * cl((v.value - 0.08 - 0.05 * i) / 0.4)) }] }));
  const cap = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * k * lid.value - 9 * k * Math.sin(wob.value * Math.PI) }, { rotate: `${5 * lid.value + 28 * Math.sin(wob.value * Math.PI)}deg` }] }));
  const g = w * 1.5;
  return (
    <Pressable onPress={() => onTap(j.id, on)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${j.name}, ${n(j.kcal)} kcal`} style={{ width: cell * k, alignItems: 'center' }}>
      <View style={{ height: 24 * k }} />
      <Animated.View style={[{ width: w, height: h }, up]}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (w - g) / 2, top: (h - g) / 2, width: g, height: g }, halo]}>
          <Svg width={g} height={g}><Defs><RadialGradient id={`jh${i}`} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={over ? '#FFC857' : '#B9A3FF'} stopOpacity={0.55} /><Stop offset="1" stopColor={over ? '#FFC857' : '#B9A3FF'} stopOpacity={0} /></RadialGradient></Defs><Circle cx={g / 2} cy={g / 2} r={g / 2} fill={`url(#jh${i})`} /></Svg>
        </Animated.View>
        {over ? [0, 1, 2].map((q) => <Spark key={q} q={q} t={breath} x={w / 2 + (q - 1) * w * 0.25} k={k} />) : null}
        <View style={[st.glass, { top: neck, borderColor: on || hot ? 'rgba(239,232,255,0.95)' : 'rgba(217,207,245,0.5)', borderRadius: 16 * k }]}>
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: body }, fill]}>
            <LinearGradient colors={[`${j.color}8C`, `${j.color}5E`, `${j.color}73`]} style={{ flex: 1, borderTopWidth: 1.5, borderTopColor: '#F3EEFF' }} />
          </Animated.View>
          {j.foods.length ? j.foods.slice(0, 4).map((f, q) => (
            <Animated.View key={f} entering={FadeInUp.delay(q * 110).springify().damping(13).stiffness(140)} style={{ position: 'absolute', left: PILE[q][0] * w - 1, bottom: PILE[q][1] * w }}><FoodGlyph name={f} size={PILE[q][2] * w} /></Animated.View>))
            : j.ghost ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 14 * k, alignItems: 'center', opacity: 0.32 }}><FoodGlyph name={j.ghost} size={w * 0.4} /></View> : null}
          <View style={{ position: 'absolute', left: 8 * k, top: 12 * k, width: 3.5, height: body * 0.44, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)' }} />
        </View>
        <Animated.View style={[{ position: 'absolute', left: w * 0.12, right: w * 0.12, top: 0, height: 13 * k }, cap]}><LinearGradient colors={['#4A4460', '#D6CDEE', '#5B5474']} locations={[0, 0.45, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: 5 }} /></Animated.View>
      </Animated.View>
      <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={{ width: cell * k - 3, textAlign: 'center', marginTop: 11 * k, color: on ? c.text : '#C6C1D3', fontFamily: on ? font.semi : font.regular, fontSize: 12, lineHeight: 15 }}>{j.name}</Text>
      <Text allowFontScaling={false} style={{ color: on ? '#D9CCFF' : '#A9A3BC', fontFamily: font.num, fontSize: 14, lineHeight: 17 }}>{j.kcal ? n(j.kcal) : '–'}</Text>
    </Pressable>);
});
function Spark({ q, t, x, k }: { q: number; t: SharedValue<number>; x: number; k: number }) {
  const a = useAnimatedStyle(() => { const p = (t.value + q / 3) % 1; return { opacity: t.value > 0 && t.value < 1 ? 0.9 * Math.sin(p * Math.PI) : 0, transform: [{ translateY: -40 * k * p }, { translateX: (q - 1) * 8 * p }] }; });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - 2, top: 2, width: 4.5, height: 4.5, borderRadius: 3, backgroundColor: '#FFE2A0' }, a]} />;
}

/** Aliment récent : maintenir, glisser, lâcher dans un bocal. */
function DragChip({ f, locate, hit, onHover, onDrop }: { f: RecentFood; locate: () => void; hit: (x: number, y: number) => number; onHover: (i: number) => void; onDrop: (i: number) => void }) {
  const tx = useSharedValue(0), ty = useSharedValue(0), lift = useSharedValue(0), gone = useSharedValue(1);
  const last = useRef(-1);
  const move = (ax: number, ay: number) => { const i = hit(ax, ay); if (i !== last.current) { last.current = i; onHover(i); if (i >= 0) hTap(); } };
  const end = (ax: number, ay: number) => {
    const i = hit(ax, ay); last.current = -1; onHover(-1);
    if (i >= 0) { hSuccess(); onDrop(i); tx.value = 0; ty.value = 0; gone.value = withSequence(withTiming(0, { duration: 1 }), withDelay(500, withTiming(1, { duration: 350 }))); }
    else { tx.value = withSpring(0, { damping: 16 }); ty.value = withSpring(0, { damping: 16 }); }
  };
  const pan = Gesture.Pan().activateAfterLongPress(160)
    .onStart(() => { lift.value = withSpring(1); runOnJS(locate)(); runOnJS(hTap)(); })
    .onUpdate((e) => { tx.value = e.translationX; ty.value = e.translationY; runOnJS(move)(e.absoluteX, e.absoluteY); })
    .onEnd((e) => { runOnJS(end)(e.absoluteX, e.absoluteY); })
    .onFinalize(() => { lift.value = withSpring(0); });
  const a = useAnimatedStyle(() => ({ opacity: gone.value, zIndex: lift.value > 0.01 ? 10 : 0, transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: 1 + 0.08 * lift.value }] }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View accessible accessibilityLabel={`${f.name}, ${n(f.kcal)} kcal. Maintenir puis glisser dans un bocal`} style={[st.chip, a]}>
        <FoodGlyph name={f.name} size={18} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: c.text, fontFamily: font.medium, fontSize: 12 }}>{f.name.split(',')[0]}</Text>
          <Text numberOfLines={1} style={{ color: '#A9A3BC', fontFamily: font.regular, fontSize: 11 }}>{n(f.kcal)} kcal</Text>
        </View>
      </Animated.View>
    </GestureDetector>);
}

const st = StyleSheet.create({
  glass: { position: 'absolute', left: 0, right: 0, bottom: 0, borderWidth: 1.3, overflow: 'hidden', backgroundColor: 'rgba(20,16,32,0.74)' },
  chip: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 8, paddingHorizontal: 7, borderRadius: 14, backgroundColor: 'rgba(18,16,26,0.94)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.22)' },
});
