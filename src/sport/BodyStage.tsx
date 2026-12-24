import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { useIsFocused } from '@react-navigation/native';
import { SERRE_SPORT_SVG } from '../scenes/serreSport';
import { GROUND } from '../plants';
import { Stage } from '../serrePages';
import { StageOlos } from '../orb/StageOlos';
import { RecoveryReport, etaText, pctColor } from '../lib/recovery';
import { hTap } from '../haptics';
import { Icon } from '../icons';
import { c, font, useReveal } from '../ui';
import { BodyMap } from './BodyMap';
import { BACK_KEYS, FRONT_KEYS, MUSCLE_SHORT, MuscleKey } from './muscles';

type State = Partial<Record<MuscleKey, string>>;
const Y0 = 60, BAND = 392, BW = 120, BH = 272, TOP = 134;
/** Hauteur de chaque muscle sur le corps (dessin de 120 × 272), pour poser son étiquette en face. */
const AT: Record<MuscleKey, number> = { traps: 46, delts: 58, pecs: 70, lats: 90, biceps: 88, triceps: 88, abs: 108, obliques: 106, forearms: 122, lombaires: 122, glutes: 148, adductors: 172, quads: 178, ischios: 186, calves: 232 };
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };

/** Où en est ce muscle, en deux ou trois mots (tous les noms de muscles sont au pluriel). */
export function muscleState(r: RecoveryReport, m: MuscleKey, now = Date.now()): string {
  const x = r.muscles.find((y) => y.m === m);
  if (!x) return 'Prêts';
  if (x.pct < 0.9) return etaText(x.hoursLeft, now).replace('Prêt', 'Prêts');
  const d = x.last ? Math.floor((now - x.last) / 864e5) : 0;
  return d >= 2 ? `${d} jours de repos` : 'Prêts';
}

/** Le corps dans la capsule : allumé sur les muscles de la séance, ou coloré selon sa récupération. */
export function BodyStage({ view, main, helpers, rec, onMuscle, onOlos }: { view: 'ses' | 'rec'; main: MuscleKey[]; helpers: MuscleKey[]; rec: RecoveryReport; onMuscle: (m: MuscleKey) => void; onOlos?: (x: number, y: number) => void }) {
  const r = useReveal({ color: c.accentSoft, dur: 1700, point: (x, y, w) => ({ x: x + w / 2, y: y + 180 }) });
  const best = useMemo(() => { const n = (ks: MuscleKey[]) => main.filter((m) => ks.includes(m)).length; return n(BACK_KEYS) > n(FRONT_KEYS) ? 'dos' as const : 'face' as const; }, [main]);
  const [side, setSide] = useState(best);
  useEffect(() => setSide(best), [best]);
  const lit = useMemo<State>(() => ({ ...Object.fromEntries(helpers.map((m) => [m, '#7C5CE0'])), ...Object.fromEntries(main.map((m) => [m, '#B9A3FF'])) }), [main, helpers]);
  const all = useMemo<State>(() => Object.fromEntries(rec.muscles.map((x) => [x.m, pctColor(x.pct)])), [rec]);
  const labels = useMemo(() => {
    const keys = side === 'dos' ? BACK_KEYS : FRONT_KEYS;
    const last = { l: -99, r: -99 };
    return main.filter((m) => keys.includes(m)).slice(0, 4).sort((a, b) => AT[a] - AT[b]).map((m, i) => {
      const left = i % 2 === 0, k = left ? 'l' : 'r', y = Math.max(AT[m], last[k] + 56); last[k] = y;
      return { m, left, y };
    }).filter((x) => x.y < (x.left ? 172 : 240));
  }, [main, side]);
  const text = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.35) / 0.35) }));
  return (
    <Stage xml={SERRE_SPORT_SVG} y0={Y0} band={BAND} full={500} rref={r.ref} sway={GROUND.sport} v={r.v}>
      {(k, Y, W) => (<>
        <Svg pointerEvents="none" width={W} height={BAND * k} viewBox={`0 ${Y0} 390 ${BAND}`} style={{ position: 'absolute' }}>
          <Defs><RadialGradient id="bsd" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#0A0910" stopOpacity={0.96} /><Stop offset="0.55" stopColor="#0A0910" stopOpacity={0.88} /><Stop offset="1" stopColor="#0A0910" stopOpacity={0} /></RadialGradient></Defs>
          <Ellipse cx={195} cy={270} rx={view === 'rec' ? 165 : 122} ry={168} fill="url(#bsd)" />
        </Svg>
        {view === 'ses' ? (<>
          <Pressable accessibilityRole="button" accessibilityLabel={`Corps de ${side}, muscles de la séance : ${main.map((m) => MUSCLE_SHORT[m]).join(', ')}. Toucher pour le retourner`} onPress={() => { hTap(); setSide(side === 'dos' ? 'face' : 'dos'); }}
            style={{ position: 'absolute', left: (195 - BW / 2) * k, top: Y(TOP), width: BW * k, height: BH * k }}>
            <Turn key={side}><Lit side={side} state={lit} width={BW * k} sig={main.join()} /></Turn>
          </Pressable>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, text]}>
            {labels.map((x) => {
              const sit = muscleState(rec, x.m), pct = rec.muscles.find((y) => y.m === x.m)?.pct ?? 1;
              return (
                <Animated.View key={x.m} entering={FadeIn.duration(300)} style={{ position: 'absolute', top: Y(TOP + x.y) - 18, width: 98 * k, ...(x.left ? { left: 14 } : { right: 14, alignItems: 'flex-end' }) }}>
                  <Text numberOfLines={1} style={{ color: c.text, fontFamily: font.semi, fontSize: 13 }}>{MUSCLE_SHORT[x.m]}</Text>
                  <Text style={{ color: pct >= 0.9 ? '#C6C1D3' : pctColor(pct), fontFamily: font.regular, fontSize: 12, lineHeight: 16, textAlign: x.left ? 'left' : 'right' }}>{sit}</Text>
                </Animated.View>);
            })}
            <View style={{ position: 'absolute', right: 14, top: Y(410), flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon name="swap" size={13} color="#A9A3BC" /><Text style={{ color: '#A9A3BC', fontFamily: font.regular, fontSize: 12 }}>{side === 'dos' ? 'Voir de face' : 'Voir de dos'}</Text></View>
          </Animated.View>
        </>) : (<>
          {(['face', 'dos'] as const).map((sd, i) => (
            <View key={sd} style={{ position: 'absolute', left: (i ? 201 : 77) * k, top: Y(138) }}><Turn delay={i * 90}><BodyMap side={sd} state={all} width={112 * k} onPress={(m) => { hTap(); onMuscle(m); }} /></Turn></View>))}
        </>)}
        <View pointerEvents="box-none" onLayout={(e) => { const { x, y, width } = e.nativeEvent.layout; onOlos?.(x + width / 2, y + width / 2); }} style={{ position: 'absolute', left: -6, top: Y(334) }}><StageOlos route="Sport" size={OLOS} bandana /></View>
      </>)}
    </Stage>);
}
const OLOS = 96;

/** Le corps pivote en arrivant. */
function Turn({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const t = useSharedValue(0);
  useEffect(() => { t.value = withDelay(delay, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) })); }, []);
  const a = useAnimatedStyle(() => ({ opacity: Math.min(1, t.value * 1.6), transform: [{ perspective: 700 }, { rotateY: `${78 * (1 - t.value)}deg` }] }));
  return <Animated.View style={a}>{children}</Animated.View>;
}

/** Les muscles respirent quelques fois à l'arrivée, puis restent allumés (pas de boucle sans fin). */
function Lit({ side, state, width, sig }: { side: 'face' | 'dos'; state: State; width: number; sig: string }) {
  const p = useSharedValue(1), focused = useIsFocused();
  useEffect(() => { p.value = 1; if (focused) p.value = withDelay(700, withRepeat(withSequence(withTiming(0.55, { duration: 1100 }), withTiming(1, { duration: 1100 })), 3, false)); }, [focused, side, sig]);
  const a = useAnimatedStyle(() => ({ opacity: p.value }));
  return (
    <View>
      <BodyMap side={side} state={NONE} width={width} />
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, a]}><BodyMap side={side} state={state} width={width} /></Animated.View>
    </View>);
}
const NONE: State = {};
