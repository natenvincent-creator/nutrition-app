import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useStore } from '../store';
import { hTap } from '../haptics';
import { Card, Chip, H, T, c, s } from '../ui';
import { ProgramExercise, Session } from '../types';

const toPlan = (x: Session): ProgramExercise[] => x.exercises.map((e) => { const last = e.sets[e.sets.length - 1]; return { exerciseId: e.exerciseId, name: e.name, sets: Math.max(1, e.sets.length), reps: last?.reps || 8, weightKg: last?.weightKg || undefined }; });

const Tile = ({ title, sub, onPress, glow }: { title: string; sub: string; onPress: () => void; glow?: boolean }) => (
  <Pressable onPress={() => { hTap(); onPress(); }}><Card glow={glow}><H>{title}</H><T mute>{sub}</T></Card></Pressable>
);

/** Hub Sport : trois actions directes (créer, reprendre, séance libre), le reste est un cran plus bas. */
export default function Training({ navigation }: any) {
  const { sessions, programs } = useStore();
  const [resume, setResume] = useState(false);
  const recent = sessions.slice().reverse().slice(0, 5);
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }}>
      <Tile glow title="Créer une séance" sub="Dis-moi ce que tu veux (push 45 min, jambes sans matériel) : Olos la compose." onPress={() => navigation.navigate('SeanceIA')} />
      <Tile title="Reprendre une séance" sub={sessions.length || programs.length ? 'Refais un programme ou une séance déjà faite, charges préremplies.' : 'Tes programmes et séances passées apparaîtront ici.'} onPress={() => setResume((v) => !v)} />
      {resume && (
        <Card>
          {programs.map((p) => <Pressable key={p.id} style={s.row} onPress={() => navigation.navigate('Séance', { programId: p.id })}><T bold>{p.name}</T><T mute>{p.exercises.length} exos · démarrer</T></Pressable>)}
          {recent.map((x) => <Pressable key={x.id} style={s.row} onPress={() => navigation.navigate('Séance', { plan: toPlan(x), title: x.title })}><T>{x.title}</T><T mute>{x.date.slice(5).split('-').reverse().join('/')} · refaire</T></Pressable>)}
          {!programs.length && !recent.length && <T mute>Rien pour l'instant.</T>}
        </Card>)}
      <Tile title="Séance libre" sub="Tu ajoutes les exercices au fil de la séance, je gère les repos." onPress={() => navigation.navigate('Séance', {})} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Chip label="Saisie rapide" onPress={() => navigation.navigate('Carnet', { tab: 'quick' })} />
        <Chip label="Dicter" onPress={() => navigation.navigate('Dictée', { mode: 'seance' })} />
        <Chip label="Cardio / sport" onPress={() => navigation.navigate('Cardio')} />
        <Chip label="Historique" onPress={() => navigation.navigate('Carnet', { tab: 'hist' })} />
        <Chip label="Mes programmes" onPress={() => navigation.navigate('Carnet', { tab: 'prog' })} />
      </View>
    </ScrollView>
  );
}
