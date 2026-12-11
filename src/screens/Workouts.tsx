import React, { useState } from 'react';
import { ScrollView, Pressable } from 'react-native';
import { EXERCISES } from '../data/exercises';
import { workoutKcal, today } from '../lib/nutrition';
import { useStore } from '../store';
import { Btn, Card, H, Input, T, s } from '../ui';

export default function Workouts() {
  const { profile, workouts, addWorkout, removeWorkout } = useStore();
  const [sel, setSel] = useState(EXERCISES[0].id);
  const [min, setMin] = useState('60');
  const ex = EXERCISES.find((e) => e.id === sel)!;
  const kcal = workoutKcal(ex.met, profile.weightKg, Number(min) || 0);
  return (
    <ScrollView style={s.screen}>
      <Card>
        <H>Ajouter une séance</H>
        {EXERCISES.map((e) => (
          <Pressable key={e.id} onPress={() => setSel(e.id)} style={s.row}><T mute={sel !== e.id}>{e.name}</T><T mute>MET {e.met}</T></Pressable>))}
        <Input placeholder="Durée (min)" keyboardType="numeric" value={min} onChangeText={setMin} />
        <T>≈ {kcal} kcal brûlées</T>
        <Btn title="Enregistrer" onPress={() => addWorkout({ date: today(), exerciseId: ex.id, name: ex.name, minutes: Number(min) || 0, kcal })} />
        <T mute>TODO : description guidée par questions / vocale.</T>
      </Card>
      {workouts.filter((w) => w.date === today()).map((w) => (
        <Pressable key={w.id} onLongPress={() => removeWorkout(w.id)} style={[s.card, s.row]}><T>{w.name} · {w.minutes} min</T><T>{w.kcal} kcal</T></Pressable>))}
    </ScrollView>
  );
}
