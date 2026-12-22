import { EmptyState } from '../kit';
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { GROUPS, LIFTS } from '../data/exercises';
import { e1rm, parseSets, today, volume, workoutKcal } from '../lib/nutrition';
import { uid, useStore } from '../store';
import { hSuccess } from '../haptics';
import { useOrbActions } from '../orb/OrbContext';
import { Btn, Card, Chip, H, Input, T, c, s } from '../ui';
import { ExerciseLog, ProgramExercise } from '../types';
import { FluxRail } from '../flux';

type Tab = 'prog' | 'quick' | 'hist';

/** Hub Sport : programmes de l'utilisateur, saisie rapide post-séance, historique et records. Olos y porte son bandana. */
export default function Carnet({ navigation, route }: any) {
  const { profile, sessions, addSession, removeSession, programs, setPrograms } = useStore();
  const { say } = useOrbActions();
  const [tab, setTab] = useState<Tab>(route?.params?.tab ?? 'prog');
  React.useEffect(() => { if (route?.params?.tab) setTab(route.params.tab); }, [route?.params?.tab]);
  // Programme en création
  const [pname, setPname] = useState(''), [pq, setPq] = useState('');
  const [pex, setPex] = useState<ProgramExercise[]>([]);
  // Saisie rapide
  const [title, setTitle] = useState('Séance'), [minutes, setMinutes] = useState('60');
  const [logs, setLogs] = useState<ExerciseLog[]>([]);
  const [qq, setQq] = useState(''), [sel, setSel] = useState(''), [txt, setTxt] = useState('');
  const matches = (q: string) => (q.length > 1 ? LIFTS.filter((l) => l.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5) : []);
  const best = (id: string) => Math.max(0, ...sessions.flatMap((x) => x.exercises.filter((e) => e.exerciseId === id).flatMap((e) => e.sets.map((t) => e1rm(t.weightKg, t.reps)))));
  const savedProg = () => { if (!pname.trim() || !pex.length) return; setPrograms((p) => [...p, { id: uid(), name: pname.trim(), exercises: pex }]); setPname(''); setPex([]); };
  const addLog = () => {
    const l = LIFTS.find((x) => x.id === sel); const sets = parseSets(txt);
    if (!l || !sets.length) return;
    setLogs((p) => p.some((x) => x.exerciseId === l.id) ? p.map((x) => (x.exerciseId === l.id ? { ...x, sets: [...x.sets, ...sets] } : x)) : [...p, { exerciseId: l.id, name: l.name, sets }]);
    setTxt(''); setSel(''); setQq('');
  };
  const save = () => {
    if (!logs.length) return;
    const min = +minutes || 60;
    addSession({ date: today(), title, minutes: min, kcal: workoutKcal(5, profile.weightKg, min), exercises: logs });
    setLogs([]); hSuccess(); say('Séance enregistrée.', 'ok');
  };
  // Suggestion IA très discrète : un groupe musculaire délaissé, une seule ligne, non insistante.
  const hint = useMemo(() => {
    const last: Record<string, number> = {};
    sessions.forEach((x) => x.exercises.forEach((e) => { const g = LIFTS.find((l) => l.id === e.exerciseId)?.group; if (g) last[g] = Math.max(last[g] ?? 0, new Date(x.date).getTime()); }));
    if (!sessions.length) return null;
    const stale = GROUPS.map((g) => ({ g, d: Math.floor((Date.now() - (last[g] ?? 0)) / 864e5) })).filter((x) => x.d >= 8 && last[x.g]).sort((a, b) => b.d - a.d)[0];
    return stale ? `Pas de ${stale.g.toLowerCase()} depuis ${stale.d} jours.` : null;
  }, [sessions]);
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Chip label="Programmes" on={tab === 'prog'} onPress={() => setTab('prog')} />
        <Chip label="Saisie rapide" on={tab === 'quick'} onPress={() => setTab('quick')} />
        <Chip label="Historique" on={tab === 'hist'} onPress={() => setTab('hist')} />
        <Chip label="Dicter" onPress={() => navigation.navigate('Dictée', { mode: 'seance' })} />
        <Chip label="Cardio / sport" onPress={() => navigation.navigate('Cardio')} />
      </View>
      {tab === 'prog' && (<>
        <FluxRail>
        <Card glow hint="Lance une séance libre : je te guide et je gère les temps de repos."><H>Séance libre</H><T mute>Ajoute les exercices au fil de la séance.</T><Btn title="Démarrer une séance" onPress={() => navigation.navigate('Séance', {})} /></Card>
        {programs.map((p) => (
          <Card key={p.id}>
            <H>{p.name}</H><T mute>{p.exercises.map((e) => `${e.name} ${e.sets}×${e.reps}`).join(' · ')}</T>
            <Btn title="Démarrer" onPress={() => navigation.navigate('Séance', { programId: p.id })} />
            <Btn ghost small title="Supprimer" onPress={() => setPrograms((x) => x.filter((y) => y.id !== p.id))} />
          </Card>))}
        </FluxRail>
        <Card>
          <H>Nouveau programme</H>
          <Input placeholder="Nom (ex. Push, Haut du corps)" value={pname} onChangeText={setPname} />
          <Input placeholder="Chercher un exercice" value={pq} onChangeText={setPq} />
          {matches(pq).map((l) => <Pressable key={l.id} style={s.row} onPress={() => { setPex((p) => [...p, { exerciseId: l.id, name: l.name, sets: 3, reps: 8 }]); setPq(''); }}><T>{l.name}</T><T mute>{l.group}</T></Pressable>)}
          {pex.map((e, i) => (
            <View key={i} style={s.row}><T>{e.name}</T>
              <View style={{ flexDirection: 'row' }}>
                <Chip label={`${e.sets} séries`} onPress={() => setPex((p) => p.map((x, j) => (j === i ? { ...x, sets: x.sets >= 6 ? 1 : x.sets + 1 } : x)))} />
                <Chip label={`${e.reps} reps`} onPress={() => setPex((p) => p.map((x, j) => (j === i ? { ...x, reps: x.reps >= 15 ? 3 : x.reps + 1 } : x)))} />
              </View></View>))}
          <Btn title="Enregistrer le programme" onPress={savedProg} />
        </Card>
        {hint && <T mute size={12}>{hint}</T>}
      </>)}
      {tab === 'quick' && (
        <Card>
          <H>Saisie rapide</H>
          <Input value={title} onChangeText={setTitle} placeholder="Titre (ex. Push)" />
          <Input value={minutes} onChangeText={setMinutes} keyboardType="numeric" placeholder="Durée (min)" />
          <Input placeholder="Exercice" value={qq} onChangeText={(v) => { setQq(v); setSel(''); }} />
          {matches(qq).map((l) => <Pressable key={l.id} style={s.row} onPress={() => { setSel(l.id); setQq(l.name); }}><T color={sel === l.id ? c.accentSoft : c.text}>{l.name}</T></Pressable>)}
          <Input placeholder="Séries : 3x8@60 ou 60x8 62.5x6" autoCapitalize="none" value={txt} onChangeText={setTxt} />
          <Btn ghost title="Ajouter l'exercice" onPress={addLog} />
          {logs.map((l) => <T key={l.exerciseId}>{l.name} : {l.sets.map((t) => `${t.reps}×${t.weightKg}kg`).join(', ')}</T>)}
          <Btn title="Enregistrer la séance" onPress={save} />
        </Card>)}
      {tab === 'hist' && <FluxRail>{sessions.slice().reverse().map((x) => (
        <Pressable key={x.id} onLongPress={() => removeSession(x.id)}>
          <Card>
            <T bold>{x.title}</T><T mute size={12}>{new Date(x.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</T><T mute>{x.minutes} min · {x.kcal} kcal · volume {volume(x)} kg</T>
            {x.exercises.map((e) => <T key={e.exerciseId} mute size={12}>{e.name} : {e.sets.map((t) => `${t.weightKg}×${t.reps}`).join(' ')} · record 1RM est. {best(e.exerciseId)} kg</T>)}
          </Card>
        </Pressable>))}</FluxRail>}
      {tab === 'hist' && !sessions.length && <EmptyState icon="dumbbell" title="Aucune séance pour l'instant" body="Tes séances terminées apparaîtront ici avec tes records." action="Lancer une séance" onAction={() => navigation.navigate('Tabs', { screen: 'Sport' })} />}
      {tab === 'hist' && sessions.length > 0 && <T mute size={12}>Appui long sur une séance pour la supprimer.</T>}
    </ScrollView>
  );
}
