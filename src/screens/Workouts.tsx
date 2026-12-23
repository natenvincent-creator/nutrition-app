import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { EXERCISES, INTENSITY } from '../data/exercises';
import { workoutKcal, today } from '../lib/nutrition';
import { useStore } from '../store';
import { hSuccess, hTap } from '../haptics';
import { useOrbActions } from '../orb/OrbContext';
import { Card, Chip, Input, c, font, s } from '../ui';
import { Icon } from '../icons';
import { BigBtn, IconBtn, SectionHead, Stepper } from '../sport/kit';

const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Activités (cardio, sports) : activité, durée, intensité. Les calories (valeurs MET) s'ajoutent à l'objectif du jour. */
export default function Workouts() {
  const { profile, workouts, addWorkout, removeWorkout } = useStore();
  const { say } = useOrbActions();
  // on repart de la dernière activité notée
  const last = workouts[workouts.length - 1];
  const [sel, setSel] = useState(EXERCISES.find((e) => e.id === last?.exerciseId)?.id ?? 'run-8');
  const [min, setMin] = useState(last?.minutes || 45), [int, setInt] = useState('mid'), [q, setQ] = useState(''), [all, setAll] = useState(false);
  const ex = EXERCISES.find((e) => e.id === sel)!, k = INTENSITY.find((i) => i.id === int)!.k;
  const kcal = workoutKcal(ex.met * k, profile.weightKg, min);
  const recent = Array.from(new Set(workouts.slice().reverse().map((w) => w.exerciseId)));
  const rank = (id: string) => { const i = recent.indexOf(id); return i < 0 ? 99 : i; };
  const list = q ? EXERCISES.filter((e) => norm(e.name).includes(norm(q))) : EXERCISES.slice().sort((a, b) => rank(a.id) - rank(b.id));
  const shown = q || all ? list : [ex, ...list.filter((e) => e.id !== sel)].slice(0, 6);
  const day = workouts.filter((w) => w.date === today());
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingTop: 8, paddingBottom: 40 }}>
      <SectionHead title="Quelle activité ?" />
      <Card>
        <Input placeholder="Rechercher" value={q} onChangeText={setQ} />
        {shown.map((e) => (
          <Pressable key={e.id} accessibilityRole="radio" accessibilityState={{ checked: sel === e.id }} onPress={() => { hTap(); setSel(e.id); setQ(''); setAll(false); }} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 46, gap: 10 }}>
            <Text style={{ flex: 1, color: sel === e.id ? c.accentSoft : c.text, fontFamily: sel === e.id ? font.semi : font.regular, fontSize: 15 }}>{e.name}</Text>
            {sel === e.id ? <Icon name="check" size={18} color={c.accentSoft} stroke={2} /> : null}
          </Pressable>))}
        {!shown.length ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 14 }}>Aucune activité à ce nom.</Text> : null}
        {!q && !all ? <Pressable accessibilityRole="button" onPress={() => { hTap(); setAll(true); }} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14 }}>Voir les {EXERCISES.length} activités</Text></Pressable> : null}
      </Card>
      <SectionHead title="Durée et intensité" />
      <Card>
        <View style={{ flexDirection: 'row' }}><Stepper big value={min} step={5} min={5} max={360} format={(v) => (v < 60 ? `${v} min` : `${Math.floor(v / 60)} h ${String(v % 60).padStart(2, '0')}`)} onChange={setMin} /></View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 12 }}>{INTENSITY.map((i) => <Chip key={i.id} label={i.label} on={int === i.id} onPress={() => setInt(i.id)} />)}</View>
        <Text style={{ textAlign: 'center', color: c.text, fontFamily: font.num, fontSize: 40, marginTop: 10 }}>{kcal}<Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 15 }}> kcal brûlées environ</Text></Text>
        <BigBtn style={{ marginTop: 12 }} icon="check" title="Enregistrer" onPress={() => { addWorkout({ date: today(), exerciseId: ex.id, name: ex.name, minutes: min, kcal }); hSuccess(); say(`+${kcal} kcal ajoutées à ton objectif du jour.`, 'ok'); }} />
      </Card>
      {day.length ? <SectionHead title="Aujourd'hui" /> : null}
      {day.map((w) => (
        <Card key={w.id} pad={12}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{w.name}</Text><Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13 }}>{w.minutes} min, {w.kcal} kcal</Text></View>
          <IconBtn name="trash" size={36} onPress={() => removeWorkout(w.id)} />
        </View></Card>))}
    </ScrollView>
  );
}
