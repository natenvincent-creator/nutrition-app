import { PAGE_END } from '../../lib/pageEnd';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { WEEKS, boosted, cycleAt, doneIn, forecast, lifts, longBreak, newCycle, weekSets } from '../../lib/cycle';
import { fnum, frDate } from '../../lib/suivi';
import { dayShift } from '../../lib/progress';
import { useStagePerch } from '../../orb/StageOlos';
import { Stem } from '../../program/Stem';
import { StuckCard } from '../../program/StuckCard';
import { Button, EmptyState } from '../../kit';
import { hSuccess, hTap } from '../../haptics';
import { Icon } from '../../icons';
import { Card, c, font, s } from '../../ui';

/** « Ton programme » : les six semaines sur une tige, les charges de chaque semaine et l'exercice à débloquer. */
export default function Cycle({ navigation }: any) {
  const { settings, setSettings, programs, sessions, profile } = useStore();
  const cy = settings.cycle, at = cycleAt(cy), now = at?.week ?? null;
  const [sel, setSel] = useState(now ?? 0);
  const all = useMemo(() => lifts(programs, sessions), [programs, sessions]);
  const olos = useStagePerch('SportCycle');
  const w = WEEKS[sel], start = at?.start ?? newCycle().start!, sets = weekSets(programs, sel, profile.about?.sessionsPerWeek ?? 4);
  const top = all.slice(0, 4), stuck = all.filter((l) => l.state === 'stuck' || boosted(cy, l.id)).slice(0, 2);
  const begin = () => { hSuccess(); setSettings((p) => ({ ...p, cycle: { ...newCycle(), boosts: p.cycle?.boosts } })); setSel(0); };
  const stop = () => { hTap(); setSettings((p) => ({ ...p, cycle: { boosts: p.cycle?.boosts } })); setSel(0); };
  const kgOf = (l: (typeof all)[number]) => {
    const did = at && cy && sel <= at.week ? doneIn(sessions, l.id, cy, sel) : null;
    if (did != null) return { v: `${fnum(did)} kg`, done: true };
    if (now != null && sel < now) return { v: '–', done: false };
    return { v: `${fnum(forecast(l, cy, sel - (now ?? 0)))} kg`, done: false };
  };
  if (!programs.length) return <View style={[s.screen, { justifyContent: 'center' }]}><EmptyState icon="dumbbell" title="Il te faut une séance" body="Crée ta première séance type, et Olos la fait progresser sur six semaines." action="Choisir une séance prête" onAction={() => navigation.navigate('SportPretes')} /></View>;
  return (
    <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false} scrollEventThrottle={80} onScroll={(e) => olos.scroll(e.nativeEvent.contentOffset.y)}>
      <Stem now={now} sel={sel} onSel={setSel} onOlos={olos.spot} />
      {longBreak(sessions, cy) ? (
        <Card pad={16} accent={c.cyan}>
          <Text style={st.t}>Tu reprends après une pause ?</Text>
          <Text style={st.text}>Aucune séance depuis plus de dix jours. Repartir de la première semaine évite de forcer trop vite.</Text>
          <Button title="Repartir de la semaine 1" onPress={begin} style={{ marginTop: 13 }} />
        </Card>) : null}
      <Card pad={16} accent={w.easy ? c.cyan : c.accentSoft}>
        <Animated.View key={sel} entering={FadeIn.duration(220)}>
          <Text style={[st.eye, w.easy && { color: '#9ADAF5' }]}>{`Semaine ${sel + 1} sur 6${sel === now ? ', en cours' : `, à partir du ${frDate(dayShift(start, sel * 7))}`}`}</Text>
          <Text accessibilityRole="header" style={st.t}>{w.title}</Text>
          <Text style={st.text}>{w.text}</Text>
          <Text style={[st.eye, { color: '#D9CCFF', marginTop: 8, marginBottom: 6 }]}>{`Environ ${sets} séries dans la semaine`}</Text>
          {top.map((l) => { const x = kgOf(l); return (
            <Pressable key={l.id} accessibilityRole="button" accessibilityLabel={`${l.name}, ${x.v}`} onPress={() => { hTap(); navigation.navigate('SportCourbe', { id: l.id }); }} style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]}>
              <Text style={st.n} numberOfLines={1}>{l.name}</Text>
              {x.done ? <Icon name="check" size={15} color={c.mint} /> : null}
              <Text allowFontScaling={false} style={st.kg}>{x.v}</Text>
              <Icon name="chevron" size={15} color={c.mute} />
            </Pressable>); })}
          {top.length ? <Text style={st.note}>{now != null && sel < now ? 'Ta meilleure charge cette semaine-là.' : 'Prévision d\'après ton rythme. Elle se corrige après chaque séance.'}</Text> : <Text style={st.note}>Tes charges s'afficheront après ta première séance notée.</Text>}
        </Animated.View>
        {now == null ? <Button title="Démarrer le programme" onPress={begin} style={{ marginTop: 14 }} /> : null}
      </Card>
      {stuck.map((l) => <StuckCard key={l.id} l={l} />)}
      {all.length > 0 ? <Button title="Voir la courbe de chaque exercice" variant="secondary" onPress={() => navigation.navigate('SportCourbe', {})} /> : null}
      <Text style={[st.note, { textAlign: 'center', marginTop: 14, paddingHorizontal: 12 }]}>Le programme adapte le nombre de séries à chaque lancement. Tes séances types restent intactes.</Text>
      <Button title="Changer mes séances de la semaine" variant="plain" onPress={() => navigation.navigate('SportComplet')} style={{ marginTop: 8 }} />
      {now != null ? <Button title="Arrêter le programme" variant="plain" onPress={stop} style={{ marginTop: 4 }} /> : null}
    </ScrollView>);
}
const st = StyleSheet.create({
  eye: { color: c.accentSoft, fontFamily: font.semi, fontSize: 12.5 }, t: { color: c.text, fontFamily: font.display, fontSize: 23, lineHeight: 29, marginTop: 3 },
  text: { color: '#DAD6E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20.5, marginTop: 4 }, note: { color: '#B9B4C8', fontFamily: font.regular, fontSize: 12.5, lineHeight: 18, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.12)' },
  n: { flex: 1, color: c.text, fontFamily: font.regular, fontSize: 14.5 }, kg: { color: c.text, fontFamily: font.num, fontSize: 21 },
});
