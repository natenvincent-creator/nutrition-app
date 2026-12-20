import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { EXERCISES, INTENSITY } from '../data/exercises';
import { workoutKcal, today } from '../lib/nutrition';
import { useStore } from '../store';
import { hSuccess } from '../haptics';
import { useOrbActions } from '../orb/OrbContext';
import { Btn, Card, Chip, H, Input, T, c, s } from '../ui';

/** Activités (cardio, sports) : questions guidées activité -> durée -> intensité, calories par MET. */
export default function Workouts() {
  const { profile, workouts, addWorkout, removeWorkout } = useStore();
  const { say } = useOrbActions();
  const [sel, setSel] = useState(EXERCISES[5].id);
  const [min, setMin] = useState('45');
  const [int, setInt] = useState('mid');
  const [q, setQ] = useState('');
  const ex = EXERCISES.find((e) => e.id === sel)!;
  const k = INTENSITY.find((i) => i.id === int)!.k;
  const kcal = workoutKcal(ex.met * k, profile.weightKg, Number(min) || 0);
  const list = EXERCISES.filter((e) => e.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }}>
      <Card glow>
        <H>1. Quelle activité ?</H>
        <Input placeholder="Rechercher" value={q} onChangeText={setQ} />
        {list.slice(0, 8).map((e) => (<Pressable key={e.id} onPress={() => setSel(e.id)} style={s.row}><T color={sel === e.id ? c.accentSoft : c.text}>{e.name}</T><T mute>MET {e.met}</T></Pressable>))}
        <H>2. Combien de temps ?</H>
        <Input keyboardType="numeric" value={min} onChangeText={setMin} />
        <H>3. Intensité ?</H>
        <View style={{ flexDirection: 'row' }}>{INTENSITY.map((i) => <Chip key={i.id} label={i.label} on={int === i.id} onPress={() => setInt(i.id)} />)}</View>
        <T bold size={18}>≈ {kcal} kcal brûlées</T>
        <Btn title="Enregistrer" onPress={() => { addWorkout({ date: today(), exerciseId: ex.id, name: ex.name, minutes: Number(min) || 0, kcal }); hSuccess(); say(`+${kcal} kcal ajoutées à ton objectif du jour.`, 'ok'); }} />
        <T mute size={12}>Astuce : le micro du clavier permet de dicter la durée.</T>
      </Card>
      {workouts.filter((w) => w.date === today()).map((w) => (
        <Pressable key={w.id} onLongPress={() => removeWorkout(w.id)}><Card><View style={s.row}><T>{w.name} · {w.minutes} min</T><T bold>{w.kcal} kcal</T></View></Card></Pressable>))}
    </ScrollView>
  );
}
