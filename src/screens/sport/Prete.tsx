import React, { useLayoutEffect, useState } from 'react';
import { aimText, isHold, swapReps } from '../../data/holds';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useIsFocused } from '@react-navigation/native';
import { KScroll as ScrollView } from '../../keyboard';
import { hSuccess, hTap } from '../../haptics';
import { Icon, IconName } from '../../icons';
import { uid, useStore } from '../../store';
import { useOrbActions } from '../../orb/OrbContext';
import { Card, c, font, s } from '../../ui';
import { info, liftName } from '../../data/liftInfo';
import { READY_GEAR, ReadySession, readyPlan, readySession } from '../../data/readySessions';
import { isCompound, otherGear } from '../../lib/sessionReview';
import { CapsuleStage, LIGHT, Near, StageTitle, SwipeStrip, tint, useSwipePages } from '../../sport/capsule';
import { BigBtn, Thumb } from '../../sport/kit';
import { estMinutes, fmt, useLive } from '../../sport/live';
import { Mannequin } from '../../sport/Mannequin';
import { MUSCLE_LABEL, liftMuscles } from '../../sport/muscles';
import { ZONE_LIGHT } from '../../sport/zones';
import { Footer, useFooterEnd } from '../../nav/footer';

const Stat = ({ v, l }: { v: string; l: string }) => <View style={{ flex: 1 }}><Text style={st.num}>{v}</Text><Text style={st.small}>{l}</Text></View>;

/** Conseils pour débuter, dépliables. */
function tipsOf(r: ReadySession): { icon: IconName; col: string; t: string; sub: string; d: string }[] {
  const big = r.ex.filter(([id]) => isCompound(id)).length;
  return [
    { icon: 'bulb', col: LIGHT.violet, t: 'Pourquoi cet ordre', sub: big && big < r.ex.length ? 'Les gros mouvements en premier' : 'Un muscle récupère pendant que l’autre travaille',
      d: 'Les mouvements qui utilisent plusieurs muscles passent en premier, quand tu es frais. Les exercices qui visent un seul muscle viennent ensuite, avec une charge plus légère.' },
    r.gear === 'corps'
      ? { icon: 'dumbbell', col: LIGHT.mint, t: 'Trop dur ou trop facile', sub: 'Adapte sans changer d’exercice', d: 'Trop dur : fais moins de répétitions, ou pose les genoux pour les pompes. Trop facile : descends en 3 secondes et marque une pause en bas.' }
      : { icon: 'dumbbell', col: LIGHT.mint, t: 'Quelle charge prendre', sub: 'Pour ta première fois', d: 'Commence léger. Si tu pouvais encore faire 5 répétitions à la fin d’une série, monte d’un cran à la suivante. Garde 2 à 3 répétitions en réserve.' },
    { icon: 'swap', col: LIGHT.blue, t: 'À quel rythme la refaire', sub: 'Chaque muscle deux fois par semaine', d: 'Laisse environ deux jours avant de retravailler les mêmes muscles. La page Récupération te dit quand ils sont prêts.' },
  ];
}

/** Une séance prête : chaque exercice en mouvement (on balaie), sa consigne, une solution de rechange, puis lancer ou garder la séance. */
export default function Prete({ route, navigation }: any) {
  const footerEnd = useFooterEnd();
  const r = readySession(route.params?.id) ?? readySession('salle-entier')!;
  const { programs, setPrograms } = useStore(), { say } = useOrbActions();
  const focused = useIsFocused(), l = useLive();
  const [plan, setPlan] = useState(() => readyPlan(r));
  const [tab, setTab] = useState(0), [open, setOpen] = useState<number | null>(null);
  const [heights, setHeights] = useState<number[]>(() => plan.map(() => 0));
  const col = ZONE_LIGHT[r.zone], { width, pan, p, strip, go } = useSwipePages(plan.length, tab, setTab);
  const gear = READY_GEAR.find((g) => g.id === r.gear)!.label;
  useLayoutEffect(() => { navigation.setOptions({ headerTitleAlign: 'left', headerTitle: () => <StageTitle title={r.name} sub={`${estMinutes(plan)} min, ${gear.toLowerCase()}`} /> }); }, [plan]);

  const key = JSON.stringify(plan.map((e) => e.exerciseId)), mine = programs.find((x) => x.name === r.name && JSON.stringify(x.exercises.map((e) => e.exerciseId)) === key);
  const keep = () => {
    if (mine) return mine.id;
    const id = uid(); setPrograms((x) => [...x, { id, name: r.name, exercises: plan, warmup: 'auto', finisher: null, cooldown: true }]);
    return id;
  };
  const launch = () => { if (l) { navigation.navigate('SportLive'); return; } navigation.navigate('SportAvant', { id: keep() }); };
  const add = () => { if (mine) { navigation.navigate('SportEditeur', { id: mine.id }); return; } keep(); hSuccess(); say(`« ${r.name} » est dans tes séances.`, 'ok'); };
  const swap = (i: number, to: string) => { hTap(); setPlan((x) => x.map((e, j) => (j === i ? { ...e, exerciseId: to, name: liftName(to), restSec: info(to).rest, reps: to === r.ex[i][0] ? r.ex[i][2] : swapReps(e.exerciseId, to, e.reps) } : e))); };

  const pages = plan.map((e, i) => {
    const first = r.ex[i][0], alt = r.gear === 'corps' ? null : e.exerciseId !== first ? first : otherGear(first, plan.map((x) => x.exerciseId));
    return (
      <Card key={i} pad={16} accent={col} style={{ marginBottom: 10, borderWidth: 1, borderColor: `${col}57`, backgroundColor: tint(col, 0.09) }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: col, fontFamily: font.semi, fontSize: 13 }}>Exercice {i + 1} sur {plan.length}</Text><Text style={st.small}>{MUSCLE_LABEL[liftMuscles(e.exerciseId).primary]}</Text></View>
        <Pressable accessibilityRole="button" accessibilityHint="Ouvre la fiche complète" onPress={() => { hTap(); navigation.navigate('SportExercice', { id: e.exerciseId }); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
          <Text accessibilityRole="header" style={[st.title, { flex: 1 }]}>{e.name}</Text><Icon name="chevron" size={18} color="#A29DB3" />
        </Pressable>
        <Text style={[st.body, { marginTop: 4 }]}>{info(e.exerciseId).tips[0]}</Text>
        <View style={st.stats}><Stat v={aimText(e.exerciseId, e.sets, e.reps)} l={isHold(e.exerciseId) ? "séries × durée" : "séries × reps"} /><Stat v={fmt(e.restSec ?? 90)} l="de repos" />{isHold(e.exerciseId) ? <Stat v="Souffle" l="sans bloquer" /> : <Stat v="2 à 3" l="reps en réserve" />}</View>
        {alt ? (
          <Pressable accessibilityRole="button" onPress={() => swap(i, alt)} style={st.alt}>
            <Thumb id={alt} size={44} /><View style={{ flex: 1 }}><Text style={st.small}>{alt === first ? 'Revenir à l’exercice prévu' : 'Matériel déjà pris ?'}</Text><Text style={st.head}>{liftName(alt)}</Text></View><Icon name="swap" size={20} color="#C6C1D3" />
          </Pressable>) : null}
      </Card>);
  });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: footerEnd }} showsVerticalScrollIndicator={false}>
        <GestureDetector gesture={pan}>
          <View collapsable={false} style={{ marginHorizontal: -16, paddingHorizontal: 16 }}>
            <CapsuleStage colors={plan.map(() => col)} p={p}>
              {(k, Y, SW) => plan.map((e, i) => (Math.abs(i - tab) > 1 ? null : (
                <Near key={i} p={p} i={i} style={{ position: 'absolute', left: (SW - 258 * k) / 2, top: Y(146) }}><Mannequin key={e.exerciseId} id={e.exerciseId} size={258 * k} animate={i === tab} paused={!focused || i !== tab} /></Near>)))}
            </CapsuleStage>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              {plan.map((e, i) => (
                <Pressable key={i} accessibilityRole="tab" accessibilityLabel={e.name} accessibilityState={{ selected: i === tab }} onPress={() => { hTap(); go(i); }} style={[st.pick, i === tab && { borderColor: col, backgroundColor: `${col}33` }]}><Mannequin id={e.exerciseId} size={46} /></Pressable>))}
            </View>
            <SwipeStrip pages={pages} strip={strip} width={width} height={heights[tab]} onHeight={(i, h) => setHeights((o) => (o[i] === h ? o : o.map((v, j) => (j === i ? h : v))))} />
          </View>
        </GestureDetector>
        {tipsOf(r).map((t, i) => (
          <Pressable key={t.t} accessibilityRole="button" accessibilityState={{ expanded: open === i }} onPress={() => { hTap(); setOpen(open === i ? null : i); }}>
            <Card pad={14} accent={t.col} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
                <View style={[st.badge, { backgroundColor: `${t.col}26` }]}><Icon name={t.icon} size={19} color={t.col} /></View>
                <View style={{ flex: 1 }}><Text style={st.head}>{t.t}</Text><Text style={st.small}>{t.sub}</Text></View><Icon name={open === i ? 'up' : 'down'} size={18} color="#948FA6" />
              </View>
              {open === i ? <Text style={[st.body, { marginTop: 10, marginLeft: 53 }]}>{t.d}</Text> : null}
            </Card>
          </Pressable>))}
        <Pressable accessibilityRole="button" onPress={() => { hTap(); add(); }} style={{ height: 52, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#D9D4E6', fontFamily: font.semi, fontSize: 15 }}>{mine ? 'Dans tes séances, la modifier' : 'Ajouter à mes séances'}</Text></Pressable>
      </ScrollView>
      <Footer><BigBtn icon="play" title={l ? 'Séance en cours' : 'Lancer la séance'} onPress={launch} /></Footer>
    </View>);
}

const st = StyleSheet.create({
  title: { color: c.text, fontFamily: font.display, fontSize: 24, lineHeight: 31 },
  num: { color: c.text, fontFamily: font.numMedium, fontSize: 21 },
  head: { color: c.text, fontFamily: font.semi, fontSize: 15, lineHeight: 20 },
  body: { color: '#D9D4E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  small: { color: '#A29DB3', fontFamily: font.regular, fontSize: 12.5, lineHeight: 17 },
  stats: { flexDirection: 'row', marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.12)' },
  alt: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.12)' },
  pick: { flex: 1, height: 60, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: '#0C0D11', alignItems: 'center', justifyContent: 'center' },
  badge: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
