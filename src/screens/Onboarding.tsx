import React, { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView, KeyboardLift } from '../keyboard';
import Animated, { Easing, FadeIn, FadeInDown, FadeInRight, FadeOutLeft, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { OlosGuide } from '../olos/OlosGuide';
import { Ring } from '../Ring';
import { bmr, dailyTargets, today, floored, kcalFloor, proteinPerKg, surplus, tdee } from '../lib/nutrition';
import { GoalKind, canLose, defaultRate, goalIssue, kindOf, kindOfRate, noLossReason, pacesFor, signedRate, targetFor } from '../lib/goal';
import { useSignedIn } from '../services/cloud';
import { setApiKey } from '../services/secrets';
import { ensurePermission } from '../services/notify';
import { hTap, hWarn } from '../haptics';
import { About, Sex } from '../types';
import { Btn, Input, Label, PressScale, T, c, font } from '../ui';
import { Icon } from '../icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Constellation } from '../Constellation';
import { SeamNumber } from '../serre';
import { HAS_BACKEND } from '../config';

const ACT = [['Assis la plupart du temps', 'Études, bureau, peu de marche', 1.35], ['Souvent debout', 'Marche, déplacements, job actif', 1.5], ['Métier physique', 'Chantier, manutention, sport pro', 1.65]] as const;
const fr = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const num = (v: string) => parseFloat(v.replace(',', '.'));
const GOALS: [GoalKind, string, string][] = [['loss', 'Perdre du poids', 'Moins de gras, en gardant ton muscle'], ['keep', 'Garder mon poids', 'Rester stable, progresser à l\'entraînement'], ['gain', 'Prendre du poids', 'Construire du muscle']];

/** Carte d'option sélectionnable : verre, halo violet et pastille cochée quand elle est choisie. */
function Option({ title, sub, on, onPress }: { title: string; sub?: string; on: boolean; onPress: () => void }) {
  return (
    <PressScale onPress={() => { hTap(); onPress(); }} style={[st.opt, on && st.optOn] as any}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: on ? '#fff' : c.text, fontFamily: font.display, fontSize: 17 }}>{title}</Text>
        {sub ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 3, lineHeight: 17 }}>{sub}</Text> : null}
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
/** Clé de l'étape courante, sans attendre la liste des étapes (qui dépend de l'objectif). */
function steps_k(step: number, kind: GoalKind) { const ks = ['toi', 'corps', 'obj', ...(kind === 'keep' ? [] : ['rythme']), 'quot', 'seances', 'alim', 'plan', 'compte']; return ks[step]; }

export default function Onboarding({ onAccount }: { onAccount?: (create: boolean) => void }) {
  const { profile, setProfile, settings, setSettings } = useStore();
  const { setRoute, say, energize } = useOrbActions();
  const signedIn = useSignedIn();
  const ins = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  // Premier lancement : âge, taille et poids restent vides (les valeurs par défaut ne sont pas ceux de la personne).
  const fresh = !settings.onboarded && !settings.onboardedOn;
  const [f, setF] = useState({ age: fresh ? '' : String(profile.age), weightKg: fresh ? '' : String(profile.weightKg), heightCm: fresh ? '' : String(profile.heightCm), targetKg: String(profile.targetKg) });
  const [tried, setTried] = useState(false);
  const [sex, setSex] = useState<Sex>(profile.sex);
  const [gain, setGain] = useState(profile.gainKgPerWeek), [act, setAct] = useState(profile.activity), [key, setKey] = useState('');
  const mq = settings.mannequin ?? null;
  const [ab, setAb] = useState<About>({ sports: [], diet: [], mealsPerDay: 4, sleepH: 8, sessionsPerWeek: 3, ...profile.about });
  const homeFull = settings.homeFull ?? false;
  const flash = useSharedValue(0);
  const [pulse, setPulse] = useState(0);
  useEffect(() => { setRoute('Onboarding'); }, []);
  // Retour Android : revenir à l'étape précédente, ne quitter l'appli qu'à la première étape.
  useEffect(() => { const b = BackHandler.addEventListener('hardwareBackPress', () => { if (step > 0) { setStep(step - 1); return true; } return false; }); return () => b.remove(); }, [step]);
  const p = { ...profile, sex, age: Math.round(num(f.age)) || profile.age, weightKg: num(f.weightKg) || profile.weightKg, heightCm: num(f.heightCm) || profile.heightCm, targetKg: kindOfRate(gain) === 'keep' ? num(f.weightKg) || profile.weightKg : num(f.targetKg) || profile.targetKg, gainKgPerWeek: gain, activity: act, about: { ...ab, name: ab.name?.trim() || undefined } };
  const tg = dailyTargets(p), kind = kindOf(p), issue = goalIssue(p);
  useEffect(() => { flash.value = withSequence(withTiming(1, { duration: 160 }), withTiming(0, { duration: 700 })); }, [step, kind, gain, act, ab.sessionsPerWeek, ab.diet?.length]);
  useEffect(() => { setPulse((x) => x + 1); }, [step, kind, gain, act, ab.sessionsPerWeek, ab.diet?.length, sex]);
  /** Sur le plan, Olos rebondit à chaque ligne qui arrive, puis une dernière fois pour le total. */
  const onPlan = steps_k(step, kind) === 'plan';
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => { if (!onPlan) { setShown(null); return; } let i = 0; setShown(0); const t = setInterval(() => { i++; setShown(Math.round(tg.kcal * (1 - (1 - i / 16) ** 3))); if (i >= 16) clearInterval(t); }, 100); return () => clearInterval(t); }, [onPlan]);
  useEffect(() => { if (!onPlan) return; const ts = [0, 1, 2, 3, 4].map((i) => setTimeout(() => setPulse((x) => x + 1), 250 + i * 380 + (i === 4 ? 200 : 0))); return () => ts.forEach(clearTimeout); }, [onPlan]);
  const pickGoal = (k: GoalKind) => { if (k !== kind) { setGain(defaultRate(k, p.weightKg)); setF((x) => ({ ...x, targetKg: fr(targetFor(k, { ...p, targetKg: num(x.targetKg) || p.targetKg })) })); } };
  /** En arrivant sur l'objectif, le poids visé suit le poids qui vient d'être saisi. */
  const forward = () => {
    if (cur.title === 'Ton corps' && !(num(f.age) > 0 && num(f.heightCm) > 0 && num(f.weightKg) > 0)) { setTried(true); return hWarn(); }
    if (cur.title === 'Ton objectif' && issue) return hWarn();
    if (steps[step + 1].title === 'Ton objectif') {
      const k = kind === 'loss' && !canLose(p) ? 'keep' : kind;
      if (k !== kind) setGain(0); else if (!pacesFor(k, p.weightKg).some((x) => x.rate === gain)) setGain(defaultRate(k, p.weightKg));
      setF((x) => ({ ...x, targetKg: fr(targetFor(k, p)) }));
    }
    setStep(step + 1);
  };
    const done = async (account?: 'create' | 'login') => {
    setProfile(p);
    setSettings({ ...settings, onboarded: true, onboardedOn: today(), asked: { ...settings.asked, sessions: 'done', diet: 'done' }, homeFull, mannequin: mq ?? (sex === 'female' ? 'f' : 'h') }); setRoute('Accueil'); energize();
    try { if (key.trim()) await setApiKey(key); } catch { /* clé modifiable dans Profil */ }
    ensurePermission().catch(() => {});
    say(`${p.about.name ? `C'est parti, ${p.about.name}. ` : 'C’est parti. '}Objectif du jour : ${tg.kcal} kcal.`, 'ok');
    if (account) setTimeout(() => onAccount?.(account === 'create'), 400);
  };
  const F = (k: keyof typeof f, l: string, unit: string) => (
    <View key={k} style={{ flex: 1 }}><Label>{l}</Label>
      <View><Input keyboardType="decimal-pad" placeholder="0" value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} /><Text style={st.unit}>{unit}</Text></View>
    </View>);
  const name = ab.name?.trim();

  const steps: { k: string; olos: string; title: string; body: React.ReactNode; ok?: boolean; bare?: boolean }[] = [
    { k: 'toi', olos: name ? `Enchanté, ${name}.` : 'Faisons connaissance. Comment je t’appelle ?', title: 'Toi', body: (<>
      <Input placeholder="Prénom" autoCapitalize="words" value={ab.name ?? ''} onChangeText={(v) => setAb({ ...ab, name: v })} />
      <Label>Sexe</Label>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>{([['male', 'Homme'], ['female', 'Femme']] as const).map(([v, l]) => <View key={v} style={{ flex: 1 }}><Option title={l} on={sex === v} onPress={() => setSex(v)} /></View>)}</View>
    </>) },
    { k: 'corps', olos: 'Âge, taille, poids : c’est ce qui fixe ce que ton corps brûle au repos.', title: 'Ton corps', body: (
      <><View style={{ flexDirection: 'row', gap: 10 }}>{F('age', 'Âge', 'ans')}{F('heightCm', 'Taille', 'cm')}{F('weightKg', 'Poids', 'kg')}</View>{tried && !(num(f.age) > 0 && num(f.heightCm) > 0 && num(f.weightKg) > 0) ? <T color={c.amber} size={13}>Renseigne ton âge, ta taille et ton poids pour calculer ton plan.</T> : null}</>) },
    { k: 'obj', olos: kind === 'gain' ? 'On construit, repas après repas.' : kind === 'loss' ? 'Doucement, sans te priver.' : 'On garde ce qui marche.', title: 'Ton objectif', body: (<>
      {GOALS.map(([k, t, d]) => { const off = k === 'loss' && !canLose(p); return (
        <View key={k} style={off && { opacity: 0.5 }} pointerEvents={off ? 'none' : 'auto'}><Option title={t} sub={off ? noLossReason(p) : d} on={kind === k} onPress={() => pickGoal(k)} /></View>); })}
      {kind !== 'keep' && <>
        <View style={{ flexDirection: 'row', gap: 10 }}>{F('targetKg', 'Poids visé', 'kg')}<View style={{ flex: 1 }} /></View>
        {issue ? <T color={c.amber} size={13}>{issue}</T> : null}
      </>}
    </>) },
    ...(kind === 'keep' ? [] : [{ k: 'rythme', olos: gain === pacesFor(kind, p.weightKg)[0].rate ? 'Sans pression, ça se tient longtemps.' : gain === pacesFor(kind, p.weightKg)[1].rate ? 'Le bon compromis.' : 'Ça demande de la rigueur. Je serai là.', title: 'Ton rythme', body: (<>
      {pacesFor(kind, p.weightKg).map((x) => <Option key={x.rate} title={x.title} sub={x.sub} on={gain === x.rate} onPress={() => setGain(x.rate)} />)}
    </>) }]),
    { k: 'quot', olos: act <= 1.35 ? 'Je note : peu de dépense dans la journée.' : act <= 1.5 ? 'Je compte tes déplacements dans ta dépense.' : 'Beaucoup de dépense : je mets du carburant.', title: 'Ton quotidien', body: (<>
      <T mute size={13}>Hors sport, tu bouges comment dans la journée ?</T><View style={{ height: 8 }} />
      {ACT.map(([t, d, v]) => <Option key={v} title={t} sub={d} on={act === v} onPress={() => setAct(v)} />)}
    </>) },
    { k: 'seances', olos: `${ab.sessionsPerWeek ?? 3} séances : je prévois la récupération.`, title: 'Tes séances', body: (<>
      <T mute size={13}>Combien de séances de sport par semaine, en visant ?</T><View style={{ height: 8 }} />
      {[2, 3, 4, 5].map((n) => <Option key={n} title={n === 5 ? '5 ou plus' : `${n} séances`} on={(ab.sessionsPerWeek ?? 3) === n} onPress={() => setAb({ ...ab, sessionsPerWeek: n })} />)}
    </>) },
    { k: 'alim', olos: (ab.diet?.length ?? 0) ? 'Noté : je ne te proposerai que ça.' : 'Une façon de manger à respecter ?', title: 'Ton assiette', body: (<>
      <Option title="Je mange de tout" on={!ab.diet?.length} onPress={() => setAb({ ...ab, diet: [] })} />
      {['Végétarien', 'Sans lactose', 'Halal'].map((d) => <Option key={d} title={d} on={!!ab.diet?.includes(d)} onPress={() => setAb({ ...ab, diet: ab.diet?.includes(d) ? ab.diet.filter((x) => x !== d) : [...(ab.diet ?? []), d] })} />)}
    </>) },
    { k: 'plan', olos: name ? `Voilà comment je calcule ton plan, ${name}.` : 'Voilà comment je calcule ton plan.', title: 'Ton plan', ok: true, bare: true, body: (<>
      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <Text style={{ color: '#CFC9DE', fontFamily: font.regular, fontSize: 13.5 }}>Calories par jour</Text>
        <SeamNumber value={(shown ?? tg.kcal).toLocaleString('fr-FR')} size={72} />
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
        {([[`Ton corps au repos`, `${p.age} ans · ${p.heightCm} cm · ${fr(p.weightKg)} kg`, `${Math.round(bmr(p)).toLocaleString('fr-FR')} kcal`],
          [`Ton quotidien`, ACT.find((x) => x[2] === act)?.[0] ?? '', `+ ${Math.round(tdee(p) - bmr(p)).toLocaleString('fr-FR')}`],
          ...(kind === 'keep' ? [] : [[kind === 'loss' ? 'Ton objectif : perdre' : 'Ton objectif : prendre', `${signedRate(gain).slice(1)} kg par semaine`, `${gain > 0 ? '+' : '−'} ${Math.abs(surplus(p))}`]]),
          [`Tes séances`, `${ab.sessionsPerWeek ?? 3} par semaine : la dépense de chaque séance s’ajoute ces jours-là`, '']] as string[][]).map(([l, sub, v], i) => (
          <Animated.View key={l} entering={FadeInDown.delay(250 + i * 380).duration(420)} style={st.calcRow}>
            <View style={{ flex: 1 }}><Text style={{ color: c.text, fontFamily: font.medium, fontSize: 14.5 }}>{l}</Text><T mute size={12.5}>{sub}</T></View>
            <Text style={st.calcV}>{v}</Text>
          </Animated.View>))}
        <T mute size={12.5}>Calcul standard des besoins au repos : c'est une estimation, pas un avis médical. Protéines : {String(proteinPerKg(p)).replace('.', ',')} g par kg de poids{kind === 'loss' ? ', pour protéger ton muscle' : ''}.</T>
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
    ...(HAS_BACKEND && signedIn === false ? [{ k: 'compte', olos: 'Garde ton plan en sécurité.', title: 'Ton compte', bare: true, body: (<>
      <View style={st.panel}>
        {[['cloud', 'Tes données sauvegardées et retrouvées sur un autre téléphone'], ['sparkle', 'Olos répond à tes questions'], ['camera', 'L’analyse de tes repas en photo']].map(([ic, t]) => (
          <View key={t} style={st.perk}><Icon name={ic as any} size={18} color={c.accentSoft} /><T size={14}>{t}</T></View>))}
      </View>
      <View style={{ gap: 10, marginTop: 16 }}>
        <Btn title="Créer mon compte" onPress={() => done('create')} />
        <Pressable onPress={() => done('login')} hitSlop={6} style={st.ghost}><Text style={st.ghostT}>J'ai déjà un compte</Text></Pressable>
        <Pressable onPress={() => done()} hitSlop={6} style={{ alignItems: 'center', paddingVertical: 10 }}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 16 }}>Plus tard</Text></Pressable>
        <T mute size={12}>Gratuit. Sans compte, tout reste sur ce téléphone.</T>
      </View>
    </>) }] : []),
  ];
  const cur = steps[step], last = step === steps.length - 1;
  const accountStep = cur.title === 'Ton compte';
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50, backgroundColor: c.bg }]}>
      <KeyboardLift><View style={{ flex: 1, paddingTop: ins.top + 10 }}>
        <View style={st.progress}>
          {step > 0 ? <Pressable onPress={() => setStep(step - 1)} hitSlop={12} style={st.back}><Icon name="back" size={18} color={c.text} /></Pressable> : <View style={st.back} />}
          <Segments n={steps.length} at={step} />
          <Text style={st.count}>{step + 1}<Text style={{ color: c.mute }}>/{steps.length}</Text></Text>
        </View>
        <ScrollView overScrollMode="never" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingBottom: 24 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={st.ask}><OlosGuide size={62} line={cur.olos} pulse={pulse} flash={flash} /></View>
          <Animated.View key={step} entering={FadeInRight.duration(380).easing(Easing.out(Easing.cubic))} exiting={FadeOutLeft.duration(180)} style={{ marginTop: 18 }}>
            <Text style={st.title}>{cur.title}</Text>
            {cur.bare ? cur.body : <View style={st.panel}>{cur.body}</View>}
          </Animated.View>
          <Constellation step={step} total={steps.length} />
        </ScrollView>
        <View style={{ paddingHorizontal: 20, paddingBottom: ins.bottom + 14, paddingTop: 10 }}>
          <LinearGradient pointerEvents="none" colors={['rgba(9,8,12,0)', 'rgba(9,8,12,0.96)']} style={{ position: 'absolute', left: 0, right: 0, top: -26, bottom: 0 }} />
          {!accountStep && <Btn title={last ? 'C’est parti' : cur.title === 'Ton plan' ? 'Valider mon plan' : 'Continuer'} onPress={last ? () => done() : forward} />}
        </View>
      </View></KeyboardLift>
    </View>
  );
}
const st = StyleSheet.create({
  why: { color: c.text, fontFamily: font.semi, fontSize: 14.5, marginBottom: 6 },
  calcRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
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
  ask: { marginTop: 6, minHeight: 72 },
  olos: { flex: 1, color: c.mute, fontFamily: font.regular, fontSize: 14.5, lineHeight: 20 },
  title: { color: c.text, fontFamily: font.display, fontSize: 32, marginBottom: 16, letterSpacing: -0.3 },
  panel: { padding: 14, paddingBottom: 6, borderRadius: 22, backgroundColor: '#15131B', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  opt: { flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', backgroundColor: '#1B1923', marginBottom: 10 },
  optOn: { borderColor: c.accentSoft, backgroundColor: '#221E30' },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', marginLeft: 10, alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: c.accentSoft, borderColor: c.accentSoft },
  unit: { position: 'absolute', right: 12, top: 17, color: c.mute, fontFamily: font.medium, fontSize: 13 },
});
