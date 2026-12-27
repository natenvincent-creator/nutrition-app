import { PAGE_END } from '../../lib/pageEnd';
import React, { useLayoutEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { KScroll as ScrollView } from '../../keyboard';
import { hTick } from '../../haptics';
import { useStore } from '../../store';
import { Card, PressScale, c, font, s } from '../../ui';
import { READY, READY_GEAR, ReadyGear, ReadySession, ReadyZone, readyPlan } from '../../data/readySessions';
import { BodyMap } from '../../sport/BodyMap';
import { StageTitle } from '../../sport/capsule';
import { BigBtn, Thumb } from '../../sport/kit';
import { bestSide, litMuscles } from '../../sport/lit';
import { estMinutes } from '../../sport/live';
import { Mannequin } from '../../sport/Mannequin';
import { ShelfScene } from '../../sport/decors';
import { ZONE_LIGHT } from '../../sport/zones';

/** Séance mise en avant : une séance complète, la plus simple pour commencer avec ce matériel. */
const FIRST: Record<ReadyGear, string> = { salle: 'salle-entier', halteres: 'halt-haut', corps: 'corps-entier' };
export const readyMeta = (r: ReadySession) => `${estMinutes(readyPlan(r))} min, ${r.ex.length} exercices`;

const Tile = React.memo(function Tile({ r, width, gear, onPress }: { r: ReadySession; width: number; gear?: boolean; onPress: () => void }) {
  const col = ZONE_LIGHT[r.zone], plan = useMemo(() => readyPlan(r), [r]);
  return (
    <PressScale morph={col} scale={0.96} onPress={onPress} outer={{ width }}>
      <Card pad={14} accent={col} style={{ minHeight: 232 }}>
        <View style={{ alignItems: 'center', marginBottom: 10 }}><BodyMap side={bestSide(plan)} state={litMuscles(plan, col)} width={58} /></View>
        <Text style={st.name}>{r.name}</Text><Text style={st.small}>{readyMeta(r)}</Text>{gear ? <Text style={st.small}>{READY_GEAR.find((g) => g.id === r.gear)!.label}</Text> : null}
      </Card>
    </PressScale>);
});

/** Séances prêtes : on choisit son matériel, une séance conseillée en grand, puis une tuile par zone du corps. */
export default function Pretes({ route, navigation }: any) {
  const { width: W } = useWindowDimensions(), focused = useIsFocused();
  const { programs } = useStore();
  const [gear, setGear] = useState<ReadyGear>('salle');
  const [dur, setDur] = useState<number | null>(null);
  const mins = useMemo(() => new Map(READY.map((r) => [r.id, estMinutes(readyPlan(r))])), []);
  const all = READY.filter((r) => r.gear === gear);
  const list = dur ? all.filter((r) => (dur >= 60 ? mins.get(r.id)! >= 50 : Math.abs(mins.get(r.id)! - dur) <= 10)).sort((a, b) => Math.abs(mins.get(a.id)! - dur) - Math.abs(mins.get(b.id)! - dur)) : all;
  const hero = (dur ? list[0] : list.find((r) => r.id === FIRST[gear])) ?? list[0], col = ZONE_LIGHT[(hero ?? all[0]).zone];
  useLayoutEffect(() => { navigation.setOptions({ headerTitleAlign: 'left', headerTitle: () => <StageTitle title="Séances prêtes" sub={`${READY.length} séances pour débuter`} /> }); }, []);
  const open = (r: ReadySession) => navigation.navigate('SportPrete', { id: r.id });
  const zone: ReadyZone | undefined = route.params?.zone, wanted = zone ? READY.filter((r) => r.zone === zone) : [];
  const tw = (W - 32 - 10) / 2, own = programs.length;
  return (
    <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false}>
      {wanted.length ? (<>
        <Text accessibilityRole="header" style={st.sec}>{zone}, avec ou sans matériel</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 22 }}>{wanted.map((r) => <Tile key={r.id} r={r} gear width={tw} onPress={() => open(r)} />)}</View>
        <Text accessibilityRole="header" style={st.sec}>Toutes les séances prêtes</Text>
      </>) : null}
      <ShelfScene total={list.length} cards={list.slice(0, 5).map((r) => ({ id: r.id, zone: r.zone, sub: `${r.ex.length} exos` }))} onOpen={(id) => navigation.navigate('SportPrete', { id })} />
      <View style={st.seg}>
        {READY_GEAR.map((g) => <Pressable key={g.id} accessibilityRole="tab" accessibilityState={{ selected: gear === g.id }} onPress={() => { hTick(); setGear(g.id); }} style={[st.segB, gear === g.id && { backgroundColor: c.light }]}><Text style={[st.segT, gear === g.id && { color: c.ink }]}>{g.label}</Text></Pressable>)}
      </View>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 14 }}>
        {([[null, 'Toutes'], [30, 'Environ 30 min'], [45, '45 min'], [60, '1 h']] as [number | null, string][]).map(([d, l]) => <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: dur === d }} onPress={() => { hTick(); setDur(d); }} style={[st.dur, dur === d && { backgroundColor: c.light, borderColor: c.light }]}><Text style={[st.durT, dur === d && { color: c.ink }]}>{l}</Text></Pressable>)}
      </View>
      {!hero ? <Text style={[st.small, { textAlign: 'center', marginVertical: 24 }]}>Aucune séance de cette durée avec ce matériel. Essaie une autre durée.</Text> : <Animated.View key={gear + dur} entering={FadeIn.duration(240)}>
        <Card pad={0} accent={col} style={{ marginBottom: 18, overflow: 'hidden' }}>
          <View style={{ alignItems: 'center', paddingTop: 10 }}><Mannequin id={hero.ex[0][0]} size={208} animate paused={!focused} /></View>
          <View style={{ padding: 16, paddingTop: 4 }}>
            <Text style={{ color: col, fontFamily: font.semi, fontSize: 13 }}>{own ? 'Séance conseillée' : 'Pour commencer'}</Text>
            <Text accessibilityRole="header" style={st.title}>{hero.name}</Text>
            <Text style={st.small}>{readyMeta(hero)}, niveau débutant</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>{hero.ex.map(([id]) => <Thumb key={id} id={id} size={46} />)}</View>
            <BigBtn title="Voir la séance" onPress={() => open(hero)} style={{ marginTop: 14 }} />
          </View>
        </Card>
        <Text accessibilityRole="header" style={st.sec}>Par zone du corps</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{list.filter((r) => r !== hero).map((r) => <Tile key={r.id} r={r} width={tw} onPress={() => open(r)} />)}</View>
      </Animated.View>}
    </ScrollView>);
}

const st = StyleSheet.create({
  seg: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 19, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: '#0C0D11', marginTop: 4, marginBottom: 12 },
  segB: { flexGrow: 1, height: 46, paddingHorizontal: 12, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  dur: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' }, durT: { color: '#D9D4E6', fontFamily: font.regular, fontSize: 13 },
  segT: { color: '#B8B2CC', fontFamily: font.semi, fontSize: 14 },
  title: { color: c.text, fontFamily: font.display, fontSize: 26, lineHeight: 33 },
  sec: { color: c.text, fontFamily: font.semi, fontSize: 17, marginBottom: 10 },
  name: { color: c.text, fontFamily: font.semi, fontSize: 15, lineHeight: 20 },
  small: { color: '#B8B2CC', fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
});
