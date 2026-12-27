import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { hTick } from '../haptics';
import { Chip, c, font } from '../ui';
import { Ideal, cyclesBetween } from '../lib/bedtime';

const DAY = 1440, START = 1080, LEN = 1080; // frise de 18 h à 12 h le lendemain
const STEP = 5, HANDLE = 34;
const fmt = (m: number) => { const x = ((Math.round(m) % DAY) + DAY) % DAY; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
const dur = (bed: number, wake: number) => { const d = ((((wake - bed) % DAY) + DAY) % DAY); return `${Math.floor(d / 60)} h ${String(d % 60).padStart(2, '0')}`; };
const norm = (m: number) => ((Math.round(m) % DAY) + DAY) % DAY;
const toFrac = (m: number) => { 'worklet'; return Math.min(1, Math.max(0, ((((m - START) % DAY) + DAY) % DAY) / LEN)); };

/**
 * Frise de la nuit : une barre de 18 h à 12 h, deux poignées aimantées toutes les 5 min avec bulle d'heure.
 * Cartes Couché / Réveillé pour choisir la poignée à régler au bouton ±5 / ±15, raccourcis de durée.
 * Pendant le geste tout passe par des valeurs partagées ; le parent n'est prévenu qu'à la fin.
 */
export function SleepTimeline({ bed, wake, onChange, yesterday, ideal }: { bed: number; wake: number; onChange: (bed: number, wake: number) => void; yesterday?: { bed: number; wake: number } | null; ideal?: Ideal | null }) {
  const { width: sw } = useWindowDimensions();
  const W = Math.max(220, sw - 64 - 24), usable = W - HANDLE;
  const bedV = useSharedValue(bed), wakeV = useSharedValue(wake), active = useSharedValue(0);
  const [shown, setShown] = useState({ bed, wake });
  const [act, setAct] = useState<'bed' | 'wake'>('bed');
  const cb = useRef(onChange); cb.current = onChange;
  useEffect(() => { bedV.value = bed; wakeV.value = wake; setShown({ bed, wake }); }, [bed, wake]);

  const tick = (b: number, w: number) => { hTick(); setShown({ bed: b, wake: w }); };
  const done = (b: number, w: number, which: number) => { setShown({ bed: b, wake: w }); setAct(which === 1 ? 'bed' : 'wake'); cb.current(b, w); };

  const pan = Gesture.Pan().minDistance(0)
    .onBegin((e) => {
      'worklet';
      const f = Math.min(1, Math.max(0, (e.x - HANDLE / 2) / usable));
      active.value = Math.abs(toFrac(bedV.value) - f) <= Math.abs(toFrac(wakeV.value) - f) ? 1 : 2;
    })
    .onUpdate((e) => {
      'worklet';
      const f = Math.min(1, Math.max(0, (e.x - HANDLE / 2) / usable));
      const m = (Math.round((START + f * LEN) / STEP) * STEP) % DAY;
      const cur = active.value === 1 ? bedV.value : wakeV.value;
      if (m === cur) return;
      if (active.value === 1) bedV.value = m; else wakeV.value = m;
      runOnJS(tick)(bedV.value, wakeV.value);
    })
    .onFinalize(() => {
      'worklet';
      if (active.value !== 0) { const w = active.value; active.value = 0; runOnJS(done)(bedV.value, wakeV.value, w); }
    });

  const xOf = (m: number) => HANDLE / 2 + toFrac(m) * usable;
  const bedStyle = useAnimatedStyle(() => ({ left: HANDLE / 2 + toFrac(bedV.value) * usable - HANDLE / 2 }));
  const wakeStyle = useAnimatedStyle(() => ({ left: HANDLE / 2 + toFrac(wakeV.value) * usable - HANDLE / 2 }));
  const fillStyle = useAnimatedStyle(() => { const a = HANDLE / 2 + toFrac(bedV.value) * usable, b = HANDLE / 2 + toFrac(wakeV.value) * usable; return { left: a, width: Math.max(0, b - a) }; });

  const set = (b: number, w: number) => { setShown({ bed: b, wake: w }); cb.current(b, w); };
  const nudge = (d: number) => { hTick(); act === 'bed' ? set(norm(shown.bed + d), shown.wake) : set(shown.bed, norm(shown.wake + d)); };
  const bubble = (m: number, col: string) => <View style={{ position: 'absolute', top: 0, left: xOf(m) - 26, width: 52, alignItems: 'center' }}><View style={{ backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, borderBottomWidth: 2, borderBottomColor: col }}><Text style={{ color: '#111', fontFamily: font.bold, fontSize: 12 }}>{fmt(m)}</Text></View></View>;

  const card = (which: 'bed' | 'wake', label: string, col: string, m: number) => (
    <Pressable onPress={() => setAct(which)} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 16, borderWidth: 1.5, borderColor: act === which ? col : c.border, backgroundColor: act === which ? col + '1A' : 'transparent' }}>
      <Text style={{ color: col, fontFamily: font.semi, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 26 }}>{fmt(m)}</Text>
    </Pressable>
  );
  const Btn = ({ t, d }: { t: string; d: number }) => <Pressable onPress={() => nudge(d)} style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)' }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14 }}>{t}</Text></Pressable>;
  const hours = [[18, 0], [21, 1 / 6], [0, 2 / 6], [3, 3 / 6], [6, 4 / 6], [9, 5 / 6], [12, 1]] as const;

  return (
    <View>
      <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 34, textAlign: 'center' }}>{dur(shown.bed, shown.wake)}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.5)', fontFamily: font.regular, fontSize: 12, textAlign: 'center' }}>de sommeil, {Math.max(0, cyclesBetween(shown.bed, shown.wake))} cycles complets de 90 min</Text>
      <GestureDetector gesture={pan}>
        <View style={{ width: W, height: 96, alignSelf: 'center', marginTop: 10 }} collapsable={false}>
          {bubble(shown.bed, c.indigo)}{bubble(shown.wake, c.amber)}
          <View style={{ position: 'absolute', left: HANDLE / 2, right: HANDLE / 2, top: 41, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.08)' }} />
          <Animated.View style={[{ position: 'absolute', top: 41, height: 14, borderRadius: 7, overflow: 'hidden' }, fillStyle]}>
            <LinearGradient colors={[c.indigo, c.accent, c.amber]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
          </Animated.View>
          {Array.from({ length: Math.max(0, cyclesBetween(shown.bed, shown.wake)) }, (_, i) => {
            const t = norm(shown.bed + 15 + (i + 1) * 90);
            return <View key={i} pointerEvents="none" style={{ position: 'absolute', top: 44, left: xOf(t) - 1, width: 2, height: 8, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.75)' }} />;
          })}
          {ideal && <View pointerEvents="none" style={{ position: 'absolute', top: 18, left: xOf(ideal.bed) - 22, width: 44, alignItems: 'center' }}>
            <Text style={{ color: c.mint, fontFamily: font.semi, fontSize: 10 }}>Idéal</Text>
            <View style={{ width: 10, height: 10, transform: [{ rotate: '45deg' }], borderWidth: 1.5, borderColor: c.mint, backgroundColor: 'rgba(143,217,182,0.25)', marginTop: 2, shadowColor: c.mint, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }} />
          </View>}
          <Animated.View style={[{ position: 'absolute', top: 31, width: HANDLE, height: HANDLE, borderRadius: HANDLE / 2, backgroundColor: '#fff', borderWidth: 4, borderColor: c.indigo }, bedStyle]} />
          <Animated.View style={[{ position: 'absolute', top: 31, width: HANDLE, height: HANDLE, borderRadius: HANDLE / 2, backgroundColor: '#fff', borderWidth: 4, borderColor: c.amber }, wakeStyle]} />
          {hours.map(([h, f]) => <Text key={h} style={{ position: 'absolute', top: 72, left: HANDLE / 2 + f * usable - 14, width: 28, textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontFamily: font.regular, fontSize: 10 }}>{h} h</Text>)}
        </View>
      </GestureDetector>
      {ideal && <View style={{ borderRadius: 14, borderWidth: 1, borderColor: 'rgba(143,217,182,0.4)', backgroundColor: 'rgba(143,217,182,0.08)', padding: 10, marginTop: 6 }}>
        <Text style={{ color: c.mint, fontFamily: font.semi, fontSize: 13 }}>Ce soir : couche-toi à {fmt(ideal.bed)}</Text>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 2 }}>Pour te réveiller vers {fmt(ideal.wake)} : {ideal.cycles} cycles de 90 min et 15 min pour t'endormir{ideal.debtMin >= 30 && ideal.cycles >= 6 ? `, avec une marge pour ta dette de sommeil (${String(Math.round(ideal.debtMin / 6) / 10).replace('.', ',')} h)` : ''}.</Text>
      </View>}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>{card('bed', 'Couché', c.indigo, shown.bed)}{card('wake', 'Réveillé', c.amber, shown.wake)}</View>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}><Btn t="−15" d={-15} /><Btn t="−5" d={-5} /><Btn t="+5" d={5} /><Btn t="+15" d={15} /></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
        {[7, 8, 9].map((h) => <Chip key={h} label={`${h} h`} onPress={() => set(shown.bed, norm(shown.bed + h * 60))} />)}
        {yesterday ? <Chip label="Comme hier" onPress={() => set(yesterday.bed, yesterday.wake)} /> : null}
      </View>
      <Text style={{ color: 'rgba(255,255,255,0.4)', fontFamily: font.regular, fontSize: 12, marginTop: 8, textAlign: 'center' }}>Glisse les points (pas de 5 min) ou touche une carte puis ±</Text>
    </View>
  );
}
