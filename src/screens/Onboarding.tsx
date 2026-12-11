import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useStore } from '../store';
import { useOrb } from '../orb/OrbContext';
import { dailyTargets } from '../lib/nutrition';
import { setApiKey } from '../services/secrets';
import { ensurePermission } from '../services/notify';
import { Btn, Card, Chip, H, Input, T, c, s } from '../ui';

const ACT = [['Sédentaire (études, peu de marche)', 1.35], ['Modéré (marche + sport 3x/sem.)', 1.5], ['Actif (job physique ou sport 5x/sem.)', 1.65]] as const;
/** Onboarding guidé en 6 écrans animés : accueil, profil, objectif, rythme, activité, clé IA + notifications. */
export default function Onboarding() {
  const { profile, setProfile, settings, setSettings } = useStore();
  const { setRoute, say } = useOrb();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ age: String(profile.age), weightKg: String(profile.weightKg), heightCm: String(profile.heightCm), targetKg: String(profile.targetKg) });
  const [gain, setGain] = useState(profile.gainKgPerWeek), [act, setAct] = useState(profile.activity), [key, setKey] = useState('');
  useEffect(() => { setRoute('Onboarding'); }, []);
  const p = { ...profile, age: +f.age || profile.age, weightKg: +f.weightKg || profile.weightKg, heightCm: +f.heightCm || profile.heightCm, targetKg: +f.targetKg || profile.targetKg, gainKgPerWeek: gain, activity: act };
  const done = async () => {
    setProfile(p); if (key.trim()) await setApiKey(key); await ensurePermission();
    setSettings({ ...settings, onboarded: true }); setRoute('Accueil'); say(`C'est parti. Objectif du jour : ${dailyTargets(p).kcal} kcal.`, 'ok');
  };
  const next = () => setStep((n) => n + 1);
  const F = (k: keyof typeof f, l: string) => <View key={k}><T mute>{l}</T><Input keyboardType="decimal-pad" value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} /></View>;
  const screens = [
    <><H>Bienvenue sur Holmos</H><T>Je suis Olos. Je suis ton coach : je compte, je relance, et je ne lâche rien. On règle quelques points ?</T></>,
    <><H>Toi</H>{F('age', 'Âge')}{F('weightKg', 'Poids (kg)')}{F('heightCm', 'Taille (cm)')}</>,
    <><H>Ton objectif</H>{F('targetKg', 'Poids visé (kg)')}<T mute>Prise de masse : tu pourras le modifier à tout moment.</T></>,
    <><H>Ton rythme</H><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{[0.25, 0.5, 0.75].map((g) => <Chip key={g} label={`+${g} kg/sem.`} on={gain === g} onPress={() => setGain(g)} />)}</View><T mute>0,5 kg/semaine ≈ +400 à 550 kcal/jour : le bon équilibre muscle / gras.</T></>,
    <><H>Ton activité (hors sport)</H>{ACT.map(([l, v]) => <Chip key={v} label={l} on={act === v} onPress={() => setAct(v)} />)}<T bold>Objectif calculé : {dailyTargets(p).kcal} kcal/jour</T><T mute>P{dailyTargets(p).protein} · G{dailyTargets(p).carbs} · L{dailyTargets(p).fat}</T></>,
    <><H>Dernière étape</H><T mute>Clé API Claude pour l'analyse photo (optionnel, modifiable dans Profil). Elle reste sur ton téléphone.</T><Input placeholder="sk-ant-..." secureTextEntry autoCapitalize="none" value={key} onChangeText={setKey} /><T mute>On te demandera aussi l'autorisation des notifications.</T></>,
  ];
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, zIndex: 50, paddingTop: 80 }]}>
      <ScrollView style={s.screen}>
        <Animated.View key={step} entering={FadeInRight.duration(350)} exiting={FadeOutLeft.duration(200)}><Card glow>{screens[step]}</Card></Animated.View>
        <T mute>Étape {step + 1} / {screens.length}</T>
        <Btn title={step === screens.length - 1 ? 'Commencer' : 'Continuer'} onPress={step === screens.length - 1 ? done : next} />
        {step > 0 && <Btn ghost title="Retour" onPress={() => setStep(step - 1)} />}
      </ScrollView>
    </View>
  );
}
