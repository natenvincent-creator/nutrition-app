import React, { useState } from 'react';
import { Pressable, ScrollView } from 'react-native';
import { EXERCISES } from '../data/exercises';
import { e1rm, today, volume, workoutKcal } from '../lib/nutrition';
import { useStore } from '../store';
import { ExerciseLog } from '../types';
import { Btn, Card, H, Input, T, s } from '../ui';

/** Carnet d'entraînement : exercices, séries, charges, progression (1RM estimé) + calories par MET. */
export default function Training() {
  const { profile, sessions, addSession, removeSession } = useStore();
  const [title, setTitle] = useState('Séance');
  const [minutes, setMinutes] = useState('60');
  const [logs, setLogs] = useState<ExerciseLog[]>([]);
  const [ex, setEx] = useState(EXERCISES[0].id);
  const [reps, setReps] = useState('8');
  const [kg, setKg] = useState('60');

  const addSet = () => {
    const e = EXERCISES.find((x) => x.id === ex)!;
    const set = { reps: +reps || 0, weightKg: +kg || 0 };
    const i = logs.findIndex((l) => l.exerciseId === ex);
    setLogs(i < 0 ? [...logs, { exerciseId: ex, name: e.name, sets: [set] }] : logs.map((l, j) => (j === i ? { ...l, sets: [...l.sets, set] } : l)));
  };
  const save = () => {
    const met = logs.length ? 5 : 3.5; // TODO : MET selon la nature de la séance (muscu ≈ 3.5-6)
    addSession({ date: today(), title, minutes: +minutes || 0, kcal: workoutKcal(met, profile.weightKg, +minutes || 0), exercises: logs });
    setLogs([]);
  };
  const best = (id: string) => Math.max(0, ...sessions.flatMap((x) => x.exercises.filter((e) => e.exerciseId === id).flatMap((e) => e.sets.map((t) => e1rm(t.weightKg, t.reps)))));
  return (
    <ScrollView style={s.screen}>
      <Card>
        <H>Nouvelle séance</H>
        <Input value={title} onChangeText={setTitle} placeholder="Titre (ex. Push)" />
        <Input value={minutes} onChangeText={setMinutes} keyboardType="numeric" placeholder="Durée (min)" />
        {EXERCISES.map((e) => (<Pressable key={e.id} onPress={() => setEx(e.id)} style={s.row}><T mute={ex !== e.id}>{e.name}</T></Pressable>))}
        <Input value={reps} onChangeText={setReps} keyboardType="numeric" placeholder="Répétitions" />
        <Input value={kg} onChangeText={setKg} keyboardType="numeric" placeholder="Charge (kg)" />
        <Btn title="Ajouter la série" onPress={addSet} />
        {logs.map((l) => <T key={l.exerciseId}>{l.name} : {l.sets.map((t) => `${t.reps}×${t.weightKg}kg`).join(', ')}</T>)}
        <Btn title="Terminer la séance" onPress={save} />
      </Card>
      {sessions.slice().reverse().map((x) => (
        <Pressable key={x.id} onLongPress={() => removeSession(x.id)} style={s.card}>
          <T>{x.date} · {x.title} · {x.minutes} min · {x.kcal} kcal · volume {volume(x)} kg</T>
          {x.exercises.map((e) => <T key={e.exerciseId} mute>{e.name} — 1RM est. record {best(e.exerciseId)} kg</T>)}
        </Pressable>))}
    </ScrollView>
  );
}
