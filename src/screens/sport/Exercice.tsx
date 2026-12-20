import React, { useLayoutEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../../store';
import { c, font, s } from '../../ui';
import { Icon } from '../../icons';
import { GROUP_LOOK, info, liftGroup, liftName } from '../../data/liftInfo';
import { e1rm } from '../../lib/nutrition';
import { Figure } from '../../sport/Figure';
import { Pill } from '../../sport/kit';
import { fmt } from '../../sport/live';
import { BarChart } from '../../charts';

/** Fiche d'exercice : grande illustration, muscles, astuces d'exécution et tes chiffres sur ce mouvement. */
export default function Exercice({ route, navigation }: any) {
  const id: string = route.params?.id;
  const { sessions } = useStore();
  const { width } = useWindowDimensions();
  const [anim, setAnim] = useState(true);
  const inf = info(id), g = liftGroup(id), col = g ? GROUP_LOOK[g].color : c.accentSoft;
  useLayoutEffect(() => { navigation.setOptions({ title: liftName(id) }); }, [id]);
  const hist = useMemo(() => sessions.flatMap((x) => x.exercises.filter((e) => e.exerciseId === id).map((e) => ({ date: x.date, sets: e.sets, best: Math.max(...e.sets.map((t) => e1rm(t.weightKg, t.reps))) }))), [sessions, id]);
  const record = hist.length ? Math.max(...hist.map((h) => h.best)) : 0;
  const heaviest = Math.max(0, ...hist.flatMap((h) => h.sets.map((t) => t.weightKg)));
  const last = hist[hist.length - 1];
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
      <View style={[st.hero, { borderColor: `${col}40` }]}>
        <LinearGradient colors={[`${col}30`, 'rgba(255,255,255,0.01)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
        <Figure pose={inf.pose} size={Math.min(260, width - 80)} accent={col} animate={anim} />
        <Pressable onPress={() => setAnim((v) => !v)} hitSlop={10} style={st.animBtn}><Icon name={anim ? 'pause' : 'play'} size={15} color={col} /><Text style={[st.animT, { color: col }]}>{anim ? 'Pause' : 'Animation'}</Text></Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
        {g && <Pill text={g} color={col} />}
        <Pill text={inf.gear} color={c.mute} />
        <Pill text={`Repos conseillé ${fmt(inf.rest)}`} color={c.cyan} />
      </View>
      <Text style={st.muscles}>{inf.muscles}</Text>

      <View style={st.tipsBox}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}><Icon name="bulb" size={18} color={c.amber} /><Text style={st.h}>Astuces</Text></View>
        {inf.tips.map((t, i) => (
          <View key={i} style={st.tip}>
            <View style={[st.tipNum, { borderColor: `${c.amber}66` }]}><Text style={st.tipNumT}>{i + 1}</Text></View>
            <Text style={st.tipT}>{t}</Text>
          </View>))}
      </View>

      <Text style={[st.h, { marginTop: 18, marginBottom: 10 }]}>Tes chiffres</Text>
      {hist.length ? (<>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[{ v: `${record} kg`, l: 'record 1RM estimé' }, { v: `${heaviest} kg`, l: 'plus lourd' }, { v: String(hist.length), l: 'séances' }].map((x) => (
            <View key={x.l} style={st.stat}><Text style={st.statV}>{x.v}</Text><Text style={st.statL}>{x.l}</Text></View>))}
        </View>
        {hist.length > 1 && <View style={st.chart}><BarChart values={hist.slice(-8).map((h) => h.best)} labels={hist.slice(-8).map((h) => h.date.slice(8, 10) + '/' + h.date.slice(5, 7))} width={width - 64} height={140} color={col} /></View>}
        {last && <Text style={st.last}>Dernière fois ({last.date.slice(8, 10)}/{last.date.slice(5, 7)}) : {last.sets.map((t) => `${t.weightKg} kg × ${t.reps}`).join(' · ')}</Text>}
      </>) : <Text style={st.last}>Pas encore fait. Tes records et ta progression s'afficheront ici.</Text>}
    </ScrollView>);
}

const st = StyleSheet.create({
  animBtn: { position: 'absolute', right: 12, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: 'rgba(0,0,0,0.3)' },
  animT: { fontFamily: font.semi, fontSize: 12.5 },
  hero: { alignItems: 'center', justifyContent: 'center', borderRadius: 26, borderWidth: 1, overflow: 'hidden', paddingVertical: 10, backgroundColor: 'rgba(12,14,14,0.88)' },
  muscles: { color: c.text, fontFamily: font.medium, fontSize: 15, marginTop: 4 },
  h: { color: c.text, fontFamily: font.bold, fontSize: 17 },
  tipsBox: { marginTop: 16, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(233,184,114,0.25)', backgroundColor: 'rgba(233,184,114,0.05)' },
  tip: { flexDirection: 'row', gap: 10, marginTop: 10, alignItems: 'flex-start' },
  tipNum: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  tipNumT: { color: c.amber, fontFamily: font.bold, fontSize: 11 },
  tipT: { flex: 1, color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)' },
  statV: { color: c.text, fontFamily: font.bold, fontSize: 17 },
  statL: { color: c.mute, fontFamily: font.regular, fontSize: 11, textAlign: 'center' },
  chart: { marginTop: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)' },
  last: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 12, lineHeight: 19 },
});
