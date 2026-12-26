import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { READY, ReadyZone } from '../data/readySessions';
import { hTap } from '../haptics';
import { Icon } from '../icons';
import { c, font } from '../ui';
import { ZONE_LIGHT } from './zones';

/** Raccourci vers les séances toutes faites d'une zone du corps (Bibliothèque, page d'un muscle). */
export function ReadyLink({ zone, navigation }: { zone: ReadyZone; navigation: any }) {
  const n = READY.filter((r) => r.zone === zone).length, col = ZONE_LIGHT[zone];
  if (!n) return null;
  return (
    <Pressable accessibilityRole="button" onPress={() => { hTap(); navigation.navigate('SportPretes', { zone }); }} style={({ pressed }) => [st.box, { borderColor: `${col}4D`, backgroundColor: `${col}12` }, pressed && { opacity: 0.75 }]}>
      <Icon name="play" size={18} color={col} />
      <View style={{ flex: 1 }}><Text style={st.t}>{zone} : séances toutes faites</Text><Text style={st.s}>{n} séances prêtes à lancer, à la salle ou à la maison</Text></View>
      <Icon name="chevron" size={18} color={c.mute} />
    </Pressable>);
}

const st = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 13, marginTop: 12, paddingHorizontal: 15, paddingVertical: 12, borderRadius: 18, borderWidth: 1 },
  t: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  s: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 1 },
});
