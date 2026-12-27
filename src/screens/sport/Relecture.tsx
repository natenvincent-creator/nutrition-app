import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { KScroll as ScrollView } from '../../keyboard';
import { hTap, hTick } from '../../haptics';
import { Icon } from '../../icons';
import { StageOlos, useStagePerch } from '../../orb/StageOlos';
import { Card, c, font, s } from '../../ui';
import { fnum } from '../../lib/suivi';
import { Advice, MAX_SETS, applyReview, freshness, reviewSession, setsPerMuscle } from '../../lib/sessionReview';
import { BodyMap } from '../../sport/BodyMap';
import { CapsuleStage, LIGHT, StageTitle, tint } from '../../sport/capsule';
import { BigBtn, Thumb } from '../../sport/kit';
import { litMuscles } from '../../sport/lit';
import { MUSCLE_LABEL } from '../../sport/muscles';
import { reviewBus } from '../../sport/pick';
import { ProgramExercise } from '../../types';
import { Footer, useFooterEnd } from '../../nav/footer';

const OLOS = 72, BAR = 64, SCALE = 14, BODY = 104;
const KIND: Record<Advice['kind'], string> = { order: LIGHT.coral, double: LIGHT.violet, volume: LIGHT.blue };
const box = (col: string) => ({ marginBottom: 10, borderWidth: 1, borderColor: `${col}57`, backgroundColor: tint(col, 0.09) });

/** Rayon d'Olos qui descend le long des corps, trois fois, puis s'éteint. */
function Ray({ h }: { h: number }) {
  const t = useSharedValue(0), on = useIsFocused();
  useEffect(() => { cancelAnimation(t); t.value = 0; if (on) t.value = withDelay(700, withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.quad) }), 3, false)); return () => cancelAnimation(t); }, [on]);
  const a = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.min(t.value, 1 - t.value) * 8), transform: [{ translateY: -56 + (h + 10) * t.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: 56 }, a]}>
      <LinearGradient colors={['rgba(239,232,255,0)', 'rgba(239,232,255,0.3)']} style={{ flex: 1 }} /><View style={{ height: 2, backgroundColor: '#EFE8FF' }} />
    </Animated.View>);
}

/** Jauge verticale de fraîcheur : le niveau glisse quand on passe d'avant à après. */
const Level = React.memo(function Level({ v }: { v: number }) {
  const y = useSharedValue(BAR), col = v > 0.72 ? LIGHT.mint : v > 0.5 ? LIGHT.violet : LIGHT.coral;
  useEffect(() => { y.value = withTiming(BAR * (1 - v), { duration: 520, easing: Easing.bezier(0.2, 0.8, 0.2, 1) }); }, [v]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <View style={st.cell}><Animated.View style={[{ height: BAR, borderRadius: 10, overflow: 'hidden' }, a]}><LinearGradient colors={[col, tint(col, 0.35)]} style={{ flex: 1 }} /></Animated.View></View>;
});

const Volume = React.memo(function Volume({ label, n, col }: { label: string; n: number; col: string }) {
  const [w, setW] = useState(0), x = useSharedValue(0);
  useEffect(() => { x.value = withTiming(Math.min(1, n / SCALE), { duration: 520, easing: Easing.bezier(0.2, 0.8, 0.2, 1) }); }, [n]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: -w * (1 - x.value) }] }));
  return (
    <View accessible accessibilityLabel={`${label}, ${fnum(n)} séries`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 32 }}>
      <Text style={[st.body, { width: 104 }]} numberOfLines={1}>{label}</Text>
      <View style={{ flex: 1, height: 20, justifyContent: 'center' }}>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>{w ? <Animated.View style={[{ width: w, height: 10, borderRadius: 5, backgroundColor: col }, a]} /> : null}</View>
        <View style={{ position: 'absolute', left: `${(MAX_SETS / SCALE) * 100}%`, top: 0, bottom: 0, width: 2, backgroundColor: '#EFE8FF' }} />
      </View>
      <Text style={[st.head, { width: 34, textAlign: 'right' }]}>{fnum(n)}</Text>
    </View>);
});

/**
 * La relecture d'Olos, avant d'enregistrer une séance : ses réglages (ordre, doublons, séries par muscle) à cocher,
 * et l'effet avant / après. Rien ne change sans un appui ; la séance peut toujours rester telle quelle.
 */
export default function Relecture({ route, navigation }: any) {
  const footerEnd = useFooterEnd();
  const ex: ProgramExercise[] = route.params?.ex ?? [], name: string = route.params?.name || 'Ta séance';
  const { width: W } = useWindowDimensions();
  const advice = useMemo(() => reviewSession(ex), [ex]);
  const [on, setOn] = useState<string[]>(() => advice.map((a) => a.id));
  const [after, setAfter] = useState(false), [open, setOpen] = useState<string | null>(null);
  const picked = advice.filter((a) => on.includes(a.id)), n = picked.length;
  const next = useMemo(() => applyReview(ex, picked), [ex, on]);
  const list = after ? next : ex, fresh = freshness(list), vol = setsPerMuscle(list).filter(([, v]) => v >= 1).slice(0, 5);
  const lit = useMemo(() => litMuscles(list, LIGHT.violet), [list]);
  const p = useSharedValue(0);
  useLayoutEffect(() => { navigation.setOptions({ headerTitleAlign: 'left', headerTitle: () => <StageTitle title={name} sub="La relecture d’Olos" /> }); }, []);
  const olos = useStagePerch('SportRelecture'), headH = useHeaderHeight(), ins = useSafeAreaInsets(), top = useRef(0);
  const oy = (76 - 60) * (W / 390);
  const perch = () => olos.spot(W / 2, headH - ins.top - 4 + top.current + oy + OLOS / 2);

  const toggle = (id: string) => { hTick(); setOn((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id])); setAfter(true); };
  const done = (l: ProgramExercise[]) => { const f = reviewBus.onDone; reviewBus.onDone = null; if (f) f(l); else navigation.goBack(); };
  const cw = Math.max(72, (W - 32 - 36 - 8 * (list.length - 1)) / Math.max(1, list.length));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: footerEnd }} showsVerticalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e: any) => olos.scroll(e.nativeEvent.contentOffset.y)}>
        <View onLayout={(e) => { top.current = e.nativeEvent.layout.y; perch(); }}>
          <CapsuleStage colors={[LIGHT.violet]} p={p}>
            {(k, Y) => (<>
              <View style={{ position: 'absolute', left: 0, right: 0, top: Y(158), flexDirection: 'row', justifyContent: 'center', gap: 14 * k }}>
                <BodyMap side="face" state={lit} width={BODY * k} /><BodyMap side="dos" state={lit} width={BODY * k} />
              </View>
              <View pointerEvents="none" style={{ position: 'absolute', left: 60 * k, right: 60 * k, top: Y(158), height: BODY * k * 2.27, overflow: 'hidden' }}><Ray h={BODY * k * 2.27} /></View>
              <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: oy, alignItems: 'center' }}><StageOlos route="SportRelecture" size={OLOS} bandana /></View>
            </>)}
          </CapsuleStage>
        </View>

        <Card pad={16} accent={LIGHT.violet} style={box(LIGHT.violet)}>
          <Text accessibilityRole="header" style={st.title}>{advice.length > 1 ? `${advice.length} réglages proposés` : 'Un réglage proposé'}</Text>
          {advice.map((a, i) => {
            const col = KIND[a.kind], ok = on.includes(a.id);
            return (
              <View key={a.id} style={i > 0 && st.sep}>
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: ok }} onPress={() => toggle(a.id)} style={st.adv}>
                  <View style={[st.tick, ok && { backgroundColor: col, borderColor: col }]}>{ok ? <Icon name="check" size={17} color={c.ink} stroke={2.2} /> : null}</View>
                  <View style={{ flex: 1 }}><Text style={st.head}>{a.title}</Text><Text style={st.small}>{a.sub}</Text></View>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === a.id }} onPress={() => { hTap(); setOpen(open === a.id ? null : a.id); }} style={st.why}>
                  <Text style={{ color: col, fontFamily: font.semi, fontSize: 13 }}>Pourquoi ?</Text><Icon name={open === a.id ? 'up' : 'down'} size={15} color={col} />
                </Pressable>
                {open === a.id ? <Text style={[st.body, { marginLeft: 42, marginBottom: 12 }]}>{a.why}</Text> : null}
              </View>);
          })}
        </Card>

        <Card pad={16} accent={LIGHT.mint} style={box(LIGHT.mint)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[st.eye, { color: LIGHT.mint, flex: 1 }]}>Ta fraîcheur à chaque exercice</Text>
            <View style={st.seg}>
              {['Avant', 'Après'].map((t, i) => <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: after === !!i }} hitSlop={{ top: 6, bottom: 6 }} onPress={() => { hTick(); setAfter(!!i); }} style={[st.segB, after === !!i && { backgroundColor: c.light }]}><Text style={[st.segT, after === !!i && { color: c.ink }]}>{t}</Text></Pressable>)}
            </View>
          </View>
          <ScrollView overScrollMode="never" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 12 }}>
            {list.map((e, i) => (
              <View key={i} accessible accessibilityLabel={`${e.name}, fraîcheur ${Math.round(fresh[i] * 100)} %`} style={{ width: cw, alignItems: 'center' }}>
                <Thumb id={e.exerciseId} size={52} /><Level v={fresh[i]} /><Text style={st.name} numberOfLines={3}>{e.name}</Text>
              </View>))}
          </ScrollView>
          <Text style={[st.small, { marginTop: 10 }]}>Estimation d’Olos, selon les muscles déjà utilisés.</Text>
        </Card>

        <Card pad={16} accent={LIGHT.blue} style={box(LIGHT.blue)}>
          <Text style={[st.eye, { color: LIGHT.blue, marginBottom: 6 }]}>Séries par muscle, {after ? 'après' : 'avant'}</Text>
          {vol.map(([m, v], i) => <Volume key={m} label={MUSCLE_LABEL[m]} n={v} col={[LIGHT.violet, LIGHT.pink, LIGHT.blue, LIGHT.mint, LIGHT.teal][i]} />)}
          <Text style={[st.small, { marginTop: 8 }]}>Le trait marque {MAX_SETS} séries : au-delà, dans la même séance, chaque série ajoute peu de muscle. Un muscle qui aide compte pour une demi-série.</Text>
        </Card>
        {n ? <Pressable accessibilityRole="button" onPress={() => { hTap(); done(ex); }} style={{ height: 50, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#C6C1D3', fontFamily: font.semi, fontSize: 14.5 }}>Garder ma séance telle quelle</Text></Pressable> : null}
      </ScrollView>
      <Footer><BigBtn icon="check" title={n ? `Appliquer ${n > 1 ? `les ${n} réglages` : 'le réglage'}` : 'Enregistrer sans changer'} onPress={() => done(next)} /></Footer>
    </View>);
}

const st = StyleSheet.create({
  title: { color: c.text, fontFamily: font.display, fontSize: 24, lineHeight: 31, marginBottom: 4 },
  eye: { fontFamily: font.semi, fontSize: 13.5 },
  head: { color: c.text, fontFamily: font.semi, fontSize: 15, lineHeight: 20 },
  body: { color: '#D9D4E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  small: { color: '#A29DB3', fontFamily: font.regular, fontSize: 12.5, lineHeight: 17 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.12)' },
  adv: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingTop: 12, minHeight: 52 },
  tick: { width: 29, height: 29, borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  why: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 42, minHeight: 40, alignSelf: 'flex-start', paddingRight: 16 },
  seg: { flexDirection: 'row', padding: 3, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: '#08080B' },
  segB: { height: 34, paddingHorizontal: 12, borderRadius: 10, justifyContent: 'center' },
  segT: { color: '#A29DB3', fontFamily: font.semi, fontSize: 13 },
  cell: { alignSelf: 'stretch', height: BAR, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden', marginTop: 6 },
  name: { color: '#D9D4E6', fontFamily: font.regular, fontSize: 11.5, lineHeight: 15, textAlign: 'center', marginTop: 6 },
});
