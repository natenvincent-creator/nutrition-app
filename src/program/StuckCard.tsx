import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useStore } from '../store';
import { Lift, boosted, causes, fixOf, withBoost, withoutBoost } from '../lib/cycle';
import { fnum } from '../lib/suivi';
import { hSuccess, hTap } from '../haptics';
import { Icon } from '../icons';
import { Button } from '../kit';
import { Card, c, font } from '../ui';

const LOOK = { sleep: { icon: 'moon', col: '#A9C8F5' }, kcal: { icon: 'bolt', col: '#F0A58D' }, sets: { icon: 'dumbbell', col: '#B9A3FF' } } as const;

/** Exercice bloqué : ce qui peut le freiner, et une solution que l'on accepte ou non. */
export function StuckCard({ l }: { l: Lift }) {
  const { settings, setSettings, sessions, checkins, meals, profile } = useStore();
  const on = boosted(settings.cycle, l.id), cs = causes(l, { sessions, checkins, meals, profile }), fix = fixOf(l, cs);
  const known = cs.some((x) => x.bad);
  const go = () => { hSuccess(); setSettings((p) => ({ ...p, cycle: withBoost(p.cycle, l.id, fix.kg) })); };
  const undo = () => { hTap(); setSettings((p) => ({ ...p, cycle: p.cycle ? withoutBoost(p.cycle, l.id) : p.cycle })); };
  return (
    <Card pad={16} accent={on ? c.mint : c.amber} style={{ borderColor: on ? 'rgba(143,217,182,0.5)' : 'rgba(233,184,114,0.5)' }}>
      <Text style={[st.name, on && { color: c.mint }]}>{l.name}</Text>
      <Text accessibilityRole="header" style={st.t}>{on ? 'Déblocage en cours' : `Bloqué à ${fnum(l.kg)} kg depuis ${l.weeks} semaine${l.weeks > 1 ? 's' : ''}`}</Text>
      {on ? <Text style={st.text}>{`Tu repars de ${fnum(on.kg)} kg avec une série de plus pendant deux semaines. Tes prochaines séances sont déjà adaptées.`}</Text> : (<>
        <Text style={[st.text, { marginTop: 4, marginBottom: 6 }]}>{known ? 'Voici ce qui peut te freiner.' : 'Rien d\'évident dans tes données. On change le travail pour relancer.'}</Text>
        {cs.map((x) => (
          <View key={x.key} style={st.row}>
            <View style={[st.ic, { backgroundColor: `${LOOK[x.key].col}22` }]}><Icon name={LOOK[x.key].icon} size={18} color={LOOK[x.key].col} /></View>
            <View style={{ flex: 1 }}><Text style={st.l}>{x.label}</Text><Text style={st.s}>{x.sub}</Text></View>
            <Text style={[st.v, { color: x.bad ? LOOK[x.key].col : x.bad === false ? c.mint : c.mute }]}>{x.value}</Text>
          </View>))}
        <Text style={[st.text, { marginVertical: 12 }]}>{fix.text}</Text>
        <Button title="Débloquer cet exercice" onPress={go} />
      </>)}
      {on ? <Pressable accessibilityRole="button" onPress={undo} style={st.undo}><Text style={{ color: '#E9DFFF', fontFamily: font.semi, fontSize: 14 }}>Annuler</Text></Pressable> : null}
    </Card>);
}
const st = StyleSheet.create({
  name: { color: c.amber, fontFamily: font.semi, fontSize: 12.5 }, t: { color: c.text, fontFamily: font.display, fontSize: 21, lineHeight: 27, marginTop: 3 },
  text: { color: '#DAD6E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20.5, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 54, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.12)' },
  ic: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  l: { color: c.text, fontFamily: font.semi, fontSize: 14.5 }, s: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 12.5, marginTop: 1 }, v: { fontFamily: font.semi, fontSize: 14 },
  undo: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: 4 },
});
