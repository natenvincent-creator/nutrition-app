import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card, c, font } from '../ui';
import { ScoreRing } from '../sport/recoveryKit';

export interface WeekRing { key: string; label: string; done: number; goal: number; color: string }

/** Trois anneaux de la semaine en cours (depuis lundi) : séances, pesées, jours où les protéines sont atteintes. */
export const WeekRings = React.memo(function WeekRings({ rings }: { rings: WeekRing[] }) {
  const all = rings.every((r) => r.done >= r.goal);
  return (
    <Card pad={16}>
      <Text style={st.eye}>Cette semaine, depuis lundi</Text>
      <View style={st.row} accessible accessibilityLabel={rings.map((r) => `${r.label} : ${r.done} sur ${r.goal}`).join(', ')}>
        {rings.map((r) => (
          <View key={r.key} style={st.col}>
            <ScoreRing value={r.goal ? r.done / r.goal : 0} size={74} stroke={7} color={r.color}>
              <Text allowFontScaling={false} style={st.num}>{r.done}<Text style={st.of}>/{r.goal}</Text></Text>
            </ScoreRing>
            <Text style={st.lab}>{r.label}</Text>
          </View>))}
      </View>
      <Text style={st.sub}>{all ? 'Tout est rempli : belle semaine.' : 'Un anneau se remplit à chaque séance, pesée ou jour de protéines atteints.'}</Text>
    </Card>);
});

const st = StyleSheet.create({
  eye: { color: c.accentSoft, fontFamily: font.semi, fontSize: 12.5 },
  row: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 12 },
  col: { alignItems: 'center', gap: 7 },
  num: { color: c.text, fontFamily: font.num, fontSize: 21 },
  of: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
  lab: { color: '#DAD6E6', fontFamily: font.medium, fontSize: 12.5, textAlign: 'center' },
  sub: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, lineHeight: 18, marginTop: 12 },
});
