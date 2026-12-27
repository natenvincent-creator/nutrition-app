import { aimText } from '../data/holds';
import { PAGE_END } from '../lib/pageEnd';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore, uid } from '../store';
import { generateWorkout, GeneratedWorkout } from '../services/olos';
import { hSuccess } from '../haptics';
import { useOrbActions } from '../orb/OrbContext';
import { Button } from '../kit';
import { Shelf } from '../still';
import { BodyMap } from '../sport/BodyMap';
import { MuscleKey } from '../sport/muscles';
import { SectionHead, Stepper, Thumb } from '../sport/kit';
import { Chip, Input, T, c, font, s } from '../ui';

const ZONES: [string, string][] = [['Poussée', 'push (pectoraux, épaules, triceps)'], ['Tirage', 'pull (dos, biceps)'], ['Jambes', 'jambes'], ['Haut du corps', 'haut du corps'], ['Corps entier', 'corps entier']];
const LIT: MuscleKey[][] = [['pecs', 'delts', 'triceps'], ['lats', 'traps', 'biceps', 'forearms'], ['quads', 'ischios', 'glutes', 'adductors', 'calves'], ['pecs', 'delts', 'triceps', 'lats', 'traps', 'biceps'], ['pecs', 'delts', 'lats', 'abs', 'quads', 'glutes', 'ischios']];
const lit = (z: number) => Object.fromEntries(LIT[z].map((m) => [m, c.accentSoft])) as Partial<Record<MuscleKey, string>>;
const PLACES: [string, string][] = [['Salle', 'en salle de sport'], ['Haltères', 'uniquement avec des haltères'], ['Sans matériel', 'sans matériel, au poids du corps']];

/** Séance sur mesure : zone, durée, matériel ; Olos propose exercices, séries et repos, qu'on démarre ou qu'on garde. */
export default function SeanceIA({ navigation }: any) {
  const { profile, sessions, setPrograms } = useStore();
  const { say } = useOrbActions();
  const [zone, setZone] = useState(0), [min, setMin] = useState(45), [place, setPlace] = useState(0), [note, setNote] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const [w, setW] = useState<GeneratedWorkout | null>(null);
  const state = useMemo(() => lit(zone), [zone]);
  const go = async () => {
    setBusy(true); setErr('');
    try {
      const recent = sessions.slice(-3).map((x) => x.title).join(', ');
      setW(await generateWorkout(`${ZONES[zone][1]}, ${min} min, ${PLACES[place][1]}${note.trim() ? `, ${note.trim()}` : ''}`, profile.weightKg, profile.about?.level, recent || undefined));
      say('Séance prête. On y va ?', 'ok');
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  if (w) return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }}>
      <Text accessibilityRole="header" style={{ color: c.text, fontFamily: font.display, fontSize: 27, lineHeight: 34 }}>{w.title}</Text>
      <T mute>{w.exercises.length} exercices en {w.minutes} min, environ {w.kcal} kcal</T>
      {w.note ? <Text style={{ color: '#D9D3E8', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, marginTop: 10 }}>{w.note}</Text> : null}
      <View style={{ marginTop: 14 }}>
        {w.exercises.map((e, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' }}>
            <Thumb id={e.exerciseId} size={48} />
            <View style={{ flex: 1 }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{e.name}</Text><T mute size={13}>{aimText(e.exerciseId, e.sets, e.reps)}{e.weightKg ? `, ${String(e.weightKg).replace('.', ',')} kg` : ''}{e.restSec ? `, repos ${e.restSec} s` : ''}</T></View>
          </View>))}
      </View>
      <View style={{ gap: 8, marginTop: 18 }}>
        <Button title="Démarrer la séance" onPress={() => navigation.navigate('Séance', { plan: w.exercises, title: w.title })} />
        <Button variant="secondary" title="Garder dans mes séances" onPress={() => { setPrograms((p) => [...p, { id: uid(), name: w.title, exercises: w.exercises }]); hSuccess(); say('Séance enregistrée.', 'ok'); }} />
        <Button variant="plain" loading={busy} title="Une autre proposition" onPress={go} />
        <Button variant="plain" title="Changer mes choix" onPress={() => setW(null)} />
        {err ? <T color={c.bad}>{err}</T> : null}
      </View>
    </ScrollView>);
  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }} keyboardShouldPersistTaps="handled">
      <View accessible={false} style={{ marginHorizontal: -16, marginBottom: 18 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 44 }}><BodyMap side="face" state={state} width={84} /><BodyMap side="dos" state={state} width={84} /></View>
        <Shelf />
      </View>
      <SectionHead title="Que veux-tu travailler ?" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{ZONES.map(([l], i) => <Chip key={l} label={l} on={zone === i} onPress={() => setZone(i)} />)}</View>
      <SectionHead title="Avec quoi ?" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{PLACES.map(([l], i) => <Chip key={l} label={l} on={place === i} onPress={() => setPlace(i)} />)}</View>
      <SectionHead title="Combien de temps ?" />
      <View style={{ flexDirection: 'row' }}><Stepper big value={min} step={5} min={15} max={120} format={(v) => `${v} min`} onChange={setMin} /></View>
      <View style={{ marginTop: 16 }}><Input value={note} onChangeText={setNote} placeholder="Une précision (facultatif)" /></View>
      <Button title={busy ? 'Olos prépare ta séance' : 'Préparer ma séance'} loading={busy} onPress={go} style={{ marginTop: 14 }} />
      {err ? <T color={c.bad}>{err}</T> : null}
    </ScrollView>);
}
