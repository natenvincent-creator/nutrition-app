import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView, KeyboardLift } from '../keyboard';
import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import Animated, { Easing, FadeIn, FadeInRight, FadeOutLeft, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { OlosArt } from '../orb/OlosArt';
import { Backdrop } from '../Backdrop';
import { Ring } from '../Ring';
import { bmr, dailyTargets, floored, kcalFloor, proteinPerKg, surplus, tdee } from '../lib/nutrition';
import { GoalKind, canLose, defaultRate, goalIssue, kindOf, kindOfRate, noLossReason, pacesFor, signedRate, targetFor } from '../lib/goal';
import { useSignedIn } from '../services/cloud';
import { setApiKey } from '../services/secrets';
import { ensurePermission } from '../services/notify';
import { DIETS, SPORTS } from '../data/sports';
import { hTap, hWarn } from '../haptics';
import { About, Sex } from '../types';
import { Btn, Chip, Input, Label, PressScale, T, c, font } from '../ui';
import { Icon } from '../icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SeamNumber } from '../serre';
import { HAS_BACKEND } from '../config';
import { Mannequin } from '../sport/Mannequin';

const ACT = [['Assis la plupart du temps', 'Études, bureau, peu de marche', 1.35], ['Souvent debout', 'Marche, déplacements, job actif', 1.5], ['Métier physique', 'Chantier, manutention, sport pro', 1.65]] as const;
const MORPHO = [['ecto', 'Fin', 'Tu as du mal à prendre du poids'], ['meso', 'Athlétique', 'Tu prends du muscle assez facilement'], ['endo', 'Robuste', 'Tu prends vite, muscle comme gras']] as const;
const fr = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const num = (v: string) => parseFloat(v.replace(',', '.'));
const GOALS: [GoalKind, string, string][] = [['loss', 'Perdre du poids', 'Moins de gras, en gardant ton muscle'], ['keep', 'Garder mon poids', 'Rester stable, progresser à l\'entraînement'], ['gain', 'Prendre du poids', 'Construire du muscle']];
const WHY = ['Prendre du muscle', 'Perdre du gras', 'Être plus fort', 'Mieux performer en sport', 'Me sentir mieux'];

/** Halo d'aurore qui dérive lentement derrière l'onboarding. */
function Aurora() {
  const { width: W, height: H } = useWindowDimensions();
  const t = useSharedValue(0);
  useEffect(() => { t.value = withRepeat(withTiming(1, { duration: 14000, easing: Easing.linear }), -1, false); }, []);
  const x1 = useDerivedValue(() => W * (0.3 + 0.25 * Math.sin(t.value * 2 * Math.PI))), y1 = useDerivedValue(() => H * (0.18 + 0.06 * Math.cos(t.value * 2 * Math.PI)));
  const x2 = useDerivedValue(() => W * (0.75 - 0.2 * Math.sin(t.value * 2 * Math.PI + 1))), y2 = useDerivedValue(() => H * (0.32 + 0.08 * Math.sin(t.value * 4 * Math.PI)));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><Canvas style={StyleSheet.absoluteFill}>
      <Circle cx={x1} cy={y1} r={W * 0.4} color="#7C52FF" opacity={0.3}><BlurMask blur={80} style="normal" /></Circle>
      <Circle cx={x2} cy={y2} r={W * 0.34} color="#0F5A44" opacity={0.4}><BlurMask blur={80} style="normal" /></Circle>
      <Circle cx={W * 0.9} cy={H * 0.85} r={W * 0.3} color="#E9A35E" opacity={0.08}><BlurMask blur={80} style="normal" /></Circle>
    </Canvas></View>);
}

/** Carte d'option sélectionnable : verre, halo violet et pastille cochée quand elle est choisie. */
function Option({ title, sub, on, onPress }: { title: string; sub?: string; on: boolean; onPress: () => void }) {
  return (
    <PressScale onPress={() => { hTap(); onPress(); }} style={[st.opt, on && st.optOn] as any}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: on ? '#fff' : c.text, fontFamily: font.display, fontSize: 17 }}>{title}</Text>
        {sub ? <Text style={{ color: on ? '#D9CFFF' : c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 3, lineHeight: 17 }}>{sub}</Text> : null}
      </View>
      <View style={[st.dot, on && st.dotOn]}>{on && <Icon name="check" size={13} color={c.ink} stroke={3} />}</View>
    </PressScale>);
}

/** Barre de progression en segments lumineux. */
function Segments({ n, at }: { n: number; at: number }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: n }).map((_, i) => <View key={i} style={[st.seg, i <= at && st.segOn, i === at && st.segNow]} />)}
    </View>);
}

/**
 * Onboarding premium : décor d'aurore, Olos qui accompagne chaque question, transitions.
 * Questions plus poussées (corpulence, sports, niveau, habitudes) pour qu'Olos personnalise ses messages.
 */
export default function Onboarding({ onAccount }: { onAccount?: (create: boolean) => void }) {
  const { profile, setProfile, settings, setSettings } = useStore();
  const { setRoute, say, energize } = useOrbActions();
  const signedIn = useSignedIn();
  const ins = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ age: String(profile.age), weightKg: String(profile.weightKg), heightCm: String(profile.heightCm), targetKg: String(profile.targetKg) });
  const [sex, setSex] = useState<Sex>(profile.sex);
  const [gain, setGain] = useState(profile.gainKgPerWeek), [act, setAct] = useState(profile.activity), [key, setKey] = useState('');
  const [mq, setMq] = useState<'h' | 'f' | null>(settings.mannequin ?? null);
  const [ab, setAb] = useState<About>({ sports: [], diet: [], mealsPerDay: 4, sleepH: 8, sessionsPerWeek: 3, ...profile.about });
  const [homeFull, setHomeFull] = useState(settings.homeFull ?? false);
  const flash = useSharedValue(0);
  useEffect(() => { setRoute('Onboarding'); }, []);
  useEffect(() => { flash.value = withSequence(withTiming(1, { duration: 160 }), withTiming(0, { duration: 700 })); }, [step]);
  const p = { ...profile, sex, age: Math.round(num(f.age)) || profile.age, weightKg: num(f.weightKg) || profile.weightKg, heightCm: num(f.heightCm) || profile.heightCm, targetKg: kindOfRate(gain) === 'keep' ? num(f.weightKg) || profile.weightKg : num(f.targetKg) || profile.targetKg, gainKgPerWeek: gain, activity: act, about: { ...ab, name: ab.name?.trim() || undefined } };
  const tg = dailyTargets(p), kind = kindOf(p), issue = goalIssue(p);
  const pickGoal = (k: GoalKind) => { if (k !== kind) { setGain(defaultRate(k, p.weightKg)); setF((x) => ({ ...x, targetKg: fr(targetFor(k, { ...p, targetKg: num(x.targetKg) || p.targetKg })) })); } };
  /** En arrivant sur l'objectif, le poids visé suit le poids qui vient d'être saisi. */
  const forward = () => {
    if (cur.title === 'Ton objectif' && issue) return hWarn();
    if (steps[step + 1].title === 'Ton objectif') {
      const k = kind === 'loss' && !canLose(p) ? 'keep' : kind;
      if (k !== kind) setGain(0); else if (!pacesFor(k, p.weightKg).some((x) => x.rate === gain)) setGain(defaultRate(k, p.weightKg));
      setF((x) => ({ ...x, targetKg: fr(targetFor(k, p)) }));
    }
    setStep(step + 1);
  };
  const toggle = (k: 'sports' | 'diet', v: string) => setAb((a) => ({ ...a, [k]: a[k]?.includes(v) ? a[k]!.filter((x) => x !== v) : [...(a[k] ?? []), v] }));
  const done = async (account?: 'create' | 'login') => {
    setProfile(p);
    setSettings({ ...settings, onboarded: true, homeFull, mannequin: mq ?? (sex === 'female' ? 'f' : 'h') }); setRoute('Accueil'); energize();
    try { if (key.trim()) await setApiKey(key); } catch { /* clé modifiable dans Profil */ }
    ensurePermission().catch(() => {});
    say(`${p.about.name ? `C'est parti, ${p.about.name}. ` : 'C’est parti. '}Objectif du jour : ${tg.kcal} kcal.`, 'ok');
    if (account) setTimeout(() => onAccount?.(account === 'create'), 400);
  };
  const F = (k: keyof typeof f, l: string, unit: string) => (
    <View key={k} style={{ flex: 1 }}><Label>{l}</Label>
      <View><Input keyboardType="decimal-pad" value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} /><Text style={st.unit}>{unit}</Text></View>
    </View>);
  const name = ab.name?.trim();

  const steps: { olos: string; title: string; body: React.ReactNode; ok?: boolean; bare?: boolean }[] = [
    { olos: 'Faisons connaissance. Comment je t’appelle ?', title: 'Ton prénom', body: <Input placeholder="Prénom" autoCapitalize="words" value={ab.name ?? ''} onChangeText={(v) => setAb({ ...ab, name: v })} /> },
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
    { olos: 'Je te montre chaque mouvement.', title: 'Mannequin des exercices', body: (<>
      <T mute>Chaque exercice est animé par un mannequin. Choisis le corps qui te ressemble ; le muscle travaillé s'allume.</T>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        {(['h', 'f'] as const).map((x) => {
          const on = (mq ?? (sex === 'female' ? 'f' : 'h')) === x;
          return (
            <Pressable key={x} onPress={() => setMq(x)} style={[st.mq, on && st.mqOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <Mannequin id="squat" size={128} sex={x} animate={on} />
              <Text style={[st.mqT, on && { color: c.text }]}>{x === 'h' ? 'Homme' : 'Femme'}</Text>
            </Pressable>);
        })}
      </View>
      <T mute size={12}>Modifiable à tout moment dans ton compte et dans la bibliothèque d'exercices.</T>
    </>) },
    { olos: 'On vise où ?', title: 'Ton objectif', body: (<>
      {GOALS.map(([k, t, d]) => { const off = k === 'loss' && !canLose(p); return (
        <View key={k} style={off && { opacity: 0.5 }} pointerEvents={off ? 'none' : 'auto'}><Option title={t} sub={off ? noLossReason(p) : d} on={kind === k} onPress={() => pickGoal(k)} /></View>); })}
      {kind !== 'keep' && <>
        <View style={{ flexDirection: 'row', gap: 10 }}>{F('targetKg', 'Poids visé', 'kg')}<View style={{ flex: 1 }} /></View>
        {issue ? <T color={c.amber} size={13}>{issue}</T> : null}
        <Label>Rythme</Label>
        {pacesFor(kind, p.weightKg).map((x) => <Option key={x.rate} title={x.title} sub={x.sub} on={gain === x.rate} onPress={() => setGain(x.rate)} />)}
      </>}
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
    { olos: 'Je t\'affiche tout, ou juste l\'essentiel ?', title: 'Ton accueil', body: (<>
      <Option title="Simplifié" sub="Une seule chose à faire maintenant, le reste d'un appui" on={!homeFull} onPress={() => setHomeFull(false)} />
      <Option title="Complet" sub="Plan du jour, semaine, nutriments, eau : tout à la suite" on={homeFull} onPress={() => setHomeFull(true)} />
      <T mute size={12}>Modifiable à tout moment en bas de l'accueil.</T>
    </>) },
    { olos: name ? `Tout est prêt, ${name}.` : 'Tout est prêt.', title: 'Ton plan', ok: true, bare: true, body: (<>
      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <Text style={{ color: '#CFC9DE', fontFamily: font.regular, fontSize: 13.5 }}>Calories par jour</Text>
        <SeamNumber value={tg.kcal.toLocaleString('fr-FR')} size={72} />
      </View>
      <View style={{ flexDirection: 'row', marginVertical: 14 }}>
        {[['Protéines', tg.protein, c.p], ['Glucides', tg.carbs, c.g], ['Lipides', tg.fat, c.l]].map(([l, v, col], i) => (
          <View key={l as string} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: 'rgba(255,255,255,0.08)' }}>
            <Text style={{ color: c.text, fontFamily: font.num, fontSize: 26 }}>{v as number}<Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12 }}> g</Text></Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: col as string }} /><T mute size={12}>{l}</T></View>
          </View>))}
      </View>
      <View style={st.panel}>
        <Text style={st.why}>Comment c’est calculé</Text>
        {[[`Ton corps au repos`, `${Math.round(bmr(p)).toLocaleString('fr-FR')} kcal`], [`Avec ton quotidien`, `${Math.round(tdee(p)).toLocaleString('fr-FR')} kcal`], ...(kind === 'keep' ? [] : [[`Pour ${kind === 'loss' ? 'perdre' : 'prendre'} ${signedRate(gain).slice(1)} kg/sem.`, `${gain > 0 ? '+' : '−'}${Math.abs(surplus(p))} kcal`]])].map(([l, v]) => (
          <View key={l} style={st.calcRow}><T mute size={13.5}>{l}</T><Text style={st.calcV}>{v}</Text></View>))}
        <T mute size={12.5}>Les jours d'entraînement, la dépense de ta séance s'ajoute. Protéines : {String(proteinPerKg(p)).replace('.', ',')} g par kg de poids{kind === 'loss' ? ', pour protéger ton muscle' : ''}.</T>
        {floored(p) && <T mute size={12.5}>On ne descend pas sous {kcalFloor(p).toLocaleString('fr-FR')} kcal, le minimum conseillé pour ton corps : la perte sera un peu plus lente.</T>}
        {kind !== 'keep' && !issue && !floored(p) && <T size={13.5}>{`${String(p.weightKg).replace('.', ',')} → ${String(p.targetKg).replace('.', ',')} kg : environ ${Math.max(1, Math.ceil((p.targetKg - p.weightKg) / gain))} semaines.`}</T>}
      </View>
      <View style={{ height: 10 }} />
      {HAS_BACKEND ? <T mute size={12.5}>Modifiable à tout moment dans Mon compte, Mon plan.</T> : <>
        <Label>Clé API Claude (optionnel)</Label>
        <Input placeholder="sk-ant-..." secureTextEntry autoCapitalize="none" value={key} onChangeText={setKey} />
        <T mute size={12}>Pour l'analyse photo. Elle reste sur ton téléphone, modifiable dans Mon compte.</T>
      </>}
    </>) },
    ...(HAS_BACKEND && signedIn === false ? [{ olos: 'Garde ton plan en sécurité.', title: 'Ton compte', bare: true, body: (<>
      <View style={st.panel}>
        {[['cloud', 'Tes données sauvegardées et retrouvées sur un autre téléphone'], ['sparkle', 'Olos répond à tes questions'], ['camera', 'L’analyse de tes repas en photo']].map(([ic, t]) => (
          <View key={t} style={st.perk}><Icon name={ic as any} size={18} color={c.accentSoft} /><T size={14}>{t}</T></View>))}
      </View>
      <View style={{ gap: 10, marginTop: 16 }}>
        <Btn title="Créer mon compte" onPress={() => done('create')} />
        <Pressable onPress={() => done('login')} hitSlop={6} style={st.ghost}><Text style={st.ghostT}>J'ai déjà un compte</Text></Pressable>
        <Pressable onPress={() => done()} hitSlop={6} style={{ alignItems: 'center', paddingVertical: 10 }}><Text style={{ color: c.mute, fontFamily: font.medium, fontSize: 14.5 }}>Plus tard</Text></Pressable>
        <T mute size={12}>Gratuit. Sans compte, tout reste sur ce téléphone.</T>
      </View>
    </>) }] : []),
  ];
  const cur = steps[step], last = step === steps.length - 1;
  const accountStep = cur.title === 'Ton compte';
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50, backgroundColor: c.bg }]}>
      <Backdrop intensity={1.2} />
      <Aurora />
      <KeyboardLift><View style={{ flex: 1, paddingTop: ins.top + 10 }}>
        <View style={st.progress}>
          {step > 0 ? <Pressable onPress={() => setStep(step - 1)} hitSlop={12} style={st.back}><Icon name="back" size={18} color={c.text} /></Pressable> : <View style={st.back} />}
          <Segments n={steps.length} at={step} />
          <Text style={st.count}>{step + 1}<Text style={{ color: c.mute }}>/{steps.length}</Text></Text>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 24 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={{ alignItems: 'center', marginTop: 6 }}>
            <OlosArt size={104} bandana={step === 4} flash={flash} />
            <Animated.View key={`o${step}`} entering={FadeIn.duration(420)} style={st.bubble}>
              <View style={st.tail} />
              <Text style={st.olos}>{cur.olos}</Text>
            </Animated.View>
          </View>
          <Animated.View key={step} entering={FadeInRight.duration(380).easing(Easing.out(Easing.cubic))} exiting={FadeOutLeft.duration(180)} style={{ marginTop: 22 }}>
            <Text style={st.title}>{cur.title}</Text>
            {cur.bare ? cur.body : <View style={st.panel}>{cur.body}</View>}
          </Animated.View>
        </ScrollView>
        <View style={{ paddingHorizontal: 20, paddingBottom: ins.bottom + 14, paddingTop: 10 }}>
          <LinearGradient pointerEvents="none" colors={['rgba(5,7,7,0)', 'rgba(5,7,7,0.92)']} style={{ position: 'absolute', left: 0, right: 0, top: -26, bottom: 0 }} />
          {!accountStep && <Btn title={last ? 'C’est parti' : cur.title === 'Ton plan' ? 'Valider mon plan' : 'Continuer'} onPress={last ? () => done() : forward} />}
        </View>
      </View></KeyboardLift>
    </View>
  );
}
const st = StyleSheet.create({
  why: { color: c.text, fontFamily: font.semi, fontSize: 14.5, marginBottom: 6 },
  calcRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  calcV: { color: c.text, fontFamily: font.num, fontSize: 16 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  ghost: { height: 50, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  ghostT: { color: c.text, fontFamily: font.medium, fontSize: 15 },
  mq: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.03)', marginBottom: 12 },
  mqOn: { borderColor: c.accentSoft, backgroundColor: 'rgba(155,123,255,0.12)' },
  mqT: { color: c.mute, fontFamily: font.semi, fontSize: 14, marginTop: 4 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, marginBottom: 4 },
  back: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  seg: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)' },
  segOn: { backgroundColor: 'rgba(201,184,255,0.55)' },
  segNow: { backgroundColor: c.accentSoft, shadowColor: c.accent, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  count: { color: c.text, fontFamily: font.num, fontSize: 14, minWidth: 38, textAlign: 'right' },
  bubble: { marginTop: 14, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 20, backgroundColor: 'rgba(155,123,255,0.12)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.28)', maxWidth: '92%' },
  tail: { position: 'absolute', top: -6, alignSelf: 'center', width: 12, height: 12, backgroundColor: '#2A2342', borderLeftWidth: 1, borderTopWidth: 1, borderColor: 'rgba(201,184,255,0.28)', transform: [{ rotate: '45deg' }] },
  olos: { color: '#EDE8FA', fontFamily: font.regular, fontSize: 15.5, lineHeight: 22, textAlign: 'center' },
  title: { color: c.text, fontFamily: font.display, fontSize: 33, marginBottom: 16, letterSpacing: -0.3 },
  panel: { padding: 14, paddingBottom: 6, borderRadius: 26, backgroundColor: 'rgba(10,12,12,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  opt: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', backgroundColor: 'rgba(255,255,255,0.045)', marginBottom: 10 },
  optOn: { borderColor: 'rgba(201,184,255,0.85)', backgroundColor: 'rgba(155,123,255,0.2)', shadowColor: c.accent, shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', marginLeft: 10, alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: c.accentSoft, borderColor: c.accentSoft },
  unit: { position: 'absolute', right: 12, top: 17, color: c.mute, fontFamily: font.medium, fontSize: 13 },
});
