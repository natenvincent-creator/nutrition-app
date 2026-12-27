import { aimText, holdValue, isHold } from '../data/holds';
import { PAGE_END } from '../lib/pageEnd';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { LIFTS } from '../data/exercises';
import { matchesLift } from '../data/liftInfo';
import { today, workoutKcal } from '../lib/nutrition';
import { lastPerf } from '../lib/training';
import { useStore } from '../store';
import { hSuccess, hTap } from '../haptics';
import { useOrbActions } from '../orb/OrbContext';
import { ExerciseLog } from '../types';
import { Button, ListGroup, ListRow } from '../kit';
import { Still } from '../still';
import { IconBtn, SectionHead, Stepper, Thumb } from '../sport/kit';
import { Input, c, font, s } from '../ui';

interface Line { exerciseId: string; name: string; sets: number; reps: number; kg: number }
const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const kgf = (v: number) => (v ? `${String(v).replace('.', ',')} kg` : 'Au poids du corps');

/** Saisie rapide d'une séance déjà faite : on part d'une séance enregistrée ou on cherche ses exercices, puis on ajuste au doigt. */
export default function Carnet({ navigation }: any) {
  const { profile, sessions, addSession, programs } = useStore();
  const { say } = useOrbActions();
  const [title, setTitle] = useState(''), [min, setMin] = useState(60), [q, setQ] = useState('');
  const [lines, setLines] = useState<Line[]>([]), [open, setOpen] = useState<number | null>(null);
  const line = (id: string, name: string, d?: { sets?: number; reps?: number; kg?: number }): Line => {
    const p = lastPerf(sessions, id);
    return { exerciseId: id, name, sets: p?.sets ?? d?.sets ?? 3, reps: holdValue(id, p?.reps ?? d?.reps ?? 10), kg: p?.kg ?? d?.kg ?? 0 };
  };
  const hits = useMemo(() => (q.trim().length > 1 ? LIFTS.filter((l) => matchesLift(l, q.trim())).slice(0, 6) : []), [q]);
  const from = (id: string) => {
    const p = programs.find((x) => x.id === id); if (!p) return;
    setTitle(p.name); setLines(p.exercises.map((e) => line(e.exerciseId, e.name, { sets: e.sets, reps: e.reps, kg: e.weightKg }))); setOpen(null);
  };
  const set = (i: number, d: Partial<Line>) => setLines((p) => p.map((x, j) => (j === i ? { ...x, ...d } : x)));
  const save = () => {
    if (!lines.length) return;
    const exercises: ExerciseLog[] = lines.map((l) => ({ exerciseId: l.exerciseId, name: l.name, sets: Array.from({ length: l.sets }, () => ({ reps: l.reps, weightKg: l.kg, ...(isHold(l.exerciseId) ? { unit: 's' as const } : {}) })) }));
    addSession({ date: today(), title: title.trim() || 'Séance', minutes: min, kcal: workoutKcal(5, profile.weightKg, min), exercises });
    hSuccess(); say('Séance enregistrée.', 'ok'); navigation.goBack();
  };
  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }} keyboardShouldPersistTaps="handled">
      {!lines.length && <>
        <View style={{ marginHorizontal: -16, marginBottom: 18 }}><Still kind="bar" /></View>
        {programs.length ? <>
          <SectionHead title="Quelle séance as-tu faite ?" />
          <ListGroup>{programs.map((p) => <ListRow key={p.id} label={p.name} sub={`${p.exercises.length} exercice${p.exercises.length > 1 ? 's' : ''}, avec tes dernières charges`} onPress={() => from(p.id)} />)}</ListGroup>
        </> : null}
      </>}
      <SectionHead title={lines.length ? 'Tes exercices' : programs.length ? 'Ou exercice par exercice' : 'Qu\'as-tu fait ?'} />
      {lines.map((l, i) => (
        <View key={`${l.exerciseId}${i}`} style={{ borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)', paddingVertical: 10 }}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === i }} onPress={() => { hTap(); setOpen(open === i ? null : i); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
            <Thumb id={l.exerciseId} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{l.name}</Text>
              <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13.5, marginTop: 2 }}>{aimText(l.exerciseId, l.sets, l.reps)}, {kgf(l.kg).toLowerCase()}</Text>
            </View>
            <Text style={{ color: c.accentSoft, fontFamily: font.medium, fontSize: 14 }}>{open === i ? 'Fermer' : 'Ajuster'}</Text>
          </Pressable>
          {open === i && (
            <View style={{ gap: 12, marginTop: 10 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Stepper label="Séries" value={l.sets} min={1} max={12} onChange={(v) => set(i, { sets: v })} />
                {isHold(l.exerciseId) ? <Stepper label="Durée" value={l.reps} step={5} min={15} max={180} format={(v) => `${v} s`} onChange={(v) => set(i, { reps: v })} /> : <Stepper label="Répétitions" value={l.reps} min={1} max={50} onChange={(v) => set(i, { reps: v })} />}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
                <Stepper label="Charge" value={l.kg} step={2.5} max={500} format={kgf} onChange={(v) => set(i, { kg: v })} />
                <IconBtn name="trash" size={42} label={`Retirer ${l.name}`} onPress={() => { setLines((p) => p.filter((_, j) => j !== i)); setOpen(null); }} />
              </View>
            </View>)}
        </View>))}
      <Input placeholder={lines.length ? 'Ajouter un exercice' : 'Chercher un exercice'} value={q} onChangeText={setQ} />
      {hits.map((l) => (
        <Pressable key={l.id} accessibilityRole="button" onPress={() => { hTap(); setLines((p) => [...p, line(l.id, l.name)]); setOpen(lines.length); setQ(''); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
          <Thumb id={l.id} size={42} /><Text style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 15 }}>{l.name}</Text><Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13 }}>{l.group}</Text>
        </Pressable>))}
      {lines.length ? <>
        <SectionHead title="La séance" />
        <Input placeholder="Nom (facultatif)" value={title} onChangeText={setTitle} />
        <View style={{ flexDirection: 'row', marginTop: 12 }}><Stepper label="Durée" value={min} step={5} min={5} max={300} format={(v) => `${v} min`} onChange={setMin} /></View>
        <Button title="Enregistrer la séance" onPress={save} style={{ marginTop: 18 }} />
      </> : null}
    </ScrollView>);
}
