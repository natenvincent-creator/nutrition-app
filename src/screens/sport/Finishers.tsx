import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, SharedValue, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { hSuccess, hTap } from '../../haptics';
import { Icon } from '../../icons';
import { alert } from '../../kit';
import { Card, c, font, s } from '../../ui';
import { Group } from '../../data/exercises';
import { liftGroup, liftName } from '../../data/liftInfo';
import { FINISHERS, FIN_DEFAULT, Finisher, bestScore, better, finExerciseChoices, scoreText } from '../../data/finishers';
import { CapsuleStage, LIGHT, Near, StageTitle, SwipeStrip, tint, useSwipePages } from '../../sport/capsule';
import { BigBtn, IconBtn, Pill, Thumb } from '../../sport/kit';
import { finisherBus, pickBus } from '../../sport/pick';
import { Program, ProgramExercise } from '../../types';
import { Footer, useFooterEnd } from '../../nav/footer';

const FLAME = require('../../../assets/shop/flamme-teinte.png');
const HALO = require('../../../assets/shop/flamme-teinte-halo.png');
/** Une lumière par finisher. */
const LIGHTS: Record<string, string> = { myo: LIGHT.violet, '21': LIGHT.pink, drop: LIGHT.coral, '100': LIGHT.blue, emom: LIGHT.mint, iso: LIGHT.teal };
const COL = FINISHERS.map((f) => LIGHTS[f.id] ?? LIGHT.violet);
const LEVEL = ['', 'intensité modérée', 'intensité élevée', 'intensité maximale'];

const light = (hex: string) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * 0.5)).join(',')})`; };

/** Flamme en trois couches, posée sur le socle : plus le finisher est dur, plus elle est grande. */
function Flame({ f, col, k, t }: { f: Finisher; col: string; k: number; t: SharedValue<number> }) {
  const w = [0, 118, 150, 184][f.flames] * k, h = (w * 150) / 140;
  const outer = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + t.value * 0.045 }, { scaleX: 1 - t.value * 0.02 }] }));
  const inner = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - t.value * 0.07 }] }));
  const box = (q: number) => ({ position: 'absolute' as const, bottom: 0, left: (w * (1 - q)) / 2, width: w * q, height: h * q, transformOrigin: 'bottom' as const });
  return (
    <View style={{ width: w, height: h }}>
      <Image source={HALO} style={[box(1), { tintColor: col, opacity: 0.85 }]} />
      <Animated.View style={[box(1), outer]}><Image source={FLAME} style={{ width: '100%', height: '100%', tintColor: col }} /></Animated.View>
      <Animated.View style={[box(0.62), inner]}><Image source={FLAME} style={{ width: '100%', height: '100%', tintColor: light(col) }} /></Animated.View>
      <Animated.View style={[box(0.34), outer]}><Image source={FLAME} style={{ width: '100%', height: '100%', tintColor: '#FFFFFF' }} /></Animated.View>
    </View>);
}

/** Profil de l'effort : un bloc par série, large selon les reps, haut selon la charge. */
function Profile({ f, col }: { f: Finisher; col: string }) {
  const reps = f.steps.reduce((t, x) => t + x.reps, 0), secs = f.steps[0].unit === 's', rest = f.steps[0].rest;
  return (
    <View style={{ marginTop: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: rest ? 6 : 2, height: 72 }}>
        {f.steps.map((x, i) => <View key={i} style={{ flex: x.reps, height: 14 + 58 * x.pct, borderRadius: 8, backgroundColor: col, opacity: 1 - (i / f.steps.length) * 0.45, alignItems: 'center', justifyContent: 'center' }}><Text style={st.barT} numberOfLines={1}>{x.reps}{x.unit ?? ''}</Text></View>)}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 7 }}>
        <Text style={st.small}>{f.steps.length > 1 && f.steps.some((x) => x.pct !== f.steps[0].pct) ? 'Hauteur : charge' : `${Math.round(f.steps[0].pct * 100)} % de ta charge`}{rest ? `, ${rest} s de pause` : ', sans pause'}</Text>
        <Text style={st.small}>{reps} {secs ? 's' : 'reps'}</Text>
      </View>
    </View>);
}

/**
 * Finishers : une flamme sous verre par protocole, qu'on balaie du doigt. La couleur change avec le finisher, la taille dit l'intensité.
 * En mode choix (éditeur, lancement, séance), on choisit aussi l'exercice ; sinon on l'ajoute à une séance type.
 */
export default function Finishers({ route, navigation }: any) {
  const footerEnd = useFooterEnd();
  const { sessions, programs, setPrograms } = useStore();
  const focused = useIsFocused();
  const pick: boolean = !!route.params?.pick;
  const ex: ProgramExercise[] = route.params?.exercises ?? [];
  const group: Group | null = route.params?.group ?? null;
  const [tab, setTab] = useState(() => {
    const cur = FINISHERS.findIndex((f) => f.id === route.params?.current?.id);
    return cur >= 0 ? cur : Math.max(0, group ? FINISHERS.findIndex((f) => f.best[0] === group) : 0);
  });
  const [exId, setExId] = useState<string | null>(route.params?.current?.exerciseId ?? null);
  const [extra, setExtra] = useState<string[]>([]);
  const [heights, setHeights] = useState<number[]>(() => FINISHERS.map(() => 0));
  const { width, pan, p, strip, go } = useSwipePages(FINISHERS.length, tab, setTab);
  const choices = Array.from(new Set([...(exId ? [exId] : []), ...extra, ...finExerciseChoices(ex, group ?? undefined)]));
  const target = exId ?? choices[0] ?? (group ? FIN_DEFAULT[group] : 'curl-db');
  const cur = FINISHERS[tab];
  useLayoutEffect(() => { navigation.setOptions({ headerTitleAlign: 'left', headerTitle: () => <StageTitle title="Finishers" sub={`${FINISHERS.length} protocoles`} /> }); }, []);

  // La flamme vacille quelques secondes à chaque finisher, puis se pose.
  const t = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(t); t.value = 0;
    if (focused) t.value = withRepeat(withTiming(1, { duration: 620, easing: Easing.inOut(Easing.sin) }), 12, true);
    return () => cancelAnimation(t);
  }, [tab, focused]);

  const other = () => {
    pickBus.onPick = (ids) => { if (ids[0]) { setExtra((x) => [ids[0], ...x]); setExId(ids[0]); } };
    navigation.navigate('SportBiblio', { pick: true });
  };
  const choose = () => { hSuccess(); finisherBus.onPick?.({ id: cur.id, exerciseId: target }); finisherBus.onPick = null; navigation.goBack(); };
  const addTo = (pr: Program) => {
    const exerciseId = finExerciseChoices(pr.exercises)[0] ?? FIN_DEFAULT[cur.best[0]];
    setPrograms((all) => all.map((x) => (x.id === pr.id ? { ...x, finisher: { id: cur.id, exerciseId } } : x)));
    hSuccess(); alert('Finisher ajouté', `${cur.name} terminera « ${pr.name} », sur ${liftName(exerciseId).toLowerCase()}. Tu peux changer l’exercice en modifiant la séance.`);
  };
  const add = () => {
    hTap();
    if (!programs.length) { alert('Aucune séance type', 'Crée d’abord une séance : tu pourras lui ajouter ce finisher.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Créer une séance', onPress: () => navigation.navigate('SportEditeur') }]); return; }
    alert('À quelle séance ?', `${cur.name} sera proposé à la fin.`, [...programs.slice(0, 7).map((x) => ({ text: x.finisher ? `${x.name} (remplace son finisher)` : x.name, onPress: () => addTo(x) })), { text: 'Annuler', style: 'cancel' as const }]);
  };

  const pages = FINISHERS.map((f, i) => {
    const col = COL[i];
    // En mode choix : record sur l'exercice choisi. Sinon : meilleur score, quel que soit l'exercice.
    const any = sessions.map((x) => x.finisher).filter((x) => x && x.id === f.id && x.score > 0).sort((a, b) => (better(f.score, a!.score, b!.score) ? -1 : 1))[0];
    const best = pick ? bestScore(sessions, f.id, target) : any?.score ?? null, on = pick ? target : any?.exerciseId;
    return (<>
      <Card pad={16} accent={col} style={{ marginBottom: 10, borderWidth: 1, borderColor: `${col}57`, backgroundColor: tint(col, 0.09) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Text style={{ color: col, fontFamily: font.semi, fontSize: 13 }}>{f.minutes} min, {LEVEL[f.flames]}</Text><Text accessibilityRole="header" style={st.name}>{f.name}</Text></View>
          {group && f.best.includes(group) ? <Pill text={`Idéal ${group.toLowerCase()}`} color={col} /> : null}
        </View>
        <Text style={[st.body, { marginTop: 6 }]}>{f.short}</Text>
        <Profile f={f} col={col} />
      </Card>
      {pick ? (
        <Card pad={14} style={{ marginBottom: 10 }}>
          <Text style={st.head}>Sur quel exercice ?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {choices.map((id) => (
              <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: target === id }} onPress={() => { hTap(); setExId(id); }} style={[st.exChip, target === id && { borderColor: col, backgroundColor: `${col}26` }]}>
                <Thumb id={id} size={34} /><Text style={[st.exT, target === id && { color: c.text }]} numberOfLines={1}>{liftName(id)}</Text>
              </Pressable>))}
            <Pressable accessibilityRole="button" onPress={other} style={[st.exChip, { paddingLeft: 12, borderStyle: 'dashed' }]}><Icon name="search" size={15} color={c.accentSoft} /><Text style={[st.exT, { color: c.accentSoft }]}>Autre exercice</Text></Pressable>
          </View>
        </Card>) : null}
      <Card pad={14} accent={col} style={{ marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
          <View style={[st.badge, { backgroundColor: `${col}26` }]}><Icon name="trophy" size={19} color={col} /></View>
          <View style={{ flex: 1 }}><Text style={st.head}>{best != null ? `Record à battre : ${scoreText(f.score, best)}` : 'Pas encore de record'}</Text><Text style={st.small}>{best != null && on ? liftName(on) : 'Ton premier score sera ta référence.'}</Text></View>
        </View>
      </Card>
      <Card pad={16} style={{ marginBottom: 10 }}>
        <Text style={{ color: col, fontFamily: font.semi, fontSize: 13 }}>Déroulé</Text>
        {f.how.map((h, n) => <View key={n} style={st.step}><View style={[st.stepN, { backgroundColor: col }]}><Text style={st.stepNT}>{n + 1}</Text></View><Text style={[st.body, { flex: 1 }]}>{h}</Text></View>)}
      </Card>
      <Card pad={16} style={{ marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', gap: 13 }}><Icon name="bulb" size={19} color={col} /><Text style={[st.body, { flex: 1 }]}>{f.why}</Text></View>
        <Text style={[st.small, { marginTop: 12 }]}>Muscles conseillés : {f.best.map((g) => g.toLowerCase()).join(', ')}.{pick && liftGroup(target) ? ' Il compte dans ta récupération comme une série de travail.' : ''}</Text>
      </Card>
    </>);
  });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: footerEnd }} showsVerticalScrollIndicator={false}>
        <GestureDetector gesture={pan}>
          <View collapsable={false} style={{ marginHorizontal: -16, paddingHorizontal: 16 }}>
            <CapsuleStage colors={COL} p={p}>
              {(k, Y) => (<>
                {FINISHERS.map((f, i) => (Math.abs(i - tab) > 1 ? null : (
                  <Near key={f.id} p={p} i={i} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: Y(408), alignItems: 'center', justifyContent: 'flex-end' }}><Flame f={f} col={COL[i]} k={k} t={t} /></Near>)))}
                {tab > 0 ? <View style={{ position: 'absolute', left: 14, top: Y(270) }}><IconBtn name="back" size={46} label="Finisher précédent" onPress={() => go(tab - 1)} /></View> : null}
                {tab < FINISHERS.length - 1 ? <View style={{ position: 'absolute', right: 14, top: Y(270) }}><IconBtn name="chevron" size={46} label="Finisher suivant" onPress={() => go(tab + 1)} /></View> : null}
              </>)}
            </CapsuleStage>
            <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 2 }}>
              {FINISHERS.map((f, i) => (
                <Pressable key={f.id} accessibilityRole="tab" accessibilityLabel={f.name} accessibilityState={{ selected: tab === i }} onPress={() => { hTap(); go(i); }} style={st.dotHit}>
                  <View style={{ width: tab === i ? 26 : 8, height: 8, borderRadius: 4, backgroundColor: tab === i ? COL[i] : 'rgba(255,255,255,0.22)' }} />
                </Pressable>))}
            </View>
            <SwipeStrip pages={pages} strip={strip} width={width} height={heights[tab]} onHeight={(i, h) => setHeights((o) => (o[i] === h ? o : o.map((v, j) => (j === i ? h : v))))} />
          </View>
        </GestureDetector>
      </ScrollView>
      <Footer><BigBtn icon={pick ? 'flame' : 'plus'} title={pick ? `Choisir ${cur.name}` : 'Ajouter à une séance'} onPress={pick ? choose : add} color={c.accent} /></Footer>
    </View>);
}

const st = StyleSheet.create({
  name: { color: c.text, fontFamily: font.display, fontSize: 26, lineHeight: 34 },
  body: { color: '#D9D4E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  small: { color: '#A29DB3', fontFamily: font.regular, fontSize: 12.5 },
  head: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  barT: { color: c.ink, fontFamily: font.semi, fontSize: 12.5 },
  badge: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  step: { flexDirection: 'row', gap: 12, marginTop: 12, alignItems: 'flex-start' },
  stepN: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepNT: { color: c.ink, fontFamily: font.semi, fontSize: 12.5 },
  dotHit: { minWidth: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
  exChip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingRight: 12, paddingLeft: 5, borderRadius: 999, borderWidth: 1, borderColor: c.border, maxWidth: '100%' },
  exT: { color: '#B8B2CC', fontFamily: font.medium, fontSize: 13, flexShrink: 1 },
});
