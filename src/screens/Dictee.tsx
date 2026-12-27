import { doneText } from '../data/holds';
import { PAGE_END } from '../lib/pageEnd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { dictationAvailable, parseMeal, parseWorkout, startDictation, stopDictation, VoiceMealItem, VoiceWorkout } from '../services/voice';
import { EXERCISES } from '../data/exercises';
import { entryFor, scale, slotForHour, today, workoutKcal } from '../lib/nutrition';
import { useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { hSuccess, hTap } from '../haptics';
import { Btn, Card, Chip, H, Input, T, c, s } from '../ui';
import { Food } from '../types';

/** Dictée : tu parles (ou tu écris), l'IA structure le repas ou la séance, tu valides, ça remplit le journal. */
export default function Dictee({ route, navigation }: any) {
  const [mode, setMode] = useState<'repas' | 'seance'>(route.params?.mode ?? 'repas');
  const { addMeal, meals, slots, addSession, addWorkout, profile } = useStore();
  const { say, absorb } = useOrbActions();
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [rec, setRec] = useState(false), [err, setErr] = useState('');
  const [meal, setMeal] = useState<VoiceMealItem[] | null>(null);
  const [wk, setWk] = useState<VoiceWorkout | null>(null);
  useEffect(() => { if (route.params?.mode) setMode(route.params.mode); setMeal(null); setWk(null); }, [route.params?.mode]);
  useEffect(() => () => stopDictation(), []);
  const textRef = useRef(''); textRef.current = text;
  // Repas fréquents : un appui et c'est noté (même quantités que la dernière fois).
  const frequent = useMemo(() => {
    const by = new Map<string, { n: number; last: typeof meals[number] }>();
    meals.forEach((m) => { const b = by.get(m.name); by.set(m.name, { n: (b?.n ?? 0) + 1, last: m }); });
    return [...by.values()].sort((a, b) => b.n - a.n).slice(0, 8).map((x) => x.last);
  }, [meals]);
  const reAdd = (m: typeof meals[number]) => { const { id, ...rest } = m; addMeal({ ...rest, date: route.params?.date ?? today(), meal: route.params?.meal ?? slotForHour(slots) }); hSuccess(); absorb(); say(`${m.name} ajouté.`, 'ok'); };
  const mic = async () => {
    hTap();
    if (rec) { stopDictation(); setRec(false); return; }
    const ok = await startDictation((t) => setText(t), () => { setRec(false); if (textRef.current.trim()) setTimeout(() => analyseRef.current(), 150); });
    if (ok) setRec(true); else setErr("Dictée native indisponible ici (Expo Go) : utilise le micro du clavier.");
  };
  const analyse = async () => {
    if (!text.trim()) return; setBusy(true); setErr(''); setMeal(null); setWk(null);
    try { if (mode === 'repas') setMeal(await parseMeal(text)); else setWk(await parseWorkout(text)); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  const analyseRef = useRef<() => void>(() => {}); analyseRef.current = analyse;
  const commitMeal = () => {
    const slot = route.params?.meal ?? slotForHour(slots);
    meal?.filter((i) => i.food).forEach((i) => addMeal(entryFor(i.food as Food, i.grams, slot, route.params?.date)));
    hSuccess(); absorb(); say('Repas noté. Les anneaux se remplissent.', 'ok'); navigation.navigate('Accueil');
  };
  const commitWorkout = () => {
    if (!wk) return;
    if (wk.kind === 'activity') { const ex = EXERCISES.find((e) => e.id === wk.activityId); const kcal = workoutKcal(ex?.met ?? 5, profile.weightKg, wk.minutes); addWorkout({ date: today(), exerciseId: ex?.id ?? 'custom', name: ex?.name ?? wk.activityName ?? wk.title, minutes: wk.minutes, kcal }); }
    else addSession({ date: today(), title: wk.title, minutes: wk.minutes, kcal: workoutKcal(5, profile.weightKg, wk.minutes), exercises: wk.exercises });
    hSuccess(); say('Séance enregistrée.', 'ok'); navigation.navigate('Sport');
  };
  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row' }}><Chip label="Repas" on={mode === 'repas'} onPress={() => setMode('repas')} /><Chip label="Séance" on={mode === 'seance'} onPress={() => setMode('seance')} /></View>
      <Card glow>
        <H>{mode === 'repas' ? 'Décris ton repas' : 'Décris ta séance'}</H>
        <Input multiline blurOnSubmit returnKeyType="go" onSubmitEditing={analyse} style={{ minHeight: 90 }} value={text} onChangeText={setText} placeholder={mode === 'repas' ? "Ex. 200 g de riz, un blanc de poulet et une banane" : "Ex. 1 h de muscu : développé couché 4 séries de 8 à 70 kg, tractions 3x10"} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Btn title={rec ? 'Arrêter la dictée' : 'Dicter'} ghost onPress={mic} />
        </View>
        {!dictationAvailable() && <T mute size={12}>Dictée native disponible dans le build de développement ; ici, utilise le micro du clavier.</T>}
        <Btn title={busy ? 'Analyse...' : 'Analyser'} onPress={analyse} />
        {err ? <T color={c.bad}>{err}</T> : null}
      </Card>
      {mode === 'repas' && !meal && frequent.length > 0 && (<Card>
        <H>Tes repas habituels</H>
        <T mute size={12}>Un appui pour l'ajouter tel quel.</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>{frequent.map((m) => <Chip key={m.id} label={`${m.name}, ${Math.round(m.kcal)} kcal`} onPress={() => reAdd(m)} />)}</View>
      </Card>)}
      {meal && (<Card>
        <H>Repas détecté</H>
        {meal.map((i, k) => <View key={k} style={s.row}><T color={i.food ? c.text : c.warn}>{i.food ? i.food.name : `${i.name} (introuvable, ignoré)`}</T><View style={{ flexDirection: 'row' }}><T mute>{i.grams} g  </T><T bold>{i.food ? Math.round(scale(i.food, i.grams).kcal) : 0} kcal</T></View></View>)}
        {!meal.length && <T mute>Aucun aliment compris.</T>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{meal.map((i, k) => <Chip key={k} label={`${i.name} −`} onPress={() => setMeal(meal.filter((_, j) => j !== k))} />)}</View>
        <Btn title="Valider" onPress={commitMeal} />
      </Card>)}
      {wk && (<Card>
        <H>{wk.title}</H><T mute>{wk.kind === 'activity' ? `${wk.activityName}, ${wk.minutes} min` : `Musculation, ${wk.minutes} min`}</T>
        {wk.exercises.map((e, k) => <T key={k}>{e.name} : {e.sets.map(doneText).join(', ')}</T>)}
        <Btn title="Valider" onPress={commitWorkout} />
      </Card>)}
    </ScrollView>
  );
}
