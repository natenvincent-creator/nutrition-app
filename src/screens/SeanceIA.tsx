import React, { useState } from 'react';
import { View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore, uid } from '../store';
import { generateWorkout, GeneratedWorkout } from '../services/olos';
import { hSuccess } from '../haptics';
import { useOrbActions } from '../orb/OrbContext';
import { Btn, Card, Chip, H, Input, T, c, s } from '../ui';

const IDEAS = ['Push 45 min', 'Pull 60 min', 'Jambes 60 min', 'Jambes sans matériel', 'Haut du corps 45 min', 'Full body 30 min'];

/** « push 45 min » -> Olos compose exercices, séries, repos et calories estimées ; on démarre ou on garde comme programme. */
export default function SeanceIA({ navigation }: any) {
  const { profile, sessions, setPrograms } = useStore();
  const { say } = useOrbActions();
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const [w, setW] = useState<GeneratedWorkout | null>(null);
  const go = async (text = q) => {
    if (!text.trim()) return; setQ(text); setBusy(true); setErr(''); setW(null);
    try {
      const recent = sessions.slice(-3).map((x) => x.title).join(', ');
      setW(await generateWorkout(text, profile.weightKg, profile.about?.level, recent || undefined)); say('Séance prête. On y va ?', 'ok');
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }} keyboardShouldPersistTaps="handled">
      <Card glow>
        <H>Quelle séance ?</H>
        <Input value={q} onChangeText={setQ} placeholder="Ex. push 45 min, ou jambes sans matériel" returnKeyType="go" onSubmitEditing={() => go()} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{IDEAS.map((i) => <Chip key={i} label={i} onPress={() => go(i)} />)}</View>
        <Btn title={busy ? 'Olos compose...' : 'Générer'} onPress={() => go()} />
        {err ? <T color={c.bad}>{err}</T> : null}
      </Card>
      {w && (
        <Card>
          <H>{w.title}</H>
          <T mute>{w.minutes} min · ≈ {w.kcal} kcal brûlées · {w.exercises.length} exercices</T>
          {w.exercises.map((e, i) => <View key={i} style={s.row}><T>{e.name}</T><T mute>{e.sets}×{e.reps}{e.weightKg ? ` · ${e.weightKg} kg` : ''}{e.restSec ? ` · ${e.restSec}s` : ''}</T></View>)}
          {w.note ? <T mute size={12}>{w.note}</T> : null}
          <Btn title="Démarrer la séance" onPress={() => navigation.navigate('Séance', { plan: w.exercises, title: w.title })} />
          <Btn ghost title="Garder comme programme" onPress={() => { setPrograms((p) => [...p, { id: uid(), name: w.title, exercises: w.exercises }]); hSuccess(); say('Programme enregistré.', 'ok'); }} />
          <Btn ghost title="Autre proposition" onPress={() => go()} />
        </Card>)}
    </ScrollView>
  );
}
