import { doneText, eachSide, holdValue, isHold } from '../../data/holds';
import { PAGE_END } from '../../lib/pageEnd';
import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Circle, Path } from 'react-native-svg';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { Card, c, font, s } from '../../ui';
import { Icon, IconName } from '../../icons';
import { hTap, hTick } from '../../haptics';
import { info, liftGroup, liftName } from '../../data/liftInfo';
import { TEMPO_LABEL, guide } from '../../data/liftGuide';
import { e1rm } from '../../lib/nutrition';
import { etaText, pctColor } from '../../lib/recovery';
import { fnum, frDate } from '../../lib/suivi';
import { Mannequin, hasPlume } from '../../sport/Mannequin';
import { useMannequinPrefs } from '../../sport/mannequinPrefs';
import { RepClock, useRepClock } from '../../sport/PlumeView';
import { BACK_KEYS, FRONT_KEYS, MUSCLE_LABEL, liftMuscles } from '../../sport/muscles';
import { BodyMap } from '../../sport/BodyMap';
import { useRecovery } from '../../sport/recoveryKit';
import { IconBtn, Pill, Thumb } from '../../sport/kit';
import { fmt } from '../../sport/live';
import { Flames } from '../../sport/Flames';
import { CapsuleStage, LIGHT, Near, StageTitle, SwipeStrip, tint, useSwipePages } from '../../sport/capsule';

const TABS = ['Exécution', 'Effort', 'Récup.', 'Charges'];
/** Une couleur de lumière par onglet. */
const COL = [LIGHT.violet, LIGHT.coral, LIGHT.mint, LIGHT.blue];
const LEVEL_N = { 'Débutant': 1, 'Intermédiaire': 2, 'Avancé': 3 } as const;
const DOMS = ['', 'Légères', 'Moyennes', 'Marquées'];

/** Section dépliable, avec sa propre couleur. */
function Acc({ title, sub, icon, col, children }: { title: string; sub: string; icon: IconName; col: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={st.acc}>
      <Pressable onPress={() => { hTick(); setOpen((o) => !o); }} style={st.accHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={[st.accIcon, { backgroundColor: `${col}26` }]}><Icon name={icon} size={18} color={col} /></View>
        <View style={{ flex: 1 }}><Text style={st.accT}>{title}</Text><Text style={st.accS} numberOfLines={1}>{sub}</Text></View>
        <View style={{ transform: [{ rotate: open ? '270deg' : '90deg' }] }}><Icon name="chevron" size={18} color={c.mute} /></View>
      </Pressable>
      {open ? <View style={st.accBody}>{children}</View> : null}
    </View>);
}

/** Carte principale d'un onglet, teintée par sa lumière. */
const Panel = ({ col, title, children }: { col: string; title: string; children: React.ReactNode }) => (
  <Card pad={16} accent={col} style={{ marginBottom: 10, borderWidth: 1, borderColor: `${col}57`, backgroundColor: tint(col, 0.09) }}>
    <Text style={{ color: col, fontFamily: font.semi, fontSize: 13 }}>{title}</Text>
    {children}
  </Card>);
const Big = ({ v, l }: { v: string; l?: string }) => <Text style={st.big}>{v}{l ? <Text style={st.bigL}>  {l}</Text> : null}</Text>;

/** Rythme d'une répétition : les trois phases se remplissent avec le geste du mannequin, ou trois fois puis restent pleines s'il n'a pas d'horloge. */
function Tempo({ parts, col, clock }: { parts: number[]; col: string; clock?: RepClock }) {
  const total = parts.reduce((a, b) => a + b, 0) || 1, t = useSharedValue(0), focused = useIsFocused();
  useEffect(() => { t.value = 0; t.value = focused ? withRepeat(withTiming(1, { duration: total * 1000 + 600, easing: Easing.linear }), 3, false) : 1; }, [focused, total]);
  const sec = useDerivedValue(() => (clock ? clock.t.value : t.value * 1.08 * total), [clock?.t, total]);
  let at = 0;
  return (
    <View style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}>
      {TEMPO_LABEL.map((l, i) => { const from = at; at += parts[i]; return (
        <View key={l} style={{ flex: Math.max(1, parts[i]), minWidth: 58 }}>
          <Phase t={sec} from={from} to={at} col={col} />
          <Text style={st.tempoV}>{parts[i]} s</Text><Text style={st.small}>{l}</Text>
        </View>); })}
    </View>);
}
function Phase({ t, from, to, col }: { t: any; from: number; to: number; col: string }) {
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: `${-100 * (1 - Math.max(0, Math.min(1, (t.value - from) / Math.max(0.001, to - from))))}%` }] }) as any);
  return <View style={{ height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: `${col}33` }}><Animated.View style={[{ height: 12, borderRadius: 6, backgroundColor: col }, a]} /></View>;
}

/** Courbe simple : le dernier point est en clair. */
function Curve({ pts, col, height = 96, dots = true }: { pts: number[]; col: string; height?: number; dots?: boolean }) {
  const W = 310, mn = Math.min(...pts), mx = Math.max(...pts), n = pts.length;
  const P = pts.map((v, i) => [8 + (i * (W - 16)) / Math.max(1, n - 1), height - 12 - ((v - mn) / (mx - mn || 1)) * (height - 28)]);
  const d = P.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('');
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`} style={{ marginTop: 6 }}>
      <Path d={`${d}L${P[n - 1][0]} ${height}L${P[0][0]} ${height}Z`} fill={col} opacity={0.14} />
      <Path d={d} fill="none" stroke={col} strokeWidth={2.4} strokeLinejoin="round" />
      {dots ? P.map((q, i) => <Circle key={i} cx={q[0]} cy={q[1]} r={i === n - 1 ? 5 : 3} fill={i === n - 1 ? '#FFFFFF' : col} />) : null}
    </Svg>);
}
const Line = ({ icon, col, text }: { icon: IconName; col: string; text: string }) => <View style={st.line}><Icon name={icon} size={16} color={col} /><Text style={st.body}>{text}</Text></View>;
const Fact = ({ v, l, right, top, flames }: { v: string; l: string; right?: boolean; top: number; flames?: number }) => (
  <View pointerEvents="none" style={[{ position: 'absolute', top }, right ? { right: 16, alignItems: 'flex-end' } : { left: 16 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{flames ? <Flames level={flames} size={13} /> : null}<Text style={st.factV}>{v}</Text></View><Text style={st.factL}>{l}</Text></View>);

/**
 * Fiche d'exercice : le mannequin sous la capsule, puis quatre onglets qu'on balaie du doigt, de partout sur la page.
 * Chaque onglet a sa lumière (violet, corail, vert, bleu), qui se mélange à la suivante pendant le geste.
 */
export default function Exercice({ route, navigation }: any) {
  const id: string = route.params?.id;
  const { sessions } = useStore();
  const rec = useRecovery();
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const [tab, setTab] = useState(0);
  const [heights, setHeights] = useState<number[]>([0, 0, 0, 0]);
  const { width, pan, p, strip, go } = useSwipePages(TABS.length, 0, setTab);
  const inf = info(id), gd = useMemo(() => guide(id), [id]), g = liftGroup(id);
  const ms = useMemo(() => liftMuscles(id), [id]);
  useLayoutEffect(() => { navigation.setOptions({ headerTitleAlign: 'left', headerTitle: () => <StageTitle title={liftName(id)} sub={[g, inf.gear].filter(Boolean).join(', ')} /> }); }, [id]);

  const hist = useMemo(() => sessions.flatMap((x) => x.exercises.filter((e) => e.exerciseId === id && e.sets.length).map((e) => ({ date: x.date, sets: e.sets, best: Math.max(...e.sets.map((t) => e1rm(t.weightKg, t.reps))), kg: Math.max(...e.sets.map((t) => t.weightKg)), reps: Math.max(...e.sets.map((t) => t.reps)) }))).sort((a, b) => a.date.localeCompare(b.date)), [sessions, id]);
  // Sans charge (poids du corps, ou charge non notée), on suit les répétitions plutôt qu'un « record à 0 kg ».
  const loaded = hist.filter((h) => h.kg > 0), byKg = loaded.length > 0, track = byKg ? loaded : hist;
  const val = (h: (typeof hist)[number]) => (byKg ? h.kg : h.reps);
  const first = track[0], last = hist[hist.length - 1], gain = track.length > 1 ? val(track[track.length - 1]) - val(first) : 0;
  const hold = isHold(id), unit = byKg ? 'kg' : hold ? 's' : 'rép.';
  const record = byKg ? Math.max(...loaded.map((h) => h.best)) : 0;
  const top = last ? last.sets.reduce((b, x) => (x.weightKg > b.weightKg || (x.weightKg === b.weightKg && x.reps > b.reps) ? x : b), last.sets[0]) : null;
  const [loReps, hiReps] = gd.reps.split(' à ').map(Number);
  const target = top ? hold ? { t: `${holdValue(id, top.reps) + 5} secondes`, d: '+5 s' } : (top.weightKg > 0 && top.reps >= hiReps ? { t: `${fnum(top.weightKg + 2.5)} kg × ${loReps}`, d: '+2,5 kg' } : top.weightKg > 0 ? { t: `${fnum(top.weightKg)} kg × ${top.reps + 1}`, d: '+1 rép.' } : { t: `${top.reps + 1} répétitions`, d: '+1 rép.' }) : null;
  const mRec = rec.muscles.find((x) => x.m === ms.primary)!;

  const tempo = gd.tempo.split('-').map(Number), timed = tempo.length === 3 && tempo.every((x) => x >= 0) && tempo[0] > 0;
  // le mannequin et les barres de rythme suivent la même horloge
  const look = useMannequinPrefs(), onScreen = useIsFocused(), plume = look.anim && hasPlume(id, look.sex);
  const clock = useRepClock(timed ? tempo : undefined, plume && onScreen && !paused, slow ? 0.5 : 1);
  const W = width - 64;
  const bodies = useMemo(() => {
    const state = { ...Object.fromEntries(ms.secondary.map((m) => [m, `${COL[2]}66`])), [ms.primary]: COL[2] };
    const inFront = FRONT_KEYS.includes(ms.primary) && !(BACK_KEYS.includes(ms.primary) && ms.secondary.filter((m) => BACK_KEYS.includes(m)).length > ms.secondary.filter((m) => FRONT_KEYS.includes(m)).length);
    return { state, side: inFront ? 'face' as const : 'dos' as const };
  }, [ms]);
  const reserve = gd.rpe[1] >= 10 ? '0 à 1' : gd.rpe[0] <= 7 ? '2 à 3' : '1 à 2';

  const pages = [
    <>
      {timed ? <Panel col={COL[0]} title="Le rythme d’une répétition"><Tempo parts={tempo} col={COL[0]} clock={plume ? clock : undefined} /></Panel> : null}
      <Panel col={COL[0]} title="Pas à pas">
        {gd.steps.map((x, i) => (
          <View key={i} style={st.step}>
            <View style={[st.stepN, { backgroundColor: COL[0] }]}><Text style={st.stepNT}>{i + 1}</Text></View>
            <View style={{ flex: 1 }}><Text style={st.stepT}>{x.t}</Text><Text style={st.body}>{x.d}</Text></View>
          </View>))}
      </Panel>
      <Acc title="Erreurs fréquentes" sub={`${gd.errors.length} points à surveiller`} icon="warn" col={LIGHT.coral}>{gd.errors.map((t, i) => <Line key={i} icon="warn" col={LIGHT.coral} text={t} />)}</Acc>
      <Acc title="Respiration" sub={gd.breath} icon="wind" col={LIGHT.blue}><Text style={st.body}>{gd.breath}</Text></Acc>
      <Acc title="Sécurité" sub="Charge, douleur, adaptations" icon="shield" col={LIGHT.mint}><Text style={st.body}>{gd.safety}</Text></Acc>
    </>,
    <>
      <Panel col={COL[1]} title="Intensité visée">
        <Big v={hold ? '5 à 10' : reserve} l={hold ? 'secondes en réserve' : 'répétitions en réserve'} />
        <View style={st.rpe}>
          {[6, 7, 8, 9, 10].map((r) => <View key={r} style={{ flex: 1, alignItems: 'center' }}><View style={{ alignSelf: 'stretch', height: 18 + (r - 6) * 13, borderRadius: 8, backgroundColor: r >= gd.rpe[0] && r <= gd.rpe[1] ? COL[1] : 'rgba(255,255,255,0.1)' }} /><Text style={st.small}>{r}</Text></View>)}
        </View>
        <Text style={st.small}>Effort ressenti (RPE) de {gd.rpe[0]} à {gd.rpe[1]} sur 10.</Text>
      </Panel>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
        {gd.goals.map((x, i) => (
          <View key={x.goal} style={[st.goal, i === 1 && { borderColor: COL[1], backgroundColor: tint(COL[1], 0.2) }]}>
            <Text style={st.goalN}>{i === 1 ? 'Muscle' : x.goal}</Text><Text style={st.stepT}>{x.reps.replace(' rép.', '')}</Text><Text style={st.goalN}>repos {x.rest}</Text>
          </View>))}
      </View>
      <Acc title="Où tu dois le sentir" sub={gd.feel} icon="target" col={COL[1]}><Line icon="check" col={LIGHT.mint} text={gd.feel} /><Line icon="info" col={LIGHT.coral} text={gd.wrongFeel} /></Acc>
      <Acc title="Quand augmenter" sub="Trop facile, trop dur, sans progrès" icon="up" col={LIGHT.mint}>{gd.progress.map((t, i) => <Line key={i} icon={i === 0 ? 'up' : i === 1 ? 'target' : 'down'} col={i === 0 ? LIGHT.mint : i === 1 ? LIGHT.blue : LIGHT.coral} text={t} />)}</Acc>
    </>,
    <>
      <Panel col={COL[2]} title="Muscles travaillés">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 10 }}>
          <BodyMap side={bodies.side} state={bodies.state} width={92} />
          <View style={{ flex: 1 }}>
            <Text style={st.small}>Principal</Text><Text style={[st.stepT, { color: COL[2], marginBottom: 9 }]}>{MUSCLE_LABEL[ms.primary]}</Text>
            {ms.secondary.length ? <><Text style={st.small}>Aussi sollicités</Text><Text style={[st.stepT, { marginBottom: 9 }]}>{ms.secondary.map((m) => MUSCLE_LABEL[m]).join(', ')}</Text></> : null}
            <Text style={st.small}>Aujourd’hui</Text><Text style={[st.stepT, { color: pctColor(mRec.pct) }]}>{mRec.hoursLeft ? etaText(mRec.hoursLeft) : 'Prêt à travailler'}</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" onPress={() => { hTap(); navigation.navigate('SportMuscle', { m: ms.primary }); }} style={st.link}><Text style={[st.stepT, { color: COL[2] }]}>Voir la récupération du muscle</Text><Icon name="chevron" size={16} color={COL[2]} /></Pressable>
      </Panel>
      <Panel col={COL[2]} title="Courbatures attendues">
        <Big v={DOMS[gd.doms.level]} l={`pic : ${gd.doms.peak}`} />
        <Curve pts={[0, 1.4, 3, 2.6, 1.6, 0.8, 0].map((v) => v * gd.doms.level).concat(0)} col={COL[2]} height={78} dots={false} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>{['Séance', 'J+1', 'J+2', 'J+3'].map((t) => <Text key={t} style={st.small}>{t}</Text>)}</View>
        <Text style={[st.body, { marginTop: 10 }]}>{gd.doms.note}</Text>
      </Panel>
      <Acc title="Quand le refaire" sub={`Récupération en ${gd.doms.back}`} icon="clock" col={LIGHT.blue}><Text style={st.body}>{mRec.hoursLeft ? 'Tu peux le faire aujourd’hui, mais charge un peu plus léger.' : 'Le muscle est prêt : bonne journée pour cet exercice.'}{inf.muscles ? ` Il fait surtout travailler : ${inf.muscles.toLowerCase()}.` : ''}</Text></Acc>
    </>,
    <>
      <Panel col={COL[3]} title="Ta progression">
        {hist.length ? (<>
          <Big v={gain ? `${gain > 0 ? '+' : ''}${fnum(gain)} ${unit}` : `${fnum(val(track[track.length - 1]))} ${unit}`} l={track.length > 1 ? `depuis le ${frDate(first.date)}` : `le ${frDate(first.date)}`} />
          {track.length > 1 ? <Curve pts={track.slice(-10).map(val)} col={COL[3]} /> : null}
          <Text style={[st.small, { marginTop: 8 }]}>{hold ? 'Suivi en secondes tenues' : byKg ? `Record estimé sur une répétition : ${fnum(record)} kg` : 'Suivi en répétitions, sans charge notée'}</Text>
        </>) : <Text style={[st.body, { marginTop: 8 }]}>Fais cet exercice une fois : ta courbe, ton record et ta prochaine cible apparaîtront ici.</Text>}
      </Panel>
      {target ? (
        <Panel col={COL[3]} title="Prochaine cible">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Big v={target.t} /><Pill text={target.d} color={LIGHT.mint} /></View>
          <Text style={st.small}>Dernière fois : {last.sets.map(doneText).join(', ')}</Text>
        </Panel>) : null}
      {hist.length ? (
        <Acc title="Historique" sub={`${hist.length} séance${hist.length > 1 ? 's' : ''}`} icon="list" col={COL[3]}>
          {hist.slice(-6).reverse().map((x, i) => (
            <View key={i} style={[st.row, i > 0 && st.sep]}><Text style={[st.stepT, { width: 74 }]}>{frDate(x.date)}</Text><Text style={[st.small, { flex: 1 }]}>{x.sets.map(doneText).join(', ')}</Text></View>))}
        </Acc>) : null}
      <Acc title="Alternatives" sub={`${gd.alternatives.length} exercices pour le même muscle`} icon="swap" col={LIGHT.violet}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {gd.alternatives.map((a) => (
            <Pressable key={a} onPress={() => { hTap(); navigation.push('SportExercice', { id: a }); }} style={st.alt}>
              <Thumb id={a} size={(W - 16) / 3 - 14} /><Text style={st.altT} numberOfLines={2}>{liftName(a)}</Text>
            </Pressable>))}
        </View>
      </Acc>
    </>,
  ];

  return (
    <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false}>
      <GestureDetector gesture={pan}>
        <View collapsable={false} style={{ marginHorizontal: -16, paddingHorizontal: 16 }}>
          <CapsuleStage colors={COL} p={p}>
            {(k, Y, SW) => (<>
              <View pointerEvents="none" style={{ position: 'absolute', left: (SW - 258 * k) / 2, top: Y(146) }}><Mannequin id={id} size={258 * k} animate paused={paused} speed={slow ? 0.5 : 1} clock={plume ? clock : undefined} /></View>
              <Fact v={gd.sets} l="séries" top={Y(128)} /><Fact v={gd.reps} l={hold ? (eachSide(id) ? 'par côté' : 'à tenir') : 'répétitions'} top={Y(186)} />
              <Fact v={fmt(inf.rest)} l="de repos" top={Y(128)} right /><Fact v={gd.level} flames={LEVEL_N[gd.level]} l={gd.compound ? 'polyarticulaire' : 'isolation'} top={Y(186)} right />
              <View style={{ position: 'absolute', left: 14, top: Y(388) }}><IconBtn name={paused ? 'play' : 'pause'} size={44} onPress={() => setPaused((v) => !v)} label={paused ? 'Relancer l’animation' : 'Mettre en pause'} /></View>
              <View style={{ position: 'absolute', right: 14, top: Y(388) }}><IconBtn name="speed" size={44} tint={slow ? c.accentSoft : undefined} onPress={() => setSlow((v) => !v)} label={slow ? 'Vitesse normale' : 'Ralentir'} /></View>
            </>)}
          </CapsuleStage>
          <View style={st.tabs}>
            {TABS.map((t, i) => (
              <Pressable key={t} onPress={() => { hTap(); go(i); }} style={st.tab} accessibilityRole="tab" accessibilityState={{ selected: tab === i }}>
                <Near p={p} i={i} style={[StyleSheet.absoluteFill, { borderRadius: 14, backgroundColor: COL[i] }]} />
                <Text style={[st.tabT, { color: tab === i ? c.ink : COL[i] }]} numberOfLines={1}>{t}</Text>
              </Pressable>))}
          </View>
          <SwipeStrip pages={pages} strip={strip} width={width} height={heights[tab]} onHeight={(i, h) => setHeights((o) => (o[i] === h ? o : o.map((v, j) => (j === i ? h : v))))} />
        </View>
      </GestureDetector>
    </ScrollView>);
}

const st = StyleSheet.create({
  factV: { color: c.text, fontFamily: font.numMedium, fontSize: 16.5, textShadowColor: '#000', textShadowRadius: 8 },
  factL: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 12.5, textShadowColor: '#000', textShadowRadius: 8 },
  tabs: { flexDirection: 'row', gap: 4, marginTop: 8, marginBottom: 12, padding: 4, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: '#0C0D11' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 44, borderRadius: 14, overflow: 'hidden' },
  tabT: { fontFamily: font.semi, fontSize: 13.5 },
  acc: { marginBottom: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', backgroundColor: '#0C0E0F' },
  accHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  accIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  accT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  accS: { color: '#A29DB3', fontFamily: font.regular, fontSize: 13, marginTop: 1 },
  accBody: { paddingHorizontal: 16, paddingBottom: 16 },
  big: { color: c.text, fontFamily: font.display, fontSize: 26, lineHeight: 34, marginTop: 2 },
  bigL: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 14 },
  tempoV: { color: c.text, fontFamily: font.numMedium, fontSize: 17, marginTop: 8 },
  step: { flexDirection: 'row', gap: 12, marginTop: 13, alignItems: 'flex-start' },
  stepN: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  stepNT: { color: c.ink, fontFamily: font.semi, fontSize: 13 },
  stepT: { color: c.text, fontFamily: font.semi, fontSize: 14.5 },
  body: { flexShrink: 1, color: '#D9D4E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  small: { color: '#A29DB3', fontFamily: font.regular, fontSize: 12.5 },
  line: { flexDirection: 'row', gap: 10, paddingVertical: 6, alignItems: 'flex-start' },
  rpe: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 10, marginBottom: 8 },
  goal: { flex: 1, padding: 10, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', backgroundColor: '#0C0E0F' },
  goalN: { color: '#B8B2CC', fontFamily: font.regular, fontSize: 12.5 },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.1)' },
  alt: { flex: 1, alignItems: 'center', padding: 6, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  altT: { color: c.text, fontFamily: font.medium, fontSize: 12, textAlign: 'center', marginTop: 4, minHeight: 30 },
});
