import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LEVELS, PainChange } from '../lib/pain';
import { hTap } from '../haptics';
import { Icon } from '../icons';
import { c, font } from '../ui';

/** Intensité de la douleur, en trois paliers. */
export function LevelPicker({ value, onChange }: { value: 1 | 2 | 3 | null; onChange: (l: 1 | 2 | 3) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {LEVELS.map((x) => { const on = value === x.l, ink = x.l === 3 ? '#fff' : '#210D05'; return (
        <Pressable key={x.l} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${x.name}, ${x.s}`} onPress={() => { hTap(); onChange(x.l); }} style={[st.lv, on && { backgroundColor: x.color, borderColor: x.color }]}>
          <Text style={{ color: on ? ink : c.text, fontFamily: font.semi, fontSize: 14.5 }}>{x.name}</Text>
          <Text style={{ color: on ? ink : c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>{x.s}</Text>
        </Pressable>); })}
    </View>);
}

/** Ce qui change : remplacé, allégé ou mis au repos. */
export function ChangeList({ items }: { items: PainChange[] }) {
  if (!items.length) return <Text style={st.keep}>Aucun de tes exercices ne force sur cette zone : rien ne change.</Text>;
  return (
    <View>{items.map((x, i) => (
      <View key={i} style={[st.row, i > 0 && { borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.1)' }]}>
        <Text style={[st.from, x.act !== 'light' && { textDecorationLine: 'line-through' }, x.act === 'light' && { color: c.text }]}>{x.from}</Text>
        <Icon name="chevron" size={15} color={c.accentSoft} />
        <Text style={[st.to, x.act === 'drop' && { color: c.mute }]}>{x.act === 'swap' ? x.to : x.act === 'light' ? `${Math.round((1 - (x.k ?? 1)) * 100)} % plus léger` : 'Au repos'}</Text>
      </View>))}
    </View>);
}

/** Douleur vive, ou qui dure : on ne force pas, et on oriente vers un médecin. */
export function Sharp({ long, style }: { long?: boolean; style?: ViewStyle }) {
  return (
    <View style={[st.sharp, style]}>
      <Text style={{ color: c.text, fontFamily: font.display, fontSize: 19 }}>{long ? 'Ça dure depuis deux semaines' : 'On ne force pas dessus'}</Text>
      <Text style={{ color: '#F3DDD5', fontFamily: font.regular, fontSize: 14, lineHeight: 20.5, marginTop: 5 }}>{long ? 'Montre cette douleur à un médecin ou à un kiné, même si elle reste supportable.' : 'Tout ce qui passe par cette zone est mis au repos. Une douleur vive, un gonflement ou des fourmis se montrent à un médecin.'}</Text>
    </View>);
}
const st = StyleSheet.create({
  lv: { flex: 1, minHeight: 62, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center' },
  keep: { color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 6 },
  from: { flex: 1, color: c.mute, fontFamily: font.regular, fontSize: 13.5 }, to: { flex: 1.15, color: c.text, fontFamily: font.semi, fontSize: 14 },
  sharp: { borderRadius: 18, borderWidth: 1, borderColor: 'rgba(240,138,108,0.5)', backgroundColor: 'rgba(60,28,22,0.92)', padding: 15 },
});
