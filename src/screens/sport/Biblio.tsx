import React, { useLayoutEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { hTap } from '../../haptics';
import { Icon } from '../../icons';
import { Input, c, font, s } from '../../ui';
import { GROUPS, Group, LIFTS } from '../../data/exercises';
import { GROUP_LOOK, info } from '../../data/liftInfo';
import { BigBtn, Thumb } from '../../sport/kit';
import { useFooter } from '../../sport/kit';
import { pickBus } from '../../sport/pick';

/** Bibliothèque d'exercices illustrés. En mode sélection, on coche plusieurs exercices puis « Ajouter ». */
export default function Biblio({ route, navigation }: any) {
  const foot = useFooter();
  const pick = !!route.params?.pick;
  const [q, setQ] = useState('');
  const [g, setG] = useState<Group | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const { width } = useWindowDimensions();
  const w = (width - 32 - 16) / 3;
  useLayoutEffect(() => { navigation.setOptions({ title: pick ? 'Choisir des exercices' : 'Exercices' }); }, []);
  const list = useMemo(() => LIFTS.filter((l) => (!g || l.group === g) && l.name.toLowerCase().includes(q.trim().toLowerCase())), [q, g]);
  const tap = (id: string) => {
    hTap();
    if (pick) setSel((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    else navigation.navigate('SportExercice', { id });
  };
  const done = () => { pickBus.onPick?.(sel); pickBus.onPick = null; navigation.goBack(); };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Input placeholder="Rechercher un exercice" value={q} onChangeText={setQ} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }} contentContainerStyle={{ gap: 6 }}>
          {[null, ...GROUPS].map((x) => {
            const on = g === x, col = x ? GROUP_LOOK[x].color : c.accentSoft;
            return <Pressable key={x ?? 'all'} onPress={() => { hTap(); setG(x); }} style={[st.chip, on && { backgroundColor: `${col}26`, borderColor: col }]}><Text style={[st.chipT, on && { color: '#fff' }]}>{x ?? 'Tous'}</Text></Pressable>;
          })}
        </ScrollView>
        <View style={st.grid}>
          {list.map((l) => {
            const on = sel.includes(l.id), col = GROUP_LOOK[l.group].color;
            return (
              <Pressable key={l.id} onPress={() => tap(l.id)} style={({ pressed }) => [st.cell, { width: w }, on && { borderColor: col, backgroundColor: `${col}14` }, pressed && { opacity: 0.75 }]}>
                <Thumb id={l.id} size={w - 16} />
                <Text style={st.name} numberOfLines={2}>{l.name}</Text>
                <Text style={[st.group, { color: col }]} numberOfLines={1}>{l.group}</Text>
                {pick && <View style={[st.check, on && { backgroundColor: col, borderColor: col }]}>{on && <Icon name="check" size={14} color="#fff" stroke={2.4} />}</View>}
              </Pressable>);
          })}
        </View>
      </ScrollView>
      {pick && sel.length > 0 && <View style={foot}><BigBtn icon="plus" title={`Ajouter ${sel.length} exercice${sel.length > 1 ? 's' : ''}`} onPress={done} /></View>}
    </View>);
}

const st = StyleSheet.create({
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.035)' },
  chipT: { color: c.mute, fontFamily: font.medium, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { padding: 7, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.03)' },
  name: { color: c.text, fontFamily: font.semi, fontSize: 12.5, marginTop: 7, minHeight: 32, lineHeight: 16 },
  group: { fontFamily: font.medium, fontSize: 10.5, marginTop: 2 },
  check: { position: 'absolute', top: 11, right: 11, width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  footer: { position: 'absolute', left: 16, right: 16, bottom: 28 },
});
