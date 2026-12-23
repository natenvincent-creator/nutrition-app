import React, { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { Dots as Loading } from '../../kit';
import { ActivityIndicator, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore, uid } from '../../store';
import { dailyTargets, today, volume } from '../../lib/nutrition';
import { dayShift, kcalByDay, lastDays, macroAvg, waterOn, foodWaterOn } from '../../lib/progress';
import { PHASE_LOOK, Phase, dur, fnum, frDate, goalInfo, hhmm, prevEnd, nightLook, weekLook, sleepHours, sleepPhases, sleepScore, sleepVerdict, strengthRecords, weekScore, weekStats, weekTips } from '../../lib/suivi';
import { buildContext } from '../../lib/context';
import { askOlos } from '../../services/olos';
import { DAYS_FR, reviewSchedule } from '../../lib/weeklyReview';
import { dailyAt, cancel } from '../../services/notify';
import { BarChart } from '../../charts';
import { Bar, Card, Chip, Input, c, font, s } from '../../ui';
import { Ring } from '../../Ring';
import { Icon } from '../../icons';
import { BigBtn, IconBtn, Pill, SectionHead, Stepper, Thumb } from '../../sport/kit';
import { Area, DeltaRow, Dots, Hypno, Kicker, Sub, Title, k } from '../../progress/kit';
import { SleepTimeline } from '../../progress/SleepTimeline';
import { idealBedtime } from '../../lib/bedtime';
import { detectLastNight, openSleepAccess, sleepAccess, sleepDetectAvailable } from '../../services/sleepDetect';
import { hSuccess } from '../../haptics';
import * as Updates from 'expo-updates';
import { play } from '../../orb/sounds';

const Scr = ({ children }: { children: React.ReactNode }) => <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>;

/** Page Sommeil : heures de coucher / réveil, jauge animée, phases estimées, humeur et énergie. */
export function SommeilPage() {
  const { checkins, setCheckins } = useStore();
  const { width } = useWindowDimensions(); const cw = width - 64;
  const [day, setDay] = useState<'today' | 'yest'>('today');
  const date = day === 'today' ? today() : dayShift(today(), -1);
  const cur = checkins.find((x) => x.date === date);
  const [bed, setBed] = useState(1380), [wake, setWake] = useState(420);
  const [q, setQ] = useState<number | undefined>(), [mood, setMood] = useState<number | undefined>(), [en, setEn] = useState<number | undefined>();
  useEffect(() => { setBed(cur?.bed ?? 1380); setWake(cur?.wake ?? 420); setQ(cur?.sleepQ); setMood(cur?.mood); setEn(cur?.energy); }, [date, cur?.id]);
  const draft = { id: cur?.id ?? '', date, bed, wake, sleepQ: q, mood, energy: en };
  const h = sleepHours(draft)!, score = sleepScore(draft)!, ph = useMemo(() => sleepPhases(h), [h]);
  const save = () => { setCheckins((p) => [...p.filter((x) => x.date !== date), { ...draft, id: cur?.id ?? uid() }]); hSuccess(); };
  const curId = cur?.id;
  const [access, setAccess] = useState(false), [guess, setGuess] = useState<ReturnType<typeof detectLastNight>>(null);
  useEffect(() => {
    const read = () => { const a = sleepAccess(); setAccess(a); setGuess(a ? detectLastNight() : null); };
    read(); const sub = AppState.addEventListener('change', (st) => { if (st === 'active') read(); }); return () => sub.remove();
  }, []);
  const showGuess = guess && !checkins.some((x) => x.date === guess.date && x.bed != null);
  const guessDraft = guess && date === guess.date ? guess : null;
  const hist = checkins.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  const sh = hist.filter((x) => sleepHours(x) != null);
  const look = nightLook(score);
  return (
    <Scr>
      <Title>Ta nuit</Title>
      <Card glow pad={18}>
        <View style={{ flexDirection: 'row', marginBottom: 12 }}>
          <Chip label="Cette nuit" on={day === 'today'} onPress={() => setDay('today')} /><Chip label="La nuit d'avant" on={day === 'yest'} onPress={() => setDay('yest')} />
        </View>
        {sleepDetectAvailable && !access ? (
          <View style={{ borderRadius: 14, borderWidth: 1, borderColor: c.border, padding: 12, marginBottom: 14 }}>
            <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14 }}>Détecter ma nuit automatiquement</Text>
            <Text style={[k.mute, { marginTop: 4 }]}>Holmos lit au réveil les heures où ton écran s'est éteint et rallumé. Rien ne tourne la nuit, rien ne quitte ton téléphone. Android demande d'autoriser « Holmos » dans l'accès aux données d'utilisation.</Text>
            <BigBtn style={{ marginTop: 10 }} icon="moon" title="Activer la détection" onPress={openSleepAccess} />
          </View>
        ) : null}
        {showGuess && guessDraft && cur?.bed == null ? (
          <View style={{ borderRadius: 14, borderWidth: 1, borderColor: c.indigo + '66', backgroundColor: c.indigo + '14', padding: 12, marginBottom: 14 }}>
            <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14 }}>Nuit détectée : {hhmm(guess!.bed)} → {hhmm(guess!.wake)}</Text>
            <Text style={[k.mute, { marginTop: 4 }]}>Estimation d'après ton écran (confiance {guess!.confidence}, précision environ ± 20 min). C'est bien ça ?</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <View style={{ flex: 1 }}><BigBtn icon="check" title="Oui" onPress={() => { setBed(guess!.bed); setWake(guess!.wake); setCheckins((p) => [...p.filter((x) => x.date !== date), { ...draft, bed: guess!.bed, wake: guess!.wake, id: curId ?? uid() }]); hSuccess(); }} /></View>
              <View style={{ flex: 1 }}><BigBtn icon="edit" title="Corriger" onPress={() => { setBed(guess!.bed); setWake(guess!.wake); }} /></View>
            </View>
          </View>
        ) : null}
        <SleepTimeline bed={bed} wake={wake} ideal={idealBedtime(checkins, dayShift(date, -1))} yesterday={(() => { const y = checkins.find((x) => x.date === dayShift(date, -1)); return y?.bed != null && y?.wake != null ? { bed: y.bed, wake: y.wake } : null; })()} onChange={(b, w) => { setBed(b); setWake(w); }} />
        <View style={{ alignItems: 'center', marginVertical: 18 }}>
          <Ring value={score} target={100} size={170} stroke={11} color={c.indigo} label={dur(h)} sub={`score ${score}/100`} hint="Ta nuit" />
        </View>
        <Text style={[k.sub, { color: c.text, textAlign: 'center' }]}>{sleepVerdict(h, score)}</Text>
        <View style={{ height: 1, backgroundColor: c.border, marginVertical: 14 }} />
        <Text style={k.mute}>Comment as-tu dormi ?</Text><View style={{ height: 6 }} /><Dots value={q} onChange={setQ} color={c.indigo} low="Mal" high="Très bien" />
        <BigBtn style={{ marginTop: 16 }} icon="check" title={cur ? 'Mettre à jour' : 'Enregistrer la nuit'} onPress={save} />
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Phases estimées</Text><Pill text={`${ph.cycles} cycles`} color={c.indigo} /></View>
        <Hypno segs={ph.segs} width={cw} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {(['light', 'deep', 'rem'] as Phase[]).map((p) => <View key={p} style={{ alignItems: 'center', flex: 1 }}><View style={{ width: 24, height: 5, borderRadius: 3, backgroundColor: PHASE_LOOK[p].color, marginBottom: 4 }} /><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14 }}>{dur(ph[p] / 60)}</Text><Text style={k.mute}>{PHASE_LOOK[p].label}</Text></View>)}
        </View>
        <Text style={[k.mute, { marginTop: 10 }]}>Estimation d'après tes heures et les cycles de 90 min, pas une mesure : Holmos ne lit pas ton sommeil réel. Le sommeil profond sert surtout à la récupération musculaire.</Text>
      </Card>

      <SectionHead title="Forme du jour" />
      <Card>
        <Text style={k.mute}>Humeur</Text><View style={{ height: 6 }} /><Dots value={mood} onChange={setMood} color={c.coral} low="Bas" high="Au top" />
        <View style={{ height: 14 }} />
        <Text style={k.mute}>Énergie</Text><View style={{ height: 6 }} /><Dots value={en} onChange={setEn} color={c.amber} low="Vidé" high="Plein" />
        <BigBtn ghost style={{ marginTop: 14 }} title="Enregistrer ma forme" onPress={save} />
      </Card>

      {sh.length > 1 && (<>
        <SectionHead title="14 derniers jours" />
        <Card>
          <Text style={k.mute}>Durée de sommeil (h)</Text>
          <Area pts={sh.map((x) => ({ label: frDate(x.date), v: sleepHours(x)! }))} width={cw} color={c.indigo} target={8} unit=" h" id="s" />
          {hist.some((x) => x.mood) && <><Text style={[k.mute, { marginTop: 8 }]}>Humeur</Text><Area pts={hist.filter((x) => x.mood).map((x) => ({ label: frDate(x.date), v: x.mood! }))} width={cw} height={110} color={c.coral} dec={0} id="mo" /></>}
          {hist.some((x) => x.energy) && <><Text style={[k.mute, { marginTop: 8 }]}>Énergie</Text><Area pts={hist.filter((x) => x.energy).map((x) => ({ label: frDate(x.date), v: x.energy! }))} width={cw} height={110} color={c.amber} dec={0} id="en" /></>}
        </Card>
      </>)}
    </Scr>);
}

/** Page Nutrition : calories, macros et hydratation de la semaine. */
export function NutritionPage() {
  const { meals, profile, water, settings } = useStore();
  const { width } = useWindowDimensions(); const cw = width - 64;
  const days = lastDays(7), t = dailyTargets(profile), a = macroAvg(meals, days);
  const lab = days.map((d) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'narrow' }));
  return (
    <Scr>
      <Title>Cette semaine</Title>
      <Card glow>
        <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Calories par jour</Text>
        <BarChart values={kcalByDay(meals, days)} labels={lab} target={t.kcal} width={cw} height={170} />
        <Sub>Moyenne {a.kcal} kcal/j pour un objectif de {t.kcal} ({a.days}/7 jours saisis).</Sub>
      </Card>
      <Card>
        <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15, marginBottom: 8 }}>Macros moyennes</Text>
        <Bar label="Protéines" value={a.protein} target={t.protein} color={c.p} /><Bar label="Glucides" value={a.carbs} target={t.carbs} color={c.g} /><Bar label="Lipides" value={a.fat} target={t.fat} color={c.l} />
      </Card>
      <Card>
        <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Hydratation</Text>
        <BarChart values={days.map((d) => waterOn(water, d) + foodWaterOn(meals, d))} labels={lab} target={settings.waterGoalMl} width={cw} height={140} color={c.cyan} />
        <Sub>Aujourd'hui : {waterOn(water) + foodWaterOn(meals)} / {settings.waterGoalMl} ml (dont {foodWaterOn(meals)} ml dans tes aliments).</Sub>
      </Card>
    </Scr>);
}

/** Page Force : records estimés (1RM) et volume des séances. */
export function ForcePage() {
  const { sessions } = useStore();
  const { width } = useWindowDimensions(); const cw = width - 64;
  const recs = strengthRecords(sessions);
  const vol = sessions.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(-12).map((x) => ({ label: frDate(x.date), v: Math.round(volume(x)) }));
  return (
    <Scr>
      <Title>Tes records</Title>
      {vol.length > 1 && <Card glow><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Volume par séance (kg)</Text><Area pts={vol} width={cw} color={c.amber} dec={0} id="v" /></Card>}
      <SectionHead title="Mes meilleures charges" />
      {!recs.length && <Card><Sub>Termine des séances avec charges pour voir tes records apparaître ici.</Sub></Card>}
      {recs.slice(0, 12).map((r) => (
        <Card key={r.id} pad={12}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Thumb id={r.id} size={54} />
            <View style={{ flex: 1 }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }} numberOfLines={1}>{r.name}</Text><Text style={k.mute}>Charge max {fnum(r.heaviest)} kg · {frDate(r.lastDate)}</Text></View>
            <View style={{ alignItems: 'flex-end' }}><Text style={{ color: c.amber, fontFamily: font.bold, fontSize: 18 }}>{Math.round(r.best1rm)} kg</Text><Text style={{ color: r.best1rm > r.first1rm + 0.5 ? c.ok : c.mute, fontFamily: font.medium, fontSize: 11 }}>{r.best1rm > r.first1rm + 0.5 ? `+${Math.round(r.best1rm - r.first1rm)} kg` : '1RM estimé'}</Text></View>
          </View>
        </Card>))}
    </Scr>);
}

/** Page Compléments : liste du jour et rappels. */
export function SupplPage() {
  const { supplements, setSupplements, suppLogs, setSuppLogs, settings } = useStore();
  const [sn, setSn] = useState(''), [sd, setSd] = useState(''), [sh, setSh] = useState('');
  const taken = (id: string) => suppLogs.some((l) => l.supplementId === id && l.date === today());
  const add = async () => {
    if (!sn.trim()) return; const ok = /^\d{1,2}:\d{2}$/.test(sh);
    const id = ok && settings.notifications.supplements ? await dailyAt('Holmos', `${sn.trim()} : c'est l'heure.`, +sh.split(':')[0], +sh.split(':')[1]) : null;
    setSupplements((p) => [...p, { id: id ?? uid(), name: sn.trim(), dose: sd, reminderTime: ok ? sh : undefined }]); setSn(''); setSd(''); setSh('');
  };
  return (
    <Scr>
      <Title>Aujourd'hui</Title>
      <Card glow>
        {!supplements.length && <Sub>Ajoute whey, créatine…</Sub>}
        {supplements.map((x) => (
          <View key={x.id} style={[k.deltaRow]}>
            <Icon name="pill" size={18} color={c.mint} />
            <View style={{ flex: 1 }}><Text style={k.deltaLabel}>{x.name}</Text><Text style={k.mute}>{[x.dose, x.reminderTime].filter(Boolean).join(' · ')}</Text></View>
            <Chip label={taken(x.id) ? 'Pris' : 'Marquer pris'} on={taken(x.id)} color={c.mint} onPress={() => setSuppLogs((p) => taken(x.id) ? p.filter((l) => !(l.supplementId === x.id && l.date === today())) : [...p, { id: uid(), date: today(), supplementId: x.id }])} />
            <IconBtn name="trash" size={34} onPress={() => { cancel(x.id); setSupplements((p) => p.filter((y) => y.id !== x.id)); }} />
          </View>))}
      </Card>
      <SectionHead title="Nouveau complément" />
      <Card>
        <Input placeholder="Nom (ex. Créatine)" value={sn} onChangeText={setSn} /><Input placeholder="Dose (ex. 5 g)" value={sd} onChangeText={setSd} />
        <Input placeholder="Rappel quotidien HH:MM (optionnel)" value={sh} onChangeText={setSh} keyboardType="numbers-and-punctuation" />
        <BigBtn style={{ marginTop: 6 }} icon="plus" title="Ajouter" onPress={add} />
      </Card>
    </Scr>);
}

/** Page Bilan : score, comparaison avec la semaine précédente, conseils, plan d'Olos, réglages du suivi. */
export function BilanPage({ navigation }: any) {
  const st = useStore();
  const { profile, meals, sessions, checkins, weighIns, workouts, settings, setSettings, adjustments } = st;
  const g = useMemo(() => goalInfo(profile, weighIns), [profile, weighIns]);
  const w = useMemo(() => weekStats(today(), meals, sessions, checkins), [meals, sessions, checkins]);
  const p = useMemo(() => weekStats(prevEnd(), meals, sessions, checkins), [meals, sessions, checkins]);
  const sc = weekScore(w, profile, g), look = weekLook(sc), tips = weekTips(w, p, profile, g);
  const [plan, setPlan] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const wPrev = weighIns.filter((x) => x.date <= prevEnd()).sort((a, b) => b.date.localeCompare(a.date))[0]?.weightKg ?? null;
  const askPlan = async () => {
    setBusy(true);
    try {
      const ctx = buildContext({ profile, meals, sessions, workouts, weighIns });
      setPlan(await askOlos([{ role: 'user', text: `Fais mon bilan de la semaine et donne-moi un plan précis en 4 points pour la semaine prochaine (nutrition, entraînement, sommeil). Score de la semaine : ${sc.total}/100. Sommeil moyen : ${w.sleep ? dur(w.sleep) : 'non renseigné'}.` }], ctx));
    } catch { setPlan("Olos n'est pas joignable pour l'instant (clé ou connexion). Les conseils ci-dessus restent valables."); }
    setBusy(false);
  };
  const toggles = [['dailyRecap', 'Récap du soir (21 h 45)'], ['missedMeal', 'Repas oublié'], ['calorieBehind', 'Retard de calories'], ['supplements', 'Rappels compléments']] as const;
  return (
    <Scr>
      <Title>Ta semaine</Title>
      <Card glow pad={18}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Ring value={sc.total} target={100} size={120} stroke={9} color={look.color} label={String(sc.total)} sub="/100" hint="Score de la semaine" />
          <View style={{ flex: 1 }}><Text style={{ color: look.color, fontFamily: font.bold, fontSize: 20 }}>{look.label}</Text><Sub>Détail des points ci-dessous.</Sub></View>
        </View>
        <View style={{ marginTop: 12 }}>{sc.parts.map((x) => <Bar key={x.label} label={x.label} value={x.got} target={x.max} color={look.color} />)}</View>
      </Card>

      <SectionHead title="Par rapport à la semaine dernière" />
      <Card>
        <DeltaRow icon="flame" label="Calories / jour" now={w.days ? w.kcal : null} prev={p.days ? p.kcal : null} />
        <DeltaRow icon="bolt" label="Protéines / jour (g)" now={w.days ? w.protein : null} prev={p.days ? p.protein : null} />
        <DeltaRow icon="dumbbell" label="Séances" now={w.sessions} prev={p.sessions} />
        <DeltaRow icon="trophy" label="Volume (kg)" now={w.volume || null} prev={p.volume || null} />
        <DeltaRow icon="moon" label="Sommeil (h)" now={w.sleep} prev={p.sleep} dec={1} />
        <DeltaRow icon="scale" label="Poids (kg)" now={g.nowKg} prev={wPrev} dec={1} better="none" />
        <DeltaRow icon="book" label="Jours saisis" now={w.days} prev={p.days} />
      </Card>

      <SectionHead title="Pour la semaine prochaine" />
      <Card>
        {tips.map((t, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10, paddingVertical: 8 }}>
            <Icon name={t.good ? 'check' : 'bulb'} size={18} color={t.good ? c.ok : c.amber} stroke={2} />
            <Text style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 20 }}>{t.text}</Text>
          </View>))}
        <BigBtn style={{ marginTop: 10 }} icon="sparkle" title="Demander un plan à Olos" onPress={askPlan} />
        {busy && <View style={{ marginTop: 12, alignItems: 'center' }}><Loading /></View>}
        {plan && <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 21, marginTop: 12 }}>{plan}</Text>}
      </Card>

      <SectionHead title="Bilan hebdo d'Olos" />
      <Card>
        <BigBtn icon="sparkle" title="Voir le bilan de la semaine" onPress={() => navigation.navigate('BilanHebdo')} />
        <View style={{ height: 12 }} />
        <Stepper label="Jour du bilan" value={reviewSchedule(settings).day} step={1} min={0} max={6} format={(v) => DAYS_FR[v]} onChange={(v) => setSettings({ ...settings, reviewDay: v })} />
        <View style={{ height: 12 }} />
        <Stepper label="Heure du bilan" value={reviewSchedule(settings).hour} step={1} min={0} max={23} format={(v) => `${v} h`} onChange={(v) => setSettings({ ...settings, reviewHour: v })} />
        <View style={[k.deltaRow, { justifyContent: 'space-between', borderBottomWidth: 0 }]}><Text style={k.deltaLabel}>Notification du bilan</Text><Chip label={settings.reviewNotif !== false ? 'Activée' : 'Coupée'} on={settings.reviewNotif !== false} onPress={() => setSettings({ ...settings, reviewNotif: settings.reviewNotif === false })} /></View>
      </Card>

      <SectionHead title="Réglages du suivi" />
      <Card>
        {toggles.map(([key, l]) => (
          <View key={key} style={[k.deltaRow, { justifyContent: 'space-between' }]}><Text style={k.deltaLabel}>{l}</Text><Chip label={settings.notifications[key] ? 'Activé' : 'Désactivé'} on={settings.notifications[key]} onPress={() => setSettings({ ...settings, notifications: { ...settings.notifications, [key]: !settings.notifications[key] } })} /></View>))}
        <View style={{ height: 12 }} />
        <Stepper label="Objectif d'eau" value={settings.waterGoalMl} step={250} min={1000} max={6000} format={(v) => `${v} ml`} onChange={(v) => setSettings({ ...settings, waterGoalMl: v })} />
        <View style={[k.deltaRow, { justifyContent: 'space-between', borderBottomWidth: 0 }]}><Text style={k.deltaLabel}>Sons d'Olos</Text><Chip label={settings.sounds ? 'Activés' : 'Coupés'} on={settings.sounds} onPress={() => { if (!settings.sounds) play('proud', true); setSettings({ ...settings, sounds: !settings.sounds }); }} /></View>
        <View style={[k.deltaRow, { justifyContent: 'space-between', borderBottomWidth: 0 }]}><Text style={k.deltaLabel}>Tester un son</Text><Chip label="Écouter" onPress={() => play('proud', true)} /></View>
        <Text style={k.mute}>Version de l'appli : {Updates.updateId ? Updates.updateId.slice(0, 8) : 'intégrée (APK)'}</Text>
        <View style={[k.deltaRow, { justifyContent: 'space-between', borderBottomWidth: 0 }]}><Text style={k.deltaLabel}>Suggestions IA discrètes</Text><Chip label={settings.aiSuggestions ? 'Activées' : 'Coupées'} on={settings.aiSuggestions} onPress={() => setSettings({ ...settings, aiSuggestions: !settings.aiSuggestions })} /></View>
        <Text style={k.mute}>Ajustements de calories acceptés : {adjustments.filter((a) => a.accepted).length}</Text>
      </Card>
    </Scr>);
}
