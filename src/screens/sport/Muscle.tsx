import { zoneOfMuscle } from '../../data/readySessions';
import { ReadyLink } from '../../sport/ReadyLink';
import { PupitreScene } from '../../sport/decors';
import { PAGE_END } from '../../lib/pageEnd';
import React, { useLayoutEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { KScroll as ScrollView } from '../../keyboard';
import { Card, c, font, s } from '../../ui';
import { Icon } from '../../icons';
import { hTap } from '../../haptics';
import { Head, h } from '../../hubKit';
import { LIFTS } from '../../data/exercises';
import { ROUTINES, routineSecs } from '../../data/routines';
import { etaText, pctColor, pctText } from '../../lib/recovery';
import { MUSCLE_LABEL, MuscleKey, liftMuscles } from '../../sport/muscles';
import { BodyMap } from '../../sport/BodyMap';
import { ScoreRing, useRecovery } from '../../sport/recoveryKit';
import { Thumb } from '../../sport/kit';
import { frDate } from '../../lib/suivi';

const SORE = ['Aucune', 'Légères', 'Moyennes', 'Fortes'];

/** Un muscle : récupération, courbe depuis la dernière séance, quoi faire aujourd'hui sans le gêner. */
export default function Muscle({ route, navigation }: any) {
  const m: MuscleKey = route.params?.m ?? 'pecs';
  const r = useRecovery();
  const { width } = useWindowDimensions();
  useLayoutEffect(() => { navigation.setOptions({ title: MUSCLE_LABEL[m] }); }, [m]);
  const x = r.muscles.find((y) => y.m === m)!;
  const col = x.last || x.sore ? pctColor(x.pct) : c.mint;
  // Exercices possibles aujourd'hui : ils ne touchent pas ce muscle et leur muscle principal est prêt.
  const ok = useMemo(() => {
    const ready = (k: MuscleKey) => (r.muscles.find((y) => y.m === k)?.pct ?? 1) >= 0.9;
    const seen = new Set<MuscleKey>();
    return LIFTS.filter((l) => { const t = liftMuscles(l.id); if (t.primary === m || t.secondary.includes(m) || !ready(t.primary) || seen.has(t.primary)) return false; seen.add(t.primary); return true; }).slice(0, 3);
  }, [r, m]);
  const routine = ROUTINES.find((y) => y.focus.includes(m)) ?? ROUTINES[0];
  const side = ['lats', 'lombaires', 'triceps', 'glutes', 'ischios'].includes(m) ? 'dos' : 'face';

  // Courbe : de la dernière séance au retour à 100 %, point « maintenant ».
  const W = width - 64, Hh = 104;
  const since = x.last ? (Date.now() - x.last) / 36e5 : 0, span = since + x.hoursLeft;
  const pts = Array.from({ length: 25 }, (_, i) => { const t = i / 24, p = 1 - Math.pow(1 - t, 1.5), lo = Math.min(0.35, x.pct); return [t * W, Hh - 8 - (lo + (1 - lo) * p) * (Hh - 20)]; });
  const curve = pts.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join(' ');
  const nowX = span ? (since / span) * W : W;
  const nowY = Hh - 8 - x.pct * (Hh - 20);

  return (
    <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false}>
      <PupitreScene label={`${MUSCLE_LABEL[m]}, récupéré à ${pctText(x.pct)}`} stats={[{ v: Math.round(x.pct * 100), l: '% récupéré' }, { v: Math.ceil(x.hoursLeft), l: 'h avant prêt' }, ...(x.last ? [{ v: Math.max(0, Math.round((Date.now() - x.last) / 864e5)), l: 'j depuis' }] : [])]} />
      <Text style={[st.sub, { color: col, marginTop: 12 }]}>{x.last || x.sore ? `Récupéré à ${pctText(x.pct)}` : 'Reposé'}</Text>
      <Text style={h.muted}>{x.hoursLeft ? etaText(x.hoursLeft) : 'Prêt à être entraîné'}</Text>

      {x.last ? (<>
        <Head title="Depuis la dernière séance" />
        <Card pad={14}>
          <Svg width={W} height={Hh}>
            <Defs><LinearGradient id="mr" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.coral} /><Stop offset="0.55" stopColor={c.amber} /><Stop offset="1" stopColor={c.mint} /></LinearGradient></Defs>
            <Line x1={0} y1={12} x2={W} y2={12} stroke="rgba(143,217,182,0.35)" strokeDasharray="3 4" />
            <Path d={curve} stroke="url(#mr)" strokeWidth={2.2} fill="none" />
            <Line x1={nowX} y1={0} x2={nowX} y2={Hh - 4} stroke="rgba(255,255,255,0.5)" strokeDasharray="2 3" />
            <Circle cx={nowX} cy={nowY} r={4.5} fill="#fff" />
          </Svg>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
            <Text style={[h.muted, { fontSize: 11 }]}>{frDate(new Date(x.last).toISOString().slice(0, 10), { weekday: 'short', day: 'numeric' })}</Text>
            <Text style={[h.muted, { fontSize: 11 }]}>Maintenant</Text>
            <Text style={[h.muted, { fontSize: 11 }]}>100 %</Text>
          </View>
        </Card>
      </>) : null}

      <View style={st.stats}>
        {[['Dernière séance', x.lastTitle ?? '–', x.last ? frDate(new Date(x.last).toISOString().slice(0, 10)) : 'aucune'], ['Séries', String(x.weekSets), 'cette semaine'], ['Courbatures', SORE[x.sore ?? 0], 'ce matin']].map(([l, v, sub]) => (
          <View key={l} style={st.stat}><Text style={[h.muted, { fontSize: 11 }]}>{l}</Text><Text style={st.statV} numberOfLines={1}>{v}</Text><Text style={[h.muted, { fontSize: 11 }]}>{sub}</Text></View>))}
      </View>

      <Head title={x.pct < 0.9 ? `Possible aujourd'hui sans gêner ce muscle` : 'Tu peux le travailler aujourd\'hui'} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(x.pct < 0.9 ? ok : LIFTS.filter((l) => liftMuscles(l.id).primary === m).slice(0, 3)).map((l) => (
          <Pressable key={l.id} onPress={() => { hTap(); navigation.navigate('SportExercice', { id: l.id }); }} style={st.alt}>
            <Thumb id={l.id} size={72} />
            <Text style={st.altT} numberOfLines={2}>{l.name}</Text>
          </Pressable>))}
      </View>

      {x.pct >= 0.9 ? <View style={{ marginBottom: 12 }}><ReadyLink zone={zoneOfMuscle(m)} navigation={navigation} /></View> : null}
      <Pressable onPress={() => { hTap(); navigation.navigate('SportRoutine', { id: routine.id }); }} style={st.routine}>
        <Icon name="stretch" size={20} color={c.accentSoft} />
        <View style={{ flex: 1 }}><Text style={h.rowT}>{routine.title}</Text><Text style={h.rowS}>{Math.round(routineSecs(routine) / 60)} min, récupération active</Text></View>
        <Text style={st.go}>Lancer</Text>
      </Pressable>
    </ScrollView>);
}

const st = StyleSheet.create({
  title: { color: c.text, fontFamily: font.display, fontSize: 26 },
  sub: { fontFamily: font.medium, fontSize: 13.5, marginTop: 2 },
  ringT: { color: c.text, fontFamily: font.numMedium, fontSize: 17 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 12 },
  stat: { flex: 1, padding: 10, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  statV: { color: c.text, fontFamily: font.semi, fontSize: 14, marginVertical: 2 },
  alt: { flex: 1, alignItems: 'center', padding: 8, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  altT: { color: c.text, fontFamily: font.medium, fontSize: 12, textAlign: 'center', marginTop: 6, minHeight: 30 },
  routine: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(201,184,255,0.22)', backgroundColor: 'rgba(155,123,255,0.09)' },
  go: { color: c.accentSoft, fontFamily: font.semi, fontSize: 14 },
});
