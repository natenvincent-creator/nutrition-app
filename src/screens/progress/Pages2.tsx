import React, { useMemo, useState } from 'react';
import { Dots as Loading } from '../../kit';
import { Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore, uid } from '../../store';
import { dailyTargets, today, volume } from '../../lib/nutrition';
import { kcalByDay, lastDays, macroAvg, waterOn, foodWaterOn } from '../../lib/progress';
import { dur, fnum, frDate, goalInfo, prevEnd, weekLook, strengthRecords, weekScore, weekStats, weekTips } from '../../lib/suivi';
import { buildContext } from '../../lib/context';
import { askOlos } from '../../services/olos';
import { DAYS_FR, reviewSchedule } from '../../lib/weeklyReview';
import { dailyAt, cancel } from '../../services/notify';
import { BarChart } from '../../charts';
import { Bar, Card, Chip, Input, c, font, s } from '../../ui';
import { Ring } from '../../Ring';
import { Icon } from '../../icons';
import { BigBtn, IconBtn, SectionHead, Stepper, Thumb } from '../../sport/kit';
import { Area, DeltaRow, Sub, Title, k } from '../../progress/kit';
import * as Updates from 'expo-updates';
import { play } from '../../orb/sounds';

const Scr = ({ children }: { children: React.ReactNode }) => <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>;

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
