import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import Animated, { Easing, FadeIn, FadeInRight, FadeOutLeft, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { useOrb } from '../orb/OrbContext';
import { OlosArt } from '../orb/OlosArt';
import { Backdrop } from '../Backdrop';
import { Ring } from '../Ring';
import { dailyTargets } from '../lib/nutrition';
import { setApiKey } from '../services/secrets';
import { ensurePermission } from '../services/notify';
import { DIETS, SPORTS } from '../data/sports';
import { hTap } from '../haptics';
import { About, Sex } from '../types';
import { Btn, Chip, Input, Label, T, c, font } from '../ui';

const ACT = [['Assis la plupart du temps', 'Études, bureau, peu de marche', 1.35], ['Souvent debout', 'Marche, déplacements, job actif', 1.5], ['Métier physique', 'Chantier, manutention, sport pro', 1.65]] as const;
const MORPHO = [['ecto', 'Fin', 'Tu as du mal à prendre du poids'], ['meso', 'Athlétique', 'Tu prends du muscle assez facilement'], ['endo', 'Robuste', 'Tu prends vite, muscle comme gras']] as const;
const WHY = ['Prendre du muscle', 'Être plus fort', 'Mieux performer en sport', 'Me sentir mieux'];

/** Halo d'aurore qui dérive lentement derrière l'onboarding. */
function Aurora() {
  const { width: W, height: H } = useWindowDimensions();
  const t = useSharedValue(0);
  useEffect(() => { t.value = withRepeat(withTiming(1, { duration: 14000, easing: Easing.linear }), -1, false); }, []);
  const x1 = useDerivedValue(() => W * (0.3 + 0.25 * Math.sin(t.value * 2 * Math.PI))), y1 = useDerivedValue(() => H * (0.18 + 0.06 * Math.cos(t.value * 2 * Math.PI)));
  const x2 = useDerivedValue(() => W * (0.75 - 0.2 * Math.sin(t.value * 2 * Math.PI + 1))), y2 = useDerivedValue(() => H * (0.32 + 0.08 * Math.sin(t.value * 4 * Math.PI)));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><Canvas style={StyleSheet.absoluteFill}>
      <Circle cx={x1} cy={y1} r={W * 0.38} color="#7C3AED" opacity={0.35}><BlurMask blur={70} style="normal" /></Circle>
      <Circle cx={x2} cy={y2} r={W * 0.3} color="#22D3EE" opacity={0.12}><BlurMask blur={70} style="normal" /></Circle>
    </Canvas></View>);
}

/** Carte d'option sélectionnable (titre + précision). */
function Option({ title, sub, on, onPress }: { title: string; sub?: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { hTap(); onPress(); }} style={[st.opt, on && st.optOn]}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{title}</Text>
        {sub ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      <View style={[st.dot, on && { backgroundColor: c.accentSoft, borderColor: c.accentSoft }]} />
    </Pressable>);
}

/**
 * Onboarding premium : décor d'aurore, Olos qui accompagne chaque question, transitions.
 * Questions plus poussées (corpulence, sports, niveau, habitudes) pour qu'Olos personnalise ses messages.
 */
export default function Onboarding() {
  const { profile, setProfile, settings, setSettings } = useStore();
  const { setRoute, say, energize } = useOrb();
  const ins = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ age: String(profile.age), weightKg: String(profile.weightKg), heightCm: String(profile.heightCm), targetKg: String(profile.targetKg) });
  const [sex, setSex] = useState<Sex>(profile.sex);
  const [gain, setGain] = useState(profile.gainKgPerWeek), [act, setAct] = useState(profile.activity), [key, setKey] = useState('');
  const [ab, setAb] = useState<About>({ sports: [], diet: [], mealsPerDay: 4, sleepH: 8, sessionsPerWeek: 3, ...profile.about });
  const flash = useSharedValue(0);
  useEffect(() => { setRoute('Onboarding'); }, []);
  useEffect(() => { flash.value = withSequence(withTiming(1, { duration: 160 }), withTiming(0, { duration: 700 })); }, [step]);
  const p = { ...profile, sex, age: +f.age || profile.age, weightKg: +f.weightKg || profile.weightKg, heightCm: +f.heightCm || profile.heightCm, targetKg: +f.targetKg || profile.targetKg, gainKgPerWeek: gain, activity: act, about: { ...ab, name: ab.name?.trim() || undefined } };
  const tg = dailyTargets(p);
  const toggle = (k: 'sports' | 'diet', v: string) => setAb((a) => ({ ...a, [k]: a[k]?.includes(v) ? a[k]!.filter((x) => x !== v) : [...(a[k] ?? []), v] }));
  const done = async () => {
    setProfile(p);
    setSettings({ ...settings, onboarded: true }); setRoute('Accueil'); energize();
    try { if (key.trim()) await setApiKey(key); } catch { /* clé modifiable dans Profil */ }
    ensurePermission().catch(() => {});
    say(`${p.about.name ? `C'est parti, ${p.about.name}. ` : 'C’est parti. '}Objectif du jour : ${tg.kcal} kcal.`, 'ok');
  };
  const F = (k: keyof typeof f, l: string, unit: string) => (
    <View key={k} style={{ flex: 1 }}><Label>{l}</Label>
      <View><Input keyboardType="decimal-pad" value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} /><Text style={st.unit}>{unit}</Text></View>
    </View>);
  const name = ab.name?.trim();

  const steps: { olos: string; title: string; body: React.ReactNode; ok?: boolean }[] = [
    { olos: 'Salut. Moi c’est Olos.', title: 'Ton coach, ton énergie', body: <T mute>Je compte, je relance, je t’accompagne à chaque repas et chaque séance. Quelques questions pour te connaître, ça prend deux minutes.</T> },
    { olos: 'Comment je t’appelle ?', title: 'Ton prénom', body: <Input placeholder="Prénom" autoCapitalize="words" value={ab.name ?? ''} onChangeText={(v) => setAb({ ...ab, name: v })} /> },
    { olos: name ? `Enchanté, ${name}.` : 'Enchanté.', title: 'Toi', body: (<>
      <Label>Sexe</Label>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>{([['male', 'Homme'], ['female', 'Femme']] as const).map(([v, l]) => <View key={v} style={{ flex: 1 }}><Option title={l} on={sex === v} onPress={() => setSex(v)} /></View>)}</View>
      <View style={{ flexDirection: 'row', gap: 10 }}>{F('age', 'Âge', 'ans')}{F('heightCm', 'Taille', 'cm')}{F('weightKg', 'Poids', 'kg')}</View>
    </>) },
    { olos: 'Chaque corps réagit à sa façon.', title: 'Ta corpulence', body: <>{MORPHO.map(([v, t, d]) => <Option key={v} title={t} sub={d} on={ab.morpho === v} onPress={() => setAb({ ...ab, morpho: v })} />)}</> },
    { olos: 'Et en dehors du sport ?', title: 'Ton quotidien', body: <>{ACT.map(([t, d, v]) => <Option key={v} title={t} sub={d} on={act === v} onPress={() => setAct(v)} />)}</> },
    { olos: 'Là, je mets mon bandana.', title: 'Tes sports', body: (<>
      <Label>Ce que tu pratiques</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{SPORTS.map((x) => <Chip key={x.id} label={x.label} on={ab.sports?.includes(x.id)} onPress={() => toggle('sports', x.id)} />)}</View>
      <Label>Séances par semaine</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{[1, 2, 3, 4, 5, 6, 7].map((n) => <Chip key={n} label={`${n}`} on={ab.sessionsPerWeek === n} onPress={() => setAb({ ...ab, sessionsPerWeek: n })} />)}</View>
      <Label>Niveau en musculation</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{([['debutant', 'Débutant'], ['intermediaire', 'Intermédiaire'], ['confirme', 'Confirmé']] as const).map(([v, l]) => <Chip key={v} label={l} on={ab.level === v} onPress={() => setAb({ ...ab, level: v })} />)}</View>
    </>) },
    { olos: 'On vise où ?', title: 'Ton objectif', body: (<>
      <View style={{ flexDirection: 'row', gap: 10 }}>{F('targetKg', 'Poids visé', 'kg')}<View style={{ flex: 1 }} /></View>
      <Label>Rythme</Label>
      {([[0.25, 'Doux', '+0,25 kg/sem. · le plus sec'], [0.5, 'Modéré', '+0,5 kg/sem. · le bon équilibre'], [0.75, 'Rapide', '+0,75 kg/sem. · plus de gras']] as const).map(([g, t, d]) => <Option key={g} title={t} sub={d} on={gain === g} onPress={() => setGain(g)} />)}
      <Label>Ta motivation</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{WHY.map((w) => <Chip key={w} label={w} on={ab.why === w} onPress={() => setAb({ ...ab, why: w })} />)}</View>
    </>) },
    { olos: 'Tes habitudes m’aident à bien te relancer.', title: 'Ton rythme de vie', body: (<>
      <Label>Repas par jour</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{[2, 3, 4, 5, 6].map((n) => <Chip key={n} label={`${n}`} on={ab.mealsPerDay === n} onPress={() => setAb({ ...ab, mealsPerDay: n })} />)}</View>
      <Label>Sommeil par nuit</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{[6, 7, 8, 9].map((n) => <Chip key={n} label={n === 6 ? '6 h ou moins' : n === 9 ? '9 h et plus' : `${n} h`} on={ab.sleepH === n} onPress={() => setAb({ ...ab, sleepH: n })} />)}</View>
      <Label>Alimentation</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{DIETS.map((d) => <Chip key={d} label={d} on={ab.diet?.includes(d)} onPress={() => toggle('diet', d)} />)}</View>
      <Label>Tu as déjà compté tes calories ?</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><Chip label="Oui" on={ab.trackedBefore === true} onPress={() => setAb({ ...ab, trackedBefore: true })} /><Chip label="Jamais" on={ab.trackedBefore === false} onPress={() => setAb({ ...ab, trackedBefore: false })} /></View>
    </>) },
    { olos: name ? `Tout est prêt, ${name}.` : 'Tout est prêt.', title: 'Ton plan', ok: true, body: (<>
      <View style={{ alignItems: 'center', marginVertical: 6 }}>
        <Ring size={150} stroke={12} color={c.accent} value={tg.kcal} target={tg.kcal} label={`${tg.kcal}`} sub="kcal par jour" />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginVertical: 8 }}>
        {[['Protéines', tg.protein, c.p], ['Glucides', tg.carbs, c.g], ['Lipides', tg.fat, c.l]].map(([l, v, col]) => (
          <View key={l as string} style={{ alignItems: 'center' }}><Text style={{ color: col as string, fontFamily: font.bold, fontSize: 18 }}>{v as number} g</Text><T mute size={12}>{l}</T></View>))}
      </View>
      <Label>Clé API Claude (optionnel)</Label>
      <Input placeholder="sk-ant-..." secureTextEntry autoCapitalize="none" value={key} onChangeText={setKey} />
      <T mute size={12}>Pour l'analyse photo. Elle reste sur ton téléphone, modifiable dans Profil. On te demandera aussi l'autorisation des notifications.</T>
    </>) },
  ];
  const cur = steps[step], last = step === steps.length - 1;
  const bar = useAnimatedStyle(() => ({}));
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50, backgroundColor: c.bg }]}>
      <Backdrop intensity={1.2} />
      <Aurora />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, paddingTop: ins.top + 14 }}>
        <View style={st.progress}>
          {steps.map((_, i) => <View key={i} style={[st.seg, i <= step && { backgroundColor: c.accentSoft, shadowColor: c.accent, shadowOpacity: 0.9, shadowRadius: 6 }]} />)}
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginTop: 6 }}>
            <OlosArt size={step === 0 ? 170 : 118} bandana={step === 5} flash={flash} />
            <Animated.Text key={`o${step}`} entering={FadeIn.duration(420)} style={st.olos}>{cur.olos}</Animated.Text>
          </View>
          <Animated.View key={step} entering={FadeInRight.duration(380).easing(Easing.out(Easing.cubic))} exiting={FadeOutLeft.duration(180)} style={[st.card, bar]}>
            <Text style={st.title}>{cur.title}</Text>
            {cur.body}
          </Animated.View>
        </ScrollView>
        <View style={{ paddingHorizontal: 20, paddingBottom: ins.bottom + 14 }}>
          <Btn title={step === 0 ? 'Commencer' : last ? 'C’est parti' : 'Continuer'} onPress={last ? done : () => setStep(step + 1)} />
          {step > 0 && <Pressable onPress={() => setStep(step - 1)} style={{ alignItems: 'center', padding: 10 }}><T mute>Retour</T></Pressable>}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
const st = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 5, paddingHorizontal: 20, marginBottom: 6 },
  seg: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)' },
  olos: { color: c.text, fontFamily: font.semi, fontSize: 17, textAlign: 'center', marginTop: 4, marginBottom: 14, letterSpacing: -0.2 },
  card: { borderRadius: 24, padding: 18, backgroundColor: 'rgba(20,14,38,0.72)', borderWidth: 1, borderColor: 'rgba(167,139,250,0.25)', shadowColor: c.accent, shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } },
  title: { color: c.text, fontFamily: font.bold, fontSize: 24, letterSpacing: -0.5, marginBottom: 12 },
  opt: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.035)', marginBottom: 8 },
  optOn: { borderColor: c.accentSoft, backgroundColor: 'rgba(139,92,246,0.16)' },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', marginLeft: 10 },
  unit: { position: 'absolute', right: 12, top: 17, color: c.mute, fontFamily: font.medium, fontSize: 13 },
});
