import React, { useMemo, useState } from 'react';
import { Row } from '../../hubKit';
import { Dots as Loading } from '../../kit';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore, uid } from '../../store';
import { dailyTargets, today, volume } from '../../lib/nutrition';
import { kcalByDay, lastDays, macroAvg, waterOn, foodWaterOn } from '../../lib/progress';
import { dur, fnum, frDate, goalInfo, prevEnd, weekLook, strengthRecords, weekScore, weekStats, weekTips } from '../../lib/suivi';
import { buildContext } from '../../lib/context';
import { askOlos } from '../../services/olos';
import { DAYS_FR, reviewSchedule } from '../../lib/weeklyReview';
import { dailyAt, cancel } from '../../services/notify';
import { Bar, Card, Chip, Input, c, font, s } from '../../ui';
import { ScoreScene, Sheet } from '../../progress/scenes';
import { ForceScene, NutritionScene } from '../../progress/decors';
import { VolumeBars } from '../../progress/VolumeBars';
import { LEVELS, STRENGTH_LIFTS, strengthLevel } from '../../lib/strength';
import { EmptyPreview } from '../../progress/EmptyPreview';
import { targetAvg } from '../../lib/targets';
import { PAGE_END } from '../../lib/pageEnd';
import { Icon } from '../../icons';
import { BigBtn, IconBtn, SectionHead, Stepper, Thumb } from '../../sport/kit';
import { Area, DeltaRow, Sub, k } from '../../progress/kit';
import * as Updates from 'expo-updates';
import { play } from '../../orb/sounds';

const nk = (n: number) => Math.round(n).toLocaleString('fr-FR');
const Scr = ({ children }: { children: React.ReactNode }) => <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>;

/** Page Nutrition : calories, macros et hydratation de la semaine. */
export function NutritionPage() {
  const { meals, profile, water, settings, sessions, workouts } = useStore();
  const days = lastDays(7), t = targetAvg(profile, days, sessions, workouts), a = macroAvg(meals, days);
  const kcals = kcalByDay(meals, days);
  const lab = days.map((d) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'narrow' }));
  const now = waterOn(water) + foodWaterOn(meals), L = (ml: number) => `${fnum(ml / 1000, 1)} L`;
  return (
    <Scr>
      <NutritionScene target={t.kcal} avg={a.kcal} waterGoal={settings.waterGoalMl} waterText={`${L(now)} sur ${L(settings.waterGoalMl)} aujourd'hui`}
        macros={[{ label: 'Protéines', value: a.protein, target: t.protein, color: c.p }, { label: 'Glucides', value: a.carbs, target: t.carbs, color: c.g }, { label: 'Lipides', value: a.fat, target: t.fat, color: c.l }]}
        days={days.map((d, i) => ({ key: d, short: lab[i].toUpperCase(), long: frDate(d, { weekday: 'long', day: 'numeric', month: 'long' }), kcal: kcals[i], water: waterOn(water, d) + foodWaterOn(meals, d) }))} />
      <View style={{ paddingBottom: PAGE_END, gap: 10 }}>
        <Sub>{a.days} jour{a.days > 1 ? 's' : ''} noté{a.days > 1 ? 's' : ''} sur {a.span} (aujourd'hui n'est pas compté dans la moyenne). Les pointillés marquent tes objectifs ; touche un jour pour voir ses calories et son eau.</Sub>
        <Sub>Eau d'aujourd'hui : {L(now)}, dont {L(foodWaterOn(meals))} dans tes aliments.</Sub>
      </View>
    </Scr>);
}

/** Page Force : records estimés (1RM) et volume des séances. */
export function ForcePage({ navigation }: any) {
  const { sessions, profile, weighIns } = useStore();
  const { width } = useWindowDimensions(); const cw = width - 32;
  const recs = strengthRecords(sessions);
  // le niveau n'existe que pour les cinq mouvements comparés ; sinon la plaque annonce juste le record
  const lift = STRENGTH_LIFTS.find((l) => l.id === recs[0]?.id);
  const level = lift ? LEVELS[strengthLevel(lift.id, profile.sex, goalInfo(profile, weighIns).nowKg, recs[0].best1rm).level] : undefined;
  const vol = sessions.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(-12).map((x) => ({ label: frDate(x.date), v: Math.round(volume(x)) }));
  return (
    <Scr>
      <ForceScene name={recs[0]?.name} kg={recs[0]?.best1rm} level={level} />
      <Sheet>
      <Card pad={14}><Row first title="Niveau de force" sub="Débutant ou élite, à ton poids" color={c.mint} onPress={() => navigation.navigate('NiveauForce')} /></Card>
      <SectionHead title="Mes meilleures charges" />
      {recs.length ? <Text style={[k.mute, { marginTop: -4, marginBottom: 10 }]}>À droite : ta charge maximale estimée pour une seule répétition, et ton gain depuis le début.</Text> : null}
      {!recs.length && <EmptyPreview title="Ton premier record" body="Note une série avec une charge : Holmos estime ta charge maximale pour une seule répétition, et suit ta progression." action="Lancer une séance" onAction={() => navigation.popTo('Tabs', { screen: 'Sport' })} preview={[{ label: 'Développé couché', pct: 0.45 }, { label: 'Squat', pct: 0.7 }, { label: 'Rowing barre', pct: 0.55 }]} />}
      {recs.slice(0, 12).map((r) => (
        <Card key={r.id} pad={12}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Thumb id={r.id} size={54} />
            <View style={{ flex: 1 }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }} numberOfLines={1}>{r.name}</Text><Text style={k.mute}>Plus lourd : {fnum(r.heaviest)} kg, {frDate(r.lastDate)}</Text></View>
            <View style={{ alignItems: 'flex-end' }}><Text style={{ color: c.text, fontFamily: font.bold, fontSize: 18 }}>{Math.round(r.best1rm)} kg</Text><Text style={{ color: r.best1rm > r.first1rm + 0.5 ? c.accentSoft : c.mute, fontFamily: font.medium, fontSize: 11 }}>{r.best1rm > r.first1rm + 0.5 ? `+${Math.round(r.best1rm - r.first1rm)} kg` : '1RM estimé'}</Text></View>
          </View>
        </Card>))}
      {vol.length > 1 && <Card><Text style={{ color: c.text, fontFamily: font.display, fontSize: 19 }}>Volume par séance (kg)</Text><VolumeBars pts={vol} width={cw} /></Card>}
      </Sheet>
    </Scr>);
}

/** Page Bilan : score, comparaison avec la semaine précédente, conseils, plan d'Olos, réglages du suivi. */
export function BilanPage({ navigation }: any) {
  const st = useStore();
  const { profile, meals, sessions, checkins, weighIns, workouts, settings, setSettings, adjustments } = st;
  const g = useMemo(() => goalInfo(profile, weighIns), [profile, weighIns]);
  const w = useMemo(() => weekStats(today(), meals, sessions, checkins), [meals, sessions, checkins]);
  const p = useMemo(() => weekStats(prevEnd(), meals, sessions, checkins), [meals, sessions, checkins]);
  const tw = useMemo(() => targetAvg(profile, lastDays(7), sessions, workouts), [profile, sessions, workouts]);
  const sc = weekScore(w, profile, g, tw), look = weekLook(sc), tips = weekTips(w, p, profile, g, tw);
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
  return (
    <Scr>
      <ScoreScene score={sc.total} color={look.color} label={w.days || w.sessions ? look.label : 'À remplir'} sub={w.days || w.sessions ? 'Tes 7 derniers jours, points détaillés ci-dessous.' : 'Note tes repas et tes séances : ta note se construit ici.'} />
      <Sheet>
      <Card>
        <View>{sc.parts.map((x) => <Bar key={x.label} label={x.label} value={x.got} target={x.max} color={c.accentSoft} />)}</View>
      </Card>

      <SectionHead title="Par rapport aux 7 jours d'avant" />
      <Card>
        <DeltaRow icon="flame" label="Calories / jour" now={w.days ? w.kcal : null} prev={p.days ? p.kcal : null} />
        <DeltaRow icon="bolt" label="Protéines / jour (g)" now={w.days ? w.protein : null} prev={p.days ? p.protein : null} />
        <DeltaRow icon="dumbbell" label="Séances" now={w.sessions} prev={p.sessions} />
        <DeltaRow icon="trophy" label="Volume (tonnes)" now={w.volume ? w.volume / 1000 : null} prev={p.volume ? p.volume / 1000 : null} dec={1} />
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

      <SectionHead title="Réglages" />
      <Card>
        <Pressable accessibilityRole="button" onPress={() => navigation.navigate('CompteNotifs')} style={k.deltaRow}><Icon name="bell" size={18} color={c.accentSoft} /><Text style={k.deltaLabel}>Rappels et notifications</Text><Icon name="chevron" size={16} color={c.mute} /></Pressable>
        <Pressable accessibilityRole="button" onPress={() => navigation.navigate('ComptePrefs')} style={[k.deltaRow, { borderBottomWidth: 0 }]}><Icon name="drop" size={18} color={c.cyan} /><Text style={k.deltaLabel}>Objectif d'eau, sons, affichage</Text><Icon name="chevron" size={16} color={c.mute} /></Pressable>
      </Card>
      </Sheet>
    </Scr>);
}
