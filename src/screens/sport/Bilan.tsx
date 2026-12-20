import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { uid, useStore } from '../../store';
import { Icon } from '../../icons';
import { c, font, s } from '../../ui';
import { BigBtn, Thumb, useFooter } from '../../sport/kit';
import { info } from '../../data/liftInfo';
import { play } from '../../orb/sounds';
import { ExerciseLog } from '../../types';
import { useOrbActions } from '../../orb/OrbContext';

/** Fin de séance : le bilan, les records, et la possibilité de garder une séance libre comme séance type. */
export default function Bilan({ route, navigation }: any) {
  const { title, minutes, kcal, exercises, records, programId, saved } = route.params as { title: string; minutes: number; kcal: number; exercises: ExerciseLog[]; records: string[]; programId?: string; saved: boolean };
  useEffect(() => { play('goal'); }, []);
  const { setPrograms } = useStore();
  const { say } = useOrbActions();
  const [kept, setKept] = useState(false);
  const foot = useFooter();
  const sets = exercises.reduce((t, e) => t + e.sets.length, 0);
  const vol = exercises.reduce((t, e) => t + e.sets.reduce((u, x) => u + x.weightKg * x.reps, 0), 0);
  const keep = () => {
    setPrograms((p) => [...p, { id: uid(), name: title === 'Séance libre' ? `Séance du ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` : title, exercises: exercises.map((e) => ({ exerciseId: e.exerciseId, name: e.name, sets: e.sets.length, reps: e.sets[e.sets.length - 1].reps, weightKg: e.sets[e.sets.length - 1].weightKg || undefined, restSec: info(e.exerciseId).rest })) }]);
    setKept(true); say('Séance ajoutée à tes séances.', 'ok');
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }}>
        <View style={{ alignItems: 'center', marginTop: 6 }}>
          <View style={st.badge}><Icon name={saved ? 'check' : 'close'} size={34} color={saved ? c.mint : c.mute} stroke={2.2} /></View>
          <Text style={st.title}>{saved ? 'Séance terminée' : 'Rien à enregistrer'}</Text>
          <Text style={st.sub}>{title}</Text>
        </View>
        <View style={st.grid}>
          {[{ v: `${minutes} min`, l: 'durée' }, { v: String(sets), l: 'séries' }, { v: vol >= 1000 ? `${(vol / 1000).toFixed(1)} t` : `${vol} kg`, l: 'volume' }, { v: `${kcal}`, l: 'kcal' }].map((x) => (
            <View key={x.l} style={st.stat}><Text style={st.statV}>{x.v}</Text><Text style={st.statL}>{x.l}</Text></View>))}
        </View>
        {records.length > 0 && (
          <View style={st.rec}>
            <Icon name="trophy" size={20} color={c.amber} />
            <Text style={st.recT}>{records.length > 1 ? 'Nouveaux records' : 'Nouveau record'} : {records.join(', ')}</Text>
          </View>)}
        {exercises.map((e) => (
          <View key={e.exerciseId} style={st.row}>
            <Thumb id={e.exerciseId} size={46} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={st.name}>{e.name}</Text>
              <Text style={st.meta}>{e.sets.map((x) => `${x.weightKg}×${x.reps}`).join('  ·  ')}</Text>
            </View>
          </View>))}
        {saved && !programId && !kept && <BigBtn ghost icon="plus" title="Garder comme séance type" onPress={keep} style={{ marginTop: 12 }} />}
      </ScrollView>
      <View style={foot}><BigBtn title="Terminé" onPress={() => navigation.navigate('Tabs', { screen: 'Sport' })} /></View>
    </View>);
}

const st = StyleSheet.create({
  badge: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(52,211,153,0.5)', backgroundColor: 'rgba(52,211,153,0.1)', shadowColor: c.mint, shadowOpacity: 0.6, shadowRadius: 20, shadowOffset: { width: 0, height: 0 } },
  title: { color: c.text, fontFamily: font.bold, fontSize: 26, marginTop: 14, letterSpacing: -0.5 },
  sub: { color: c.mute, fontFamily: font.regular, fontSize: 14, marginTop: 2 },
  grid: { flexDirection: 'row', gap: 8, marginTop: 20 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)' },
  statV: { color: c.text, fontFamily: font.bold, fontSize: 17 },
  statL: { color: c.mute, fontFamily: font.regular, fontSize: 11 },
  rec: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(233,184,114,0.4)', backgroundColor: 'rgba(233,184,114,0.08)' },
  recT: { flex: 1, color: c.text, fontFamily: font.semi, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)', marginTop: 10 },
  name: { color: c.text, fontFamily: font.semi, fontSize: 14.5 },
  meta: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 3 },
});
