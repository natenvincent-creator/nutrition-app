import React, { memo, useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { hTap } from '../../haptics';
import { Icon } from '../../icons';
import { Input, c, font, s } from '../../ui';
import { GROUPS, Group, LIFTS } from '../../data/exercises';
import { GROUP_LOOK, useCustomLifts } from '../../data/liftInfo';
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
  const cv = useCustomLifts();
  const w = (width - 32 - 16) / 3;
  useLayoutEffect(() => { navigation.setOptions({ title: pick ? 'Choisir des exercices' : 'Exercices' }); }, []);
  const list = useMemo(() => LIFTS.filter((l) => (!g || l.group === g) && l.name.toLowerCase().includes(q.trim().toLowerCase())), [q, g, cv]);
  const tap = useCallback((id: string) => {
    hTap();
    if (pick) setSel((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    else navigation.navigate('SportExercice', { id });
  }, [pick]);
  const done = () => { pickBus.onPick?.(sel); pickBus.onPick = null; navigation.goBack(); };
  return (
    <View style={{ flex: 1 }}>
      <FlatList
        style={s.screen} data={list} keyExtractor={(l) => l.id} numColumns={3} columnWrapperStyle={{ gap: 8 }}
        contentContainerStyle={{ paddingBottom: 150, gap: 8 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        initialNumToRender={12} maxToRenderPerBatch={9} windowSize={7} removeClippedSubviews extraData={sel}
        ListHeaderComponent={
          <View>
            <Input placeholder="Rechercher un exercice" value={q} onChangeText={setQ} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }} contentContainerStyle={{ gap: 6 }}>
              {[null, ...GROUPS].map((x) => {
                const on = g === x, col = x ? GROUP_LOOK[x].color : c.accentSoft;
                return <Pressable key={x ?? 'all'} onPress={() => { hTap(); setG(x); }} style={[st.chip, on && { backgroundColor: `${col}26`, borderColor: col }]}><Text style={[st.chipT, on && { color: '#fff' }]}>{x ?? 'Tous'}</Text></Pressable>;
              })}
            </ScrollView>
            <Pressable onPress={() => { hTap(); navigation.navigate('SportNouvelExo', { pick }); }} style={st.create}>
              <View style={st.createIcon}><Icon name="sparkle" size={20} color={c.accentSoft} /></View>
              <View style={{ flex: 1 }}><Text style={st.createT}>Créer un exercice</Text><Text style={st.createS}>Un nom, quelques mots : Olos fait l'illustration et les astuces.</Text></View>
              <Icon name="chevron" size={18} color={c.mute} />
            </Pressable>
          </View>}
        renderItem={({ item: l }) => <Cell l={l} w={w} on={sel.includes(l.id)} pick={pick} onTap={tap} />}
      />
      {pick && sel.length > 0 && <View style={foot}><BigBtn icon="plus" title={`Ajouter ${sel.length} exercice${sel.length > 1 ? 's' : ''}`} onPress={done} /></View>}
    </View>);
}

/** Une case : ne se redessine que si elle change (cochée ou non). */
const Cell = memo(function Cell({ l, w, on, pick, onTap }: { l: { id: string; name: string; group: Group }; w: number; on: boolean; pick: boolean; onTap: (id: string) => void }) {
  const col = GROUP_LOOK[l.group].color;
  return (
    <Pressable onPress={() => onTap(l.id)} style={({ pressed }) => [st.cell, { width: w }, on && { borderColor: col, backgroundColor: `${col}14` }, pressed && { opacity: 0.75 }]}>
      <Thumb id={l.id} size={w - 16} />
      <Text style={st.name} numberOfLines={2}>{l.name}</Text>
      <Text style={[st.group, { color: col }]} numberOfLines={1}>{l.group}</Text>
      {pick && <View style={[st.check, on && { backgroundColor: col, borderColor: col }]}>{on && <Icon name="check" size={14} color="#fff" stroke={2.4} />}</View>}
    </Pressable>);
});

const st = StyleSheet.create({
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.035)' },
  chipT: { color: c.mute, fontFamily: font.medium, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { padding: 7, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)' },
  name: { color: c.text, fontFamily: font.semi, fontSize: 12.5, marginTop: 7, minHeight: 32, lineHeight: 16 },
  group: { fontFamily: font.medium, fontSize: 10.5, marginTop: 2 },
  check: { position: 'absolute', top: 11, right: 11, width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  create: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(201,184,255,0.4)', backgroundColor: 'rgba(155,123,255,0.08)', marginBottom: 10 },
  createIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(155,123,255,0.18)' },
  createT: { color: c.text, fontFamily: font.semi, fontSize: 14.5 },
  createS: { color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 2 },
  footer: { position: 'absolute', left: 16, right: 16, bottom: 28 },
});
