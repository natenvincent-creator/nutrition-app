import React, { useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { LIFTS } from '../data/exercises';
import { e1rm, restFor, today, workoutKcal } from '../lib/nutrition';
import { useStore } from '../store';
import { useOrb } from '../orb/OrbContext';
import { cancel, inSeconds } from '../services/notify';
import { hSuccess, hTap, hWarn } from '../haptics';
import { play } from '../orb/sounds';
import { Btn, Card, Chip, H, Input, T, c, s } from '../ui';
import { ExerciseLog, ProgramExercise } from '../types';

const MUSIC: { id: 'spotify' | 'apple' | 'youtube'; name: string; url: string }[] = [{ id: 'spotify', name: 'Spotify', url: 'spotify://' }, { id: 'apple', name: 'Apple Musique', url: 'music://' }, { id: 'youtube', name: 'YouTube Musique', url: 'youtubemusic://' }];

/** Séance guidée : exercice par exercice, charge préremplie + conseil de progression, minuteur de repos intelligent (notification en arrière-plan). */
export default function Seance({ route, navigation }: any) {
  const { programs, sessions, addSession, profile, settings, setSettings } = useStore();
  const { say } = useOrb();
  const prog = programs.find((p) => p.id === route.params?.programId);
  const [plan, setPlan] = useState<ProgramExercise[]>(route.params?.plan ?? prog?.exercises ?? []);
  const [idx, setIdx] = useState(0);
  const [logs, setLogs] = useState<ExerciseLog[]>([]);
  const [kg, setKg] = useState(''), [reps, setReps] = useState('');
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const notif = useRef<string | null>(null);
  const start = useRef(Date.now());
  const [pick, setPick] = useState('');
  const cur = plan[idx];

  const history = (id: string) => sessions.slice().reverse().find((x) => x.exercises.some((e) => e.exerciseId === id))?.exercises.find((e) => e.exerciseId === id);
  useEffect(() => {
    if (!cur) return;
    const h = history(cur.exerciseId), last = h?.sets[h.sets.length - 1];
    const done = logs.find((l) => l.exerciseId === cur.exerciseId)?.sets.length ?? 0;
    const allHit = h && h.sets.length >= cur.sets && h.sets.every((t) => t.reps >= cur.reps);
    const w = last ? (allHit ? last.weightKg + 2.5 : last.weightKg) : cur.weightKg ?? 0;
    setKg(String(w)); setReps(String(cur.reps));
    if (!done) say(allHit ? `${cur.name} : tout passé la dernière fois, essaie ${w} kg.` : `${cur.name} : ${cur.sets} × ${cur.reps}.`, 'tap');
  }, [idx, plan.length]);
  useEffect(() => {
    if (!restEnd) return;
    const t = setInterval(() => {
      const l = Math.ceil((restEnd - Date.now()) / 1000);
      if (l <= 0) { setRestEnd(null); setLeft(0); hSuccess(); play('ok'); say('Repos terminé. Série suivante.', 'ok'); } else setLeft(l);
    }, 500);
    return () => clearInterval(t);
  }, [restEnd]);

  const doneSets = cur ? logs.find((l) => l.exerciseId === cur.exerciseId)?.sets.length ?? 0 : 0;
  const logSet = () => {
    if (!cur) return;
    const set = { reps: +reps || 0, weightKg: +kg || 0 };
    setLogs((p) => p.some((l) => l.exerciseId === cur.exerciseId) ? p.map((l) => (l.exerciseId === cur.exerciseId ? { ...l, sets: [...l.sets, set] } : l)) : [...p, { exerciseId: cur.exerciseId, name: cur.name, sets: [set] }]);
    hTap();
    const prevBest = Math.max(0, ...sessions.flatMap((x) => x.exercises.filter((e) => e.exerciseId === cur.exerciseId).flatMap((e) => e.sets.map((t) => e1rm(t.weightKg, t.reps)))));
    if (e1rm(set.weightKg, set.reps) > prevBest && prevBest > 0) { hSuccess(); say('Nouveau record sur cet exercice !', 'ok'); }
    const rest = cur.restSec ?? restFor(set.reps);
    cancel(notif.current); inSeconds('Holmos', 'Repos terminé, série suivante.', rest).then((id) => (notif.current = id));
    setRestEnd(Date.now() + rest * 1000); setLeft(rest);
    if (doneSets + 1 >= cur.sets && idx < plan.length - 1) setTimeout(() => setIdx(idx + 1), 400);
  };
  const finish = () => {
    cancel(notif.current);
    const minutes = Math.max(1, Math.round((Date.now() - start.current) / 60000));
    addSession({ date: today(), title: route.params?.title ?? prog?.name ?? 'Séance libre', minutes, kcal: workoutKcal(5, profile.weightKg, minutes), exercises: logs });
    hSuccess(); play('ok'); say(`Séance terminée : ${minutes} min. Repose-toi bien, mange bien.`, 'ok'); navigation.navigate('Sport');
  };
  const addLift = (id: string) => { const l = LIFTS.find((x) => x.id === id)!; setPlan((p) => [...p, { exerciseId: l.id, name: l.name, sets: 3, reps: 8 }]); setPick(''); };
  const adj = (d: number) => { setRestEnd((e) => (e ? e + d * 1000 : e)); hTap(); };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }}>
      <Card glow>
        {cur ? (<>
          <T mute>Exercice {idx + 1} / {plan.length}</T>
          <H>{cur.name}</H>
          <T>Série {Math.min(doneSets + 1, cur.sets)} / {cur.sets} · objectif {cur.reps} reps</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><T mute>Charge (kg)</T><Input keyboardType="decimal-pad" value={kg} onChangeText={setKg} /></View>
            <View style={{ flex: 1 }}><T mute>Reps</T><Input keyboardType="numeric" value={reps} onChangeText={setReps} /></View>
          </View>
          <Btn title="Série faite" onPress={logSet} />
          {logs.find((l) => l.exerciseId === cur.exerciseId)?.sets.map((t, i) => <T key={i} mute>Série {i + 1} : {t.weightKg} kg × {t.reps}</T>)}
        </>) : <T mute>Ajoute un exercice pour commencer.</T>}
      </Card>
      {restEnd && (
        <Card glow>
          <H>Repos</H>
          <T bold size={40}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</T>
          <View style={{ flexDirection: 'row' }}><Chip label="−15 s" onPress={() => adj(-15)} /><Chip label="+15 s" onPress={() => adj(15)} /><Chip label="Passer" onPress={() => { setRestEnd(null); cancel(notif.current); }} /></View>
        </Card>)}
      <Card>
        <H>Musique</H>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {MUSIC.map((m) => <Chip key={m.id} label={m.name} on={settings.music === m.id} onPress={() => { setSettings((x) => ({ ...x, music: m.id })); }} />)}
        </View>
        {settings.music && <Btn small ghost title={`Ouvrir ${MUSIC.find((m) => m.id === settings.music)!.name}`} onPress={() => Linking.openURL(MUSIC.find((m) => m.id === settings.music)!.url).catch(() => hWarn())} />}
        <T mute size={12}>Choisis ton service une fois pour toutes. Le lancement se fait dans ton appli ; le contrôle lecture / pause directement ici demande un build natif (voir docs/MUSIQUE.md).</T>
      </Card>
      <Card>
        <H>Exercices</H>
        {plan.map((p, i) => <View key={i} style={s.row}><T mute={i !== idx} bold={i === idx}>{p.name} · {p.sets}×{p.reps}</T><Chip label="Aller" onPress={() => setIdx(i)} /></View>)}
        <Input placeholder="Ajouter un exercice (rechercher)" value={pick} onChangeText={setPick} />
        {pick.length > 1 && LIFTS.filter((l) => l.name.toLowerCase().includes(pick.toLowerCase())).slice(0, 5).map((l) => <View key={l.id} style={s.row}><T>{l.name}</T><Chip label="Ajouter" onPress={() => addLift(l.id)} /></View>)}
      </Card>
      <Btn title="Terminer la séance" onPress={finish} />
      <Btn ghost title="Abandonner" onPress={() => { cancel(notif.current); navigation.navigate('Sport'); }} />
    </ScrollView>
  );
}
