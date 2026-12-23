import { GoalKind, kindOf } from '../lib/goal';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import Animated, { SharedValue, Easing, FadeInDown, cancelAnimation, runOnJS, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { c, font } from '../ui';
import { Icon } from '../icons';
import { hTap } from '../haptics';
import { daysIn, lastFullMonth, retro, Retro } from '../lib/retro';
import { today } from '../lib/nutrition';

const AnimCircle = Animated.createAnimatedComponent(Circle);
const AnimPath = Animated.createAnimatedComponent(Path);
const DUR = 4000;
const nf = (v: number) => Math.round(v).toLocaleString('fr-FR');
const sg = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${String(Math.abs(v)).replace('.', ',')}`;

interface Slide { key: string; title: string; num: string; unit: string; sub: string; color: string; glow: string; olos: string; scene: 'bars' | 'dots' | 'stars' | 'curve' | 'ring' | 'orb'; data?: any }

function slidesOf(r: Retro, kind: GoalKind): Slide[] {
  const s: Slide[] = [];
  const cap = r.label.charAt(0).toUpperCase() + r.label.slice(1);
  if (r.kcal) s.push({ key: 'kcal', title: 'Ton mois', num: nf(r.kcal.avg), unit: 'kcal par jour', sub: `${r.kcal.logged} jours notés sur ${r.kcal.days}`, color: '#C9B8FF', glow: '#3b2b7a', scene: 'bars', data: r.kcal.perDay, olos: r.kcal.logged >= r.kcal.days * 0.8 ? 'Un mois de suivi presque complet. C\'est la base de tout.' : 'Chaque jour noté me rend plus précis pour toi.' });
  if (r.sessions) {
    const dm = r.sessions.minutes - r.sessions.prevMinutes, h = (m: number) => `${Math.floor(Math.abs(m) / 60)} h ${String(Math.abs(m) % 60).padStart(2, '0')}`;
    s.push({ key: 'seances', title: 'Tes séances', num: String(r.sessions.count), unit: r.sessions.count > 1 ? 'séances' : 'séance', sub: r.sessions.prevMinutes ? `${h(dm)} de ${dm >= 0 ? 'plus' : 'moins'} qu'en ${r.sessions.prevLabel}` : `${h(r.sessions.minutes)} d'entraînement`, color: '#8FD9B6', glow: '#14553f', scene: 'dots', data: r.sessions.days, olos: r.sessions.count >= 12 ? 'Trois à quatre séances par semaine, c\'est du travail de fond.' : 'Chaque séance compte. On vise un peu plus le mois prochain.' });
  }
  if (r.records) s.push({ key: 'records', title: 'Tes records', num: String(r.records.count), unit: r.records.count > 1 ? 'records battus' : 'record battu', sub: `Le plus beau : ${r.records.best.toLowerCase()}`, color: '#E9B872', glow: '#6b4a12', scene: 'stars', olos: r.records.list[0] ? `${r.records.list[0]}. Ça se voit sur la barre.` : 'Tu as repoussé tes limites.' });
  if (r.weight) s.push({ key: 'poids', title: 'Ton poids', num: sg(r.weight.delta), unit: 'kg ce mois', sub: `${sg(r.weight.perWeek)} kg par semaine`, color: '#BCD9F5', glow: '#1d4466', scene: 'curve', data: r.weight.delta, olos: weightLine(r.weight.perWeek, kind) });
  if (r.regular) s.push({ key: 'reg', title: 'Ta régularité', num: String(r.regular.ok), unit: 'jours dans ta cible', sub: `Meilleure série : ${r.regular.bestStreak} jour${r.regular.bestStreak > 1 ? 's' : ''}`, color: '#C9B8FF', glow: '#3b2b7a', scene: 'ring', data: r.regular.ok / r.regular.days, olos: 'Tu tiens le cap, même les jours de repos.' });
  s.push({ key: 'fin', title: cap, num: 'Bravo', unit: '', sub: 'Prêt pour le mois suivant ?', color: '#FFFFFF', glow: '#3b2b7a', scene: 'orb', olos: 'Je te prépare un nouvel objectif pour le mois prochain.' });
  return s;
}

function Scene({ s, w }: { s: Slide; w: number }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withTiming(1, { duration: 1800, easing: Easing.out(Easing.cubic) }); }, []);
  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: 314 * (1 - p.value * (s.data ?? 0)) }));
  const curveProps = useAnimatedProps(() => ({ strokeDashoffset: 380 * (1 - p.value) }));
  const pop = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: 0.6 + 0.4 * p.value }] }));
  if (s.scene === 'bars') {
    const arr: number[] = s.data, mx = Math.max(...arr, 1), bw = (w - 60) / arr.length;
    return <Animated.View style={[{ position: 'absolute', left: 30, top: 150, opacity: 0.5 }, pop]}><Svg width={w - 60} height={200}>{arr.map((v, i) => <Rect key={i} x={i * bw + 1} y={200 - (v / mx) * 190} width={Math.max(2, bw - 2)} height={(v / mx) * 190} rx={2} fill={s.color} opacity={v ? 1 : 0.15} />)}</Svg></Animated.View>;
  }
  if (s.scene === 'dots') {
    const arr: boolean[] = s.data, cell = (w - 68) / 7;
    return <View style={{ position: 'absolute', left: 34, top: 150, width: w - 68, flexDirection: 'row', flexWrap: 'wrap' }}>{arr.map((on, i) => <Animated.View key={i} entering={FadeInDown.delay(i * 25).duration(260)} style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: cell * 0.62, height: cell * 0.62, borderRadius: cell, backgroundColor: on ? s.color : 'rgba(255,255,255,0.1)', shadowColor: s.color, shadowOpacity: on ? 0.9 : 0, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }} /></Animated.View>)}</View>;
  }
  if (s.scene === 'stars') return <View style={StyleSheet.absoluteFill} pointerEvents="none">{Array.from({ length: 18 }, (_, i) => <Animated.View key={i} entering={FadeInDown.delay(i * 70).duration(500)} style={{ position: 'absolute', left: `${(i * 53) % 92 + 4}%`, top: `${(i * 71) % 40 + 14}%`, width: 3 + (i % 3) * 2, height: 3 + (i % 3) * 2, borderRadius: 4, backgroundColor: s.color, shadowColor: s.color, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }} />)}</View>;
  if (s.scene === 'curve') return <Svg width={w - 40} height={150} style={{ position: 'absolute', left: 20, top: 150 }} viewBox="0 0 260 140"><AnimPath d={s.data >= 0 ? 'M0 120 C40 112 60 100 100 92 S170 60 260 20' : 'M0 20 C40 28 60 40 100 48 S170 80 260 120'} fill="none" stroke={s.color} strokeWidth={3} strokeLinecap="round" strokeDasharray="380" animatedProps={curveProps} /><Circle cx={260} cy={s.data >= 0 ? 20 : 120} r={6} fill="#fff" /></Svg>;
  if (s.scene === 'ring') return <Svg width={160} height={160} viewBox="0 0 120 120" style={{ position: 'absolute', left: (w - 160) / 2, top: 130 }}><Circle cx={60} cy={60} r={50} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={8} /><AnimCircle cx={60} cy={60} r={50} fill="none" stroke={s.color} strokeWidth={8} strokeLinecap="round" strokeDasharray="314" animatedProps={ringProps} transform="rotate(-90 60 60)" /></Svg>;
  return <Animated.View style={[{ position: 'absolute', left: (w - 120) / 2, top: 170, width: 120, height: 120, borderRadius: 60, backgroundColor: '#9B7BFF', shadowColor: '#9B7BFF', shadowOpacity: 1, shadowRadius: 50, shadowOffset: { width: 0, height: 0 } }, pop]} />;
}

function Count({ to, style }: { to: string; style: any }) {
  const [t, setT] = useState(to);
  useEffect(() => {
    const m = /^[+−-]?[\d\s\u202f\u00a0]+(,\d+)?$/.exec(to); if (!m) { setT(to); return; }
    const neg = /^[−-]/.test(to), plus = to.startsWith('+'), dec = (m[1] ?? '').length ? m[1].length - 1 : 0;
    const val = parseFloat(to.replace(/[+−\s\u202f\u00a0]/g, '').replace('-', '').replace(',', '.')); let i = 0;
    const id = setInterval(() => { i++; const v = (val * Math.min(1, i / 16)); const txt = dec ? v.toFixed(dec).replace('.', ',') : Math.round(v).toLocaleString('fr-FR'); setT(`${neg ? '−' : plus ? '+' : ''}${txt}`); if (i >= 16) clearInterval(id); }, 40);
    return () => clearInterval(id);
  }, [to]);
  return <Text style={style}>{t}</Text>;
}

/** Rétro du mois : stories plein cadre qui défilent (appui à droite/gauche, maintien = pause). Les écrans sans données sont sautés. */
export default function RetroMois({ route, navigation }: any) {
  const { meals, sessions, weighIns, checkins, profile } = useStore();
  const ym: string = route?.params?.month ?? lastFullMonth(today());
  const slides = useMemo(() => slidesOf(retro(ym, { meals, sessions, weighIns, checkins, profile }), kindOf(profile)), [ym]);
  const [k, setK] = useState(0);
  const [paused, setPaused] = useState(false);
  const { width: w } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const prog = useSharedValue(0);
  const go = useCallback((n: number) => { if (n < 0) { setK(0); prog.value = 0; return; } if (n >= slides.length) { navigation.goBack(); return; } setK(n); }, [slides.length, navigation]);
  useEffect(() => {
    prog.value = 0;
    prog.value = withTiming(1, { duration: DUR, easing: Easing.linear }, (fin) => { if (fin) runOnJS(go)(k + 1); });
    return () => cancelAnimation(prog);
  }, [k]);
  useEffect(() => {
    if (paused) cancelAnimation(prog);
    else if (prog.value > 0 && prog.value < 1) prog.value = withTiming(1, { duration: DUR * (1 - prog.value), easing: Easing.linear }, (fin) => { if (fin) runOnJS(go)(k + 1); });
  }, [paused]);
  const s = slides[k];
  const last = k === slides.length - 1;
  return (
    <View style={{ flex: 1, backgroundColor: '#09080C' }}>
      <LinearGradient colors={[s.glow, '#09080C']} locations={[0, 0.7]} style={StyleSheet.absoluteFill} />
      <Scene key={s.key} s={s} w={w} />
      <View style={{ position: 'absolute', top: ins.top + 10, left: 12, right: 12, flexDirection: 'row', gap: 4 }}>
        {slides.map((x, i) => <Seg key={x.key} state={i < k ? 1 : i === k ? 0 : -1} prog={prog} />)}
      </View>
      <Pressable onPress={() => navigation.goBack()} hitSlop={14} style={{ position: 'absolute', top: ins.top + 24, right: 16, zIndex: 5 }}><Icon name="close" size={22} color="#fff" /></Pressable>
      <View style={{ flex: 1, paddingTop: ins.top + 64, paddingHorizontal: 22, paddingBottom: Math.max(ins.bottom, 14) + 12 }} pointerEvents="none">
        <Text style={{ color: s.color, fontFamily: font.semi, fontSize: 12, letterSpacing: 1.2 }}>{s.title.toUpperCase()}</Text>
        <View style={{ marginTop: 'auto', marginBottom: 14 }}>
          <Count key={s.key} to={s.num} style={{ color: s.color, fontFamily: font.numMedium, fontSize: s.num.length > 5 ? 64 : s.num.length > 3 ? 84 : 104, lineHeight: s.num.length > 5 ? 72 : s.num.length > 3 ? 92 : 112, textShadowColor: s.color + '66', textShadowRadius: 24 }} />
          {!!s.unit && <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 20 }}>{s.unit}</Text>}
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 14, marginTop: 6 }}>{s.sub}</Text>
        </View>
        <Animated.View key={s.key + 'o'} entering={FadeInDown.delay(400).duration(500)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#9B7BFF', shadowColor: '#9B7BFF', shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }} />
          <Text style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 13.5 }}>{s.olos}</Text>
        </Animated.View>
      </View>
      <View style={[StyleSheet.absoluteFill, { top: ins.top + 56, flexDirection: 'row' }]}>
        <Pressable style={{ flex: 1 }} onPress={() => { hTap(); go(k - 1); }} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} delayLongPress={220} />
        <Pressable style={{ flex: 2 }} onPress={() => { hTap(); go(k + 1); }} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} delayLongPress={220} />
      </View>
    </View>);
}

function Seg({ state, prog }: { state: number; prog: SharedValue<number> }) {
  const [w, setW] = useState(0);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: (state === 1 ? 0 : state === -1 ? -1 : prog.value - 1) * w }] }));
  return <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}><Animated.View style={[{ width: '100%', height: 3, backgroundColor: '#fff' }, st]} /></View>;
}

/** Le mot d'Olos sur le poids du mois, selon l'objectif. */
function weightLine(w: number, kind: GoalKind): string {
  if (kind === 'keep') return Math.abs(w) <= 0.15 ? 'Stable, exactement ce que tu voulais.' : w > 0 ? 'Une légère hausse : on ajuste ensemble si elle continue.' : 'Une légère baisse : on ajuste ensemble si elle continue.';
  if (kind === 'loss') return w > -0.1 ? 'La perte est lente ce mois-ci : regarde le conseil de la semaine.' : w >= -0.8 ? 'Un bon rythme, qui protège ton muscle.' : 'C\'est rapide : pense à tes protéines et à tes séances.';
  return w >= 0.3 && w <= 0.7 ? 'Pile dans ton rythme de prise propre.' : w < 0.3 ? 'Un peu lent : on peut ajouter des calories ensemble.' : 'Un rythme soutenu : surveillons la part de gras.';
}
