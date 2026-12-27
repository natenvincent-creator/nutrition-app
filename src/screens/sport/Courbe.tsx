import { EmptyPreview } from '../../progress/EmptyPreview';
import { PAGE_END } from '../../lib/pageEnd';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView as RNScroll, StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { Lift, WEEKS, boosted, cycleAt, days, forecast, lifts } from '../../lib/cycle';
import { today } from '../../lib/nutrition';
import { fnum } from '../../lib/suivi';
import { Curve } from '../../program/Stem';
import { StuckCard } from '../../program/StuckCard';
import { Button, EmptyState } from '../../kit';
import { hTick } from '../../haptics';
import { Card, c, font, s } from '../../ui';

const span = (l: Lift) => Math.max(1, Math.round(days(l.pts[0].d, l.pts[l.pts.length - 1].d) / 7));
const state = (l: Lift, on: boolean): [string, string] => on ? ['Déblocage en cours', c.mint] : l.state === 'stuck' ? [`Bloqué depuis ${l.weeks} semaine${l.weeks > 1 ? 's' : ''}`, c.amber]
  : l.state === 'up' ? [`+ ${fnum(l.gain)} kg en ${span(l)} semaine${span(l) > 1 ? 's' : ''}`, c.mint] : l.state === 'flat' ? ['Stable ces dernières semaines', '#C6C1D3'] : ['On apprend ton rythme', '#C6C1D3'];

/** Un exercice à la fois : les cinq dernières semaines, et la suite prévue. */
export default function Courbe({ navigation, route }: any) {
  const { settings, programs, sessions } = useStore(), cy = settings.cycle, at = cycleAt(cy);
  const all = useMemo(() => lifts(programs, sessions), [programs, sessions]);
  const [id, setId] = useState<string | undefined>(route.params?.id);
  const l = all.find((x) => x.id === id) ?? all[0];
  const data = useMemo(() => {
    if (!l) return null;
    const d = today(), wk = new Map<number, number>();
    l.pts.forEach((p) => { const w = -Math.min(5, Math.floor(days(p.d, d) / 7)); wk.set(w, Math.max(wk.get(w) ?? 0, p.kg)); });
    wk.set(0, l.kg);
    const next = [1, 2, 3, 4, 5].map((n) => ({ w: n, kg: forecast(l, cy, n) })), easy = next.find((n) => WEEKS[((at?.week ?? 0) + n.w) % 6].easy)?.w ?? null;
    return { past: [...wk].map(([w, kg]) => ({ w, kg })).sort((a, b) => a.w - b.w), next, easy };
  }, [l, cy]);
  if (!l || !data) return <View style={[s.screen, { justifyContent: 'center', padding: 16 }]}><EmptyPreview title="Ta première courbe" body="Note une série avec une charge : la courbe de chaque exercice, et la charge à viser ensuite, commenceront ici." action="Lancer une séance" onAction={() => navigation.popTo('Tabs', { screen: 'Sport' })} preview={[{ label: 'Semaine 1', pct: 0.4 }, { label: 'Semaine 3', pct: 0.55 }, { label: 'Semaine 6', pct: 0.75 }]} /></View>;
  const on = !!boosted(cy, l.id), [txt, col] = state(l, on);
  const best = data.next.reduce((a, p) => (p.kg >= a.kg ? p : a), data.next[0]);
  const say = l.state === 'up' ? `À ce rythme, tu vises ${fnum(best.kg)} kg dans ${best.w} semaine${best.w > 1 ? 's' : ''}.${data.easy ? ` La semaine légère, dans ${data.easy} semaine${data.easy > 1 ? 's' : ''}, t'évite de plafonner.` : ''}`
    : l.state === 'flat' ? 'Ta charge ne bouge pas encore, mais ce n\'est pas un blocage. Gagne une répétition avant d\'ajouter du poids.' : `Encore ${Math.max(1, 3 - l.pts.length)} séance${3 - l.pts.length > 1 ? 's' : ''} et la prévision suivra ton vrai rythme. Pour l'instant, elle part d'une progression moyenne.`;
  return (
    <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false}>
      <RNScroll overScrollMode="never" horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {all.map((x) => { const sel = x.id === l.id; return (
          <Pressable key={x.id} accessibilityRole="tab" accessibilityState={{ selected: sel }} onPress={() => { hTick(); setId(x.id); }} style={[st.tab, sel && { backgroundColor: '#EFE8FF', borderColor: '#EFE8FF' }]}>
            {x.state === 'stuck' && !boosted(cy, x.id) ? <View style={st.warn} /> : null}<Text style={{ color: sel ? '#150F22' : '#D9D3E8', fontFamily: font.semi, fontSize: 14 }}>{x.name}</Text>
          </Pressable>); })}
      </RNScroll>
      <View style={{ marginTop: 18, marginBottom: 6 }}>
        <Text allowFontScaling={false} style={st.kg}>{fnum(l.kg)} kg</Text>
        <Text style={{ color: col, fontFamily: font.semi, fontSize: 14, marginTop: 2 }}>{txt}</Text>
      </View>
      <Curve key={l.id} past={data.past} next={data.next} easy={data.easy} />
      <View style={{ height: 14 }} />
      {l.state === 'stuck' || on ? <StuckCard l={l} /> : <Card pad={16} accent={c.accentSoft}><Text style={st.say}>{say}</Text></Card>}
      <Button title="Voir la fiche de l'exercice" variant="plain" onPress={() => navigation.navigate('SportExercice', { id: l.id })} />
    </ScrollView>);
}
const st = StyleSheet.create({
  tab: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(185,163,255,0.35)' },
  warn: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.amber }, kg: { color: c.text, fontFamily: font.num, fontSize: 46, lineHeight: 52 },
  say: { color: '#E4E0EE', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21 },
});
