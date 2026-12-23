import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { KScroll as ScrollView } from '../../keyboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../../store';
import { c, font, s } from '../../ui';
import { Icon, IconName } from '../../icons';
import { hTap, hTick } from '../../haptics';
import { GROUP_LOOK, info, liftGroup, liftName } from '../../data/liftInfo';
import { guide } from '../../data/liftGuide';
import { e1rm } from '../../lib/nutrition';
import { etaText, pctColor, pctText } from '../../lib/recovery';
import { fnum, frDate } from '../../lib/suivi';
import { Mannequin } from '../../sport/Mannequin';
import { MUSCLE_LABEL, liftMuscles } from '../../sport/muscles';
import { BodyPair, useRecovery } from '../../sport/recoveryKit';
import { Thumb } from '../../sport/kit';
import { fmt } from '../../sport/live';
import { BarChart } from '../../charts';

const TABS = ['Exécution', 'Effort', 'Récupération', 'Mes chiffres'];
const DOMS = ['', 'Légères', 'Moyennes', 'Marquées'];

/** Section dépliable d'un onglet de la fiche. */
function Acc({ title, sub, icon, col, open, onToggle, children }: { title: string; sub: string; icon: IconName; col: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <View style={st.acc}>
      <Pressable onPress={() => { hTick(); onToggle(); }} style={st.accHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={[st.accIcon, { backgroundColor: `${col}1A`, borderColor: `${col}33` }]}><Icon name={icon} size={18} color={col} /></View>
        <View style={{ flex: 1 }}><Text style={st.accT}>{title}</Text><Text style={st.accS} numberOfLines={1}>{sub}</Text></View>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}><Icon name="chevron" size={18} color={c.mute} /></View>
      </Pressable>
      {open ? <View style={st.accBody}>{children}</View> : null}
    </View>);
}

/**
 * Fiche d'exercice : mannequin animé (pause, ralenti), repères rapides, puis quatre onglets qu'on fait glisser
 * (Exécution, Effort, Récupération, Mes chiffres), chacun en sections dépliables.
 */
export default function Exercice({ route, navigation }: any) {
  const id: string = route.params?.id;
  const { sessions } = useStore();
  const { width } = useWindowDimensions();
  const rec = useRecovery();
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const [tab, setTab] = useState(0);
  const [heights, setHeights] = useState<number[]>([0, 0, 0, 0]);
  const [open, setOpen] = useState<Record<string, boolean>>({ steps: true, effort: true, feel: true, muscles: true, doms: true, prog: true });
  const inf = info(id), gd = useMemo(() => guide(id), [id]), g = liftGroup(id), col = g ? GROUP_LOOK[g].color : c.accentSoft;
  const ms = useMemo(() => liftMuscles(id), [id]);
  useLayoutEffect(() => { navigation.setOptions({ title: '' }); }, [id]);

  const hist = useMemo(() => sessions.flatMap((x) => x.exercises.filter((e) => e.exerciseId === id && e.sets.length).map((e) => ({ date: x.date, sets: e.sets, best: Math.max(...e.sets.map((t) => e1rm(t.weightKg, t.reps))) }))).sort((a, b) => a.date.localeCompare(b.date)), [sessions, id]);
  const record = hist.length ? Math.max(...hist.map((h) => h.best)) : 0;
  const heaviest = Math.max(0, ...hist.flatMap((h) => h.sets.map((t) => t.weightKg)));
  const last = hist[hist.length - 1];
  const top = last ? last.sets.reduce((b, x) => (x.weightKg > b.weightKg || (x.weightKg === b.weightKg && x.reps > b.reps) ? x : b), last.sets[0]) : null;
  const hiReps = Number(gd.reps.split(' à ')[1]);
  const target = top ? (top.weightKg > 0 && top.reps >= hiReps ? { t: `${fnum(top.weightKg + 2.5)} kg × ${gd.reps.split(' à ')[0]}`, d: '+2,5 kg' } : top.weightKg > 0 ? { t: `${fnum(top.weightKg)} kg × ${top.reps + 1}`, d: '+1 rép.' } : { t: `${top.reps + 1} rép.`, d: '+1 rép.' }) : null;
  const mRec = rec.muscles.find((x) => x.m === ms.primary)!;

  const toggle = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }));
const show = (i: number) => { hTick(); setTab(i); };
  // Le balayage marche de partout sur la fiche (mannequin compris) et suit le doigt sur le fil d'interface.
  const x = useSharedValue(0), start = useSharedValue(0);
  useEffect(() => { x.value = -tab * width; }, [width]);
  const goTab = (i: number) => { hTap(); setTab(i); x.value = withTiming(-i * width, { duration: 280, easing: Easing.bezier(0.22, 1, 0.36, 1) }); };
  const pan = useMemo(() => Gesture.Pan().activeOffsetX([-14, 14]).failOffsetY([-12, 12])
    .onBegin(() => { start.value = x.value; })
    .onUpdate((e) => {
      const v = start.value + e.translationX, min = -(TABS.length - 1) * width;
      x.value = v > 0 ? v * 0.28 : v < min ? min + (v - min) * 0.28 : v;
    })
    .onEnd((e) => {
      const from = Math.round(-start.value / width), moved = start.value - x.value;
      const step = moved > width * 0.2 || e.velocityX < -520 ? 1 : moved < -width * 0.2 || e.velocityX > 520 ? -1 : 0;
      const to = Math.max(0, Math.min(TABS.length - 1, from + step));
      x.value = withSpring(-to * width, { damping: 26, stiffness: 260, mass: 0.9, overshootClamping: true, velocity: e.velocityX });
      if (to !== from) runOnJS(show)(to);
    }), [width]);
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const onPage = (i: number) => (e: any) => { const hh = Math.ceil(e.nativeEvent.layout.height); setHeights((p) => (p[i] === hh ? p : p.map((v, j) => (j === i ? hh : v)))); };
  const tempo = gd.tempo.split('-');
  const heroW = Math.min(280, width - 80);
  const W = width - 64;
  const page = (i: number, body: React.ReactNode) => <View key={i} style={{ width, paddingHorizontal: 16 }}><View onLayout={onPage(i)}>{body}</View></View>;

  const muscleState = useMemo(() => ({ [ms.primary]: col, ...Object.fromEntries(ms.secondary.map((m) => [m, 'rgba(233,184,114,0.8)'])) }), [ms, col]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
      <GestureDetector gesture={pan}><View collapsable={false}>
      <View style={[st.hero, { borderColor: `${col}40` }]}>
        <LinearGradient colors={[`${col}30`, 'rgba(255,255,255,0.01)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
        <Mannequin id={id} size={heroW} animate paused={paused} speed={slow ? 0.5 : 1} />
        <View style={st.ctrlRow}>
          <Pressable onPress={() => { hTap(); setPaused((v) => !v); }} hitSlop={8} style={st.ctrl}><Icon name={paused ? 'play' : 'pause'} size={14} color={c.text} /><Text style={st.ctrlT}>{paused ? 'Lecture' : 'Pause'}</Text></Pressable>
          <Pressable onPress={() => { hTap(); setSlow((v) => !v); }} hitSlop={8} style={[st.ctrl, slow && { borderColor: col }]}><Icon name="speed" size={14} color={slow ? col : c.text} /><Text style={[st.ctrlT, slow && { color: col }]}>{slow ? '0,5×' : '1×'}</Text></Pressable>
          <View style={{ flex: 1 }} />
          {tempo.length === 3 ? <Text style={[st.ctrlT, { color: col }]}>Descente {tempo[0]} s</Text> : null}
        </View>
      </View>

      <Text style={st.title}>{liftName(id)}</Text>
      <View style={st.chips}>
        {g ? <View style={[st.chip, { borderColor: `${col}66` }]}><Text style={[st.chipT, { color: col }]}>{g}</Text></View> : null}
        {[inf.gear, gd.compound ? 'Poly-articulaire' : 'Isolation', gd.level].filter(Boolean).map((t) => <View key={t} style={st.chip}><Text style={st.chipT}>{t}</Text></View>)}
      </View>
      <View style={st.quick}>
        {[['Séries', gd.sets], ['Répétitions', gd.reps], ['Repos', fmt(inf.rest)], ['Tempo', gd.tempo]].map(([l, v]) => (
          <View key={l} style={st.q}><Text style={st.qV}>{v}</Text><Text style={st.qL}>{l}</Text></View>))}
      </View>

      <View style={st.tabs}>
        {TABS.map((t, i) => (
          <Pressable key={t} onPress={() => goTab(i)} style={[st.tab, tab === i && st.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === i }}>
            <Text style={[st.tabT, tab === i && st.tabTOn]} numberOfLines={1}>{t}</Text>
          </Pressable>))}
      </View>
      <View style={st.hint}><Icon name="swap" size={13} color={c.mute} /><Text style={st.hintT}>Glisse pour passer d'un onglet à l'autre</Text></View>

      <View style={{ marginHorizontal: -16, height: heights[tab] || undefined, overflow: 'hidden' }}>
        <Animated.View style={[{ flexDirection: 'row', alignItems: 'flex-start', width: width * TABS.length }, strip]}>
        {page(0, <>
          <Acc title="Pas à pas" sub={`${gd.steps.length} étapes`} icon="play" col={col} open={!!open.steps} onToggle={() => toggle('steps')}>
            {gd.steps.map((x, i) => (
              <View key={i} style={st.step}>
                <View style={[st.stepN, { borderColor: `${col}77` }]}><Text style={[st.stepNT, { color: col }]}>{i + 1}</Text></View>
                <View style={{ flex: 1 }}><Text style={st.stepT}>{x.t}</Text><Text style={st.body}>{x.d}</Text></View>
              </View>))}
          </Acc>
          <Acc title="Erreurs fréquentes" sub={`${gd.errors.length} points à surveiller`} icon="warn" col={c.coral} open={!!open.err} onToggle={() => toggle('err')}>
            {gd.errors.map((t, i) => <View key={i} style={st.line}><Icon name="warn" size={16} color={c.coral} /><Text style={st.body}>{t}</Text></View>)}
          </Acc>
          <Acc title="Respiration" sub={gd.breath} icon="wind" col={c.cyan} open={!!open.breath} onToggle={() => toggle('breath')}>
            <Text style={st.body}>{gd.breath}</Text>
          </Acc>
          <Acc title="Sécurité" sub="Charge, douleur, adaptations" icon="shield" col={c.amber} open={!!open.safe} onToggle={() => toggle('safe')}>
            <Text style={st.body}>{gd.safety}</Text>
          </Acc>
        </>)}
        {page(1, <>
          <Acc title="Effort et répétitions" sub={`RPE ${gd.rpe[0]} à ${gd.rpe[1]} · ${gd.reps} rép.`} icon="bolt" col={col} open={!!open.effort} onToggle={() => toggle('effort')}>
            <Text style={st.body}>Finis chaque série avec {gd.rpe[1] >= 10 ? '0 à 1' : gd.rpe[0] <= 7 ? '2 à 3' : '1 à 2'} répétition{gd.rpe[1] >= 10 ? '' : 's'} en réserve (RPE {gd.rpe[0]} à {gd.rpe[1]} sur 10).</Text>
            <View style={st.rpe}>
              {[6, 7, 8, 9, 10].map((r) => {
                const on = r >= gd.rpe[0] && r <= gd.rpe[1];
                return <View key={r} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}><View style={{ alignSelf: 'stretch', height: 12 + (r - 6) * 8, borderRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: on ? col : 'rgba(255,255,255,0.1)' }} /><Text style={st.small}>RPE {r}</Text></View>;
              })}
            </View>
            {gd.goals.map((x, i) => (
              <View key={x.goal} style={[st.goal, i > 0 && st.sep]}>
                <Text style={[st.goalN, i === 1 && { color: col, fontFamily: font.semi }]}>{x.goal}</Text>
                <Text style={st.goalR}>{x.reps}</Text><Text style={st.small}>{x.rest}</Text>
              </View>))}
            <Text style={[st.small, { marginTop: 6 }]}>Prise de masse : la ligne en couleur est la tienne.</Text>
          </Acc>
          <Acc title="Ressenti de l'effort" sub="Où tu dois le sentir" icon="target" col={c.mint} open={!!open.feel} onToggle={() => toggle('feel')}>
            <View style={st.line}><Icon name="check" size={16} color={c.mint} stroke={2} /><Text style={st.body}>{gd.feel}</Text></View>
            <View style={st.line}><Icon name="info" size={16} color={c.amber} /><Text style={st.body}>{gd.wrongFeel}</Text></View>
          </Acc>
          <Acc title="Progresser" sub="Quand ajouter du poids" icon="up" col={c.amber} open={!!open.prog} onToggle={() => toggle('prog')}>
            {gd.progress.map((t, i) => <View key={i} style={st.line}><Icon name={i === 0 ? 'up' : i === 1 ? 'target' : 'down'} size={16} color={i === 0 ? c.mint : c.amber} /><Text style={st.body}>{t}</Text></View>)}
          </Acc>
        </>)}
        {page(2, <>
          <Acc title="Muscles travaillés" sub={inf.muscles || MUSCLE_LABEL[ms.primary]} icon="target" col={col} open={!!open.muscles} onToggle={() => toggle('muscles')}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <BodyPair state={muscleState} width={64} gap={4} />
              <View style={{ flex: 1 }}>
                <Text style={st.small}>Principal</Text><Text style={[st.stepT, { color: col }]}>{MUSCLE_LABEL[ms.primary]}</Text>
                {ms.secondary.length ? <><Text style={[st.small, { marginTop: 8 }]}>Secondaires</Text><Text style={[st.body, { color: c.amber }]}>{ms.secondary.map((m) => MUSCLE_LABEL[m]).join(', ')}</Text></> : null}
                {inf.muscles ? <><Text style={[st.small, { marginTop: 8 }]}>En détail</Text><Text style={st.body}>{inf.muscles}</Text></> : null}
              </View>
            </View>
          </Acc>
          <Acc title="Courbatures" sub={`${DOMS[gd.doms.level]} · récupération ${gd.doms.back}`} icon="moon" col={c.amber} open={!!open.doms} onToggle={() => toggle('doms')}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[['Intensité', DOMS[gd.doms.level], c.amber], ['Pic', gd.doms.peak, c.accentSoft], ['Récupération', gd.doms.back, c.mint]].map(([l, v, k]) => (
                <View key={l} style={st.tile}><Text style={st.small}>{l}</Text><Text style={[st.stepT, { color: k, marginTop: 2 }]}>{v}</Text></View>))}
            </View>
            <Svg width={W} height={70} style={{ marginTop: 10 }}>
              <Path d={`M0 64 C${W * 0.13} 62 ${W * 0.2} ${64 - gd.doms.level * 17} ${W * 0.33} ${64 - gd.doms.level * 17} S${W * 0.57} 40 ${W * 0.73} 58 L${W} 64`} fill="rgba(233,184,114,0.12)" stroke={c.amber} strokeWidth={2} />
              <SvgText x={W * 0.33} y={Math.max(9, 58 - gd.doms.level * 17)} fill={c.mute} fontSize={9} textAnchor="middle">pic</SvgText>
            </Svg>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{['Séance', 'J+1', 'J+2', 'J+3'].map((t) => <Text key={t} style={st.small}>{t}</Text>)}</View>
            <Text style={[st.body, { marginTop: 10 }]}>{gd.doms.note}</Text>
          </Acc>
          <Acc title={`${MUSCLE_LABEL[ms.primary]} aujourd'hui`} sub={mRec.last ? `Récupéré à ${pctText(mRec.pct)}` : 'Reposé'} icon="clock" col={pctColor(mRec.pct)} open={!!open.today} onToggle={() => toggle('today')}>
            <Text style={st.body}>{mRec.hoursLeft ? `${etaText(mRec.hoursLeft)}. Tu peux le faire, mais charge un peu plus légère.` : 'Prêt : bonne journée pour cet exercice.'}</Text>
            <Pressable onPress={() => { hTap(); navigation.navigate('SportMuscle', { m: ms.primary }); }} style={{ marginTop: 8 }}><Text style={[st.stepT, { color: c.accentSoft }]}>Voir la récupération du muscle</Text></Pressable>
          </Acc>
        </>)}
        {page(3, <>
          <Acc title="Progression" sub={hist.length ? `1RM estimé ${record} kg` : 'Pas encore fait'} icon="chart" col={col} open={!!open.prog2 || open.prog2 === undefined} onToggle={() => setOpen((o) => ({ ...o, prog2: !(o.prog2 ?? true) }))}>
            {hist.length ? (<>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {[[`${record} kg`, '1RM estimé'], [`${heaviest} kg`, 'plus lourd'], [String(hist.length), 'séances']].map(([v, l]) => (
                  <View key={l} style={[st.tile, { alignItems: 'center' }]}><Text style={st.qV}>{v}</Text><Text style={st.small}>{l}</Text></View>))}
              </View>
              {hist.length > 1 ? <View style={{ marginTop: 12 }}><BarChart values={hist.slice(-8).map((h) => h.best)} labels={hist.slice(-8).map((h) => h.date.slice(8, 10) + '/' + h.date.slice(5, 7))} width={W} height={130} color={col} /></View> : null}
              {target ? <Text style={[st.body, { marginTop: 10 }]}>Prochaine cible : <Text style={{ fontFamily: font.semi }}>{target.t}</Text> <Text style={{ color: c.mint }}>{target.d}</Text></Text> : null}
              {last ? <Text style={st.small}>Dernière fois : {last.sets.map((t) => `${fnum(t.weightKg)} × ${t.reps}`).join(' · ')}</Text> : null}
            </>) : <Text style={st.body}>Fais cet exercice une fois : ton record, ta courbe et ta prochaine cible apparaîtront ici.</Text>}
          </Acc>
          {hist.length ? (
            <Acc title="Historique" sub={`${hist.length} séance${hist.length > 1 ? 's' : ''}`} icon="list" col={c.cyan} open={!!open.hist} onToggle={() => toggle('hist')}>
              {hist.slice(-6).reverse().map((x, i) => (
                <View key={i} style={[st.goal, i > 0 && st.sep]}>
                  <Text style={[st.goalN, { width: 70 }]}>{frDate(x.date)}</Text>
                  <Text style={[st.small, { flex: 1 }]} numberOfLines={1}>{x.sets.map((t) => `${fnum(t.weightKg)}×${t.reps}`).join('  ')}</Text>
                </View>))}
            </Acc>) : null}
          <Acc title="Alternatives" sub={`${gd.alternatives.length} exercices pour le même muscle`} icon="swap" col={c.accentSoft} open={!!open.alt} onToggle={() => toggle('alt')}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {gd.alternatives.map((a) => (
                <Pressable key={a} onPress={() => { hTap(); navigation.push('SportExercice', { id: a }); }} style={st.alt}>
                  <Thumb id={a} size={(W - 16) / 3 - 14} /><Text style={st.altT} numberOfLines={2}>{liftName(a)}</Text>
                </Pressable>))}
            </View>
          </Acc>
        </>)}
        </Animated.View>
      </View>
      </View></GestureDetector>
    </ScrollView>);
}

const st = StyleSheet.create({
  hero: { alignItems: 'center', borderRadius: 26, borderWidth: 1, overflow: 'hidden', paddingTop: 6, backgroundColor: 'rgba(12,14,14,0.88)' },
  ctrlRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'stretch', paddingHorizontal: 12, paddingBottom: 12 },
  ctrl: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(9,8,12,0.6)' },
  ctrlT: { color: c.text, fontFamily: font.medium, fontSize: 12 },
  title: { color: c.text, fontFamily: font.display, fontSize: 30, lineHeight: 34, marginTop: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.035)' },
  chipT: { color: '#D9D4E6', fontFamily: font.medium, fontSize: 12 },
  quick: { flexDirection: 'row', gap: 6, marginTop: 14 },
  q: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  qV: { color: c.text, fontFamily: font.numMedium, fontSize: 15 },
  qL: { color: c.mute, fontFamily: font.regular, fontSize: 11, marginTop: 2 },
  tabs: { flexDirection: 'row', gap: 4, marginTop: 16, padding: 4, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 12 },
  tabOn: { backgroundColor: c.light },
  tabT: { color: '#A29DB3', fontFamily: font.semi, fontSize: 12 },
  tabTOn: { color: c.ink },
  hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 8, marginBottom: 2 },
  hintT: { color: c.mute, fontFamily: font.regular, fontSize: 11.5 },
  acc: { marginTop: 10, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  accHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  accIcon: { width: 34, height: 34, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  accT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  accS: { color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 1 },
  accBody: { paddingHorizontal: 16, paddingBottom: 16 },
  step: { flexDirection: 'row', gap: 12, paddingVertical: 7, alignItems: 'flex-start' },
  stepN: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepNT: { fontFamily: font.numMedium, fontSize: 12 },
  stepT: { color: c.text, fontFamily: font.semi, fontSize: 14 },
  body: { flex: 1, color: '#D9D4E6', fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 },
  small: { color: c.mute, fontFamily: font.regular, fontSize: 11.5 },
  line: { flexDirection: 'row', gap: 10, paddingVertical: 6, alignItems: 'flex-start' },
  rpe: { flexDirection: 'row', gap: 4, height: 64, marginTop: 12, marginBottom: 10 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.08)' },
  goalN: { width: 124, color: c.text, fontFamily: font.regular, fontSize: 13 },
  goalR: { flex: 1, color: c.text, fontFamily: font.regular, fontSize: 13 },
  tile: { flex: 1, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', backgroundColor: 'rgba(255,255,255,0.03)' },
  alt: { flex: 1, alignItems: 'center', padding: 6, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  altT: { color: c.text, fontFamily: font.medium, fontSize: 11.5, textAlign: 'center', marginTop: 4, minHeight: 28 },
});
