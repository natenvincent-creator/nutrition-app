import { TAB_END } from '../lib/pageEnd';
import { signedRate } from '../lib/goal';
import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore, uid } from '../store';
import { dailyTargets, today } from '../lib/nutrition';
import { Card, PressScale, c, font, s } from '../ui';
import { Icon } from '../icons';
import { TimeTravel } from '../progress/TimeTravel';
import { AdviceCard, Leaves } from '../progress/WeekAdvice';
import { WeekRings } from '../progress/WeekRings';
import { leaves, voyage, weekAdvice } from '../lib/voyage';
import { useStagePerch } from '../orb/StageOlos';
import { AddedBar } from '../home/parts';
import { BigBtn, Stepper } from '../sport/kit';
import { Area } from '../progress/kit';
import { trackLook, bmi, bmiZone, dur, fnum, frDate, goalInfo, prevEnd, weekLook, sleepHours, strengthRecords, weekScore, weekStats, weekTips } from '../lib/suivi';
import { targetAvg, targetOn } from '../lib/targets';
import { weightTrend, lastDays, weekToDate } from '../lib/progress';
import { compositions } from '../lib/bodyfat';
import { hSuccess } from '../haptics';
import { useOrbActions } from '../orb/OrbContext';
import { Head, Seg, h } from '../hubKit';
import * as HubArt from '../sport/HubArt';
import { BigTile, TileGrid } from '../sport/HubArt';
import { PageHeader } from '../kit';
import { monthLabel, retroMonth } from '../lib/retro';
import { AccountButton } from '../AccountButton';
import { makeWeighIn, weighHint } from '../lib/weighRoutine';

type Period = '7' | '30' | '90' | 'all';
const PERIODS: { v: Period; l: string }[] = [{ v: '7', l: '7 j' }, { v: '30', l: '30 j' }, { v: '90', l: '3 mois' }, { v: 'all', l: 'Tout' }];
const dayShift = (d: string, n: number) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

/** Onglet Progrès : voyage dans le temps, un seul conseil, actions, régularité, puis les chiffres de la période, la courbe, le score, la force et les mensurations. */
export default function Progress({ navigation }: any) {
  const { profile, setProfile, weighIns, setWeighIns, meals, sessions, measures, checkins, supplements, suppLogs, workouts, adjustments, setAdjustments, settings } = useStore();
  const { say } = useOrbActions();
  const { width } = useWindowDimensions();
  const g = useMemo(() => goalInfo(profile, weighIns), [profile, weighIns]);
  const go = (r: string) => () => navigation.navigate(r);
  const td = today();
  const firstDate = [...weighIns.map((w) => w.date), ...meals.map((m) => m.date)].sort()[0] ?? td;
  const from = dayShift(td, -30);

  // chiffres clés et leur évolution sur la période
  const series = useMemo(() => weightTrend(weighIns).series, [weighIns]);
  const inP = series.filter((p) => p.date >= from);
  const before = series.filter((p) => p.date <= from).pop() ?? inP[0];
  const dWeight = before && inP.length ? g.nowKg - before.w : null; // pesée contre pesée (avant : pesée contre tendance, d'où un écart de 0,5 kg entre pages)
  const weightAt = (d: string) => (weighIns.filter((x) => x.date <= d).sort((a, z) => z.date.localeCompare(a.date))[0] ?? weighIns[0])?.weightKg ?? profile.weightKg;
  const comp = compositions(profile, measures, weightAt), lastComp = comp[comp.length - 1];
  const compFrom = comp.filter((x) => x.date <= from).pop() ?? comp[0];
  const wk = useMemo(() => weekStats(td, meals, sessions, checkins), [meals, sessions, checkins, td]);
  const pw = useMemo(() => weekStats(prevEnd(), meals, sessions, checkins), [meals, sessions, checkins]);
  const tw = useMemo(() => targetAvg(profile, lastDays(7, td), sessions, workouts), [profile, sessions, workouts, td]), tpw = useMemo(() => targetAvg(profile, lastDays(7, prevEnd()), sessions, workouts), [profile, sessions, workouts]);
  const score = weekScore(wk, profile, g, tw), prevScore = weekScore(pw, profile, g, tpw), look = weekLook(score), tr = trackLook(g);
  const scored = wk.days >= 3 || sessions.length > 0 || weighIns.length > 1;
  const tip = weekTips(wk, pw, profile, g, tw).find((t) => !t.good && !/kcal/.test(t.text)); // les calories ont déjà leur conseil, plus haut
  const rm = useMemo(() => retroMonth(td, { meals, sessions, weighIns, profile }), [meals.length, sessions.length, weighIns.length]);
  const trip = useMemo(() => voyage(profile, g), [profile, g]);
  const lastYes = adjustments.filter((x) => x.accepted).map((x) => x.weekStart).sort().pop();
  const kept = adjustments.some((x) => x.accepted === false && x.weekStart > dayShift(td, -7));
  const adv = useMemo(() => weekAdvice({ profile, meals, sessions, workouts, weighIns, checkins, adjustedOn: lastYes }, td), [profile, meals, sessions, workouts, weighIns, checkins, lastYes, td]);
  const [undo, setUndo] = useState<{ text: string; back: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const offer = (text: string, back: () => void) => { clearTimeout(timer.current); setUndo({ text, back }); timer.current = setTimeout(() => setUndo(null), 9000); };
  /** Réponse au conseil : gardée une semaine, annulable tout de suite. */
  const answer = (yes: boolean) => {
    if (adv.delta == null || adv.from == null || adv.to == null) return;
    const id = uid(), before = profile.kcalAdjust;
    setAdjustments((p) => [...p, { id, weekStart: td, fromKcal: adv.from!, proposedKcal: adv.to!, accepted: yes }]);
    if (yes) setProfile({ ...profile, kcalAdjust: (profile.kcalAdjust ?? 0) + adv.delta }); hSuccess();
    offer(yes ? `Objectif : ${adv.to.toLocaleString('fr-FR')} kcal par jour` : 'Rythme gardé cette semaine', () => { setAdjustments((p) => p.filter((x) => x.id !== id)); if (yes) setProfile({ ...profile, kcalAdjust: before }); });
  };
  const rings = useMemo(() => {
    const days = weekToDate(td), tgt = dailyTargets(profile).protein;
    const protDays = days.filter((d) => { const ms = meals.filter((m) => m.date === d); return ms.length > 0 && ms.reduce((t, m) => t + m.protein, 0) >= tgt * 0.9; }).length;
    const weighs = weighIns.filter((w) => days.includes(w.date)).length;
    return [
      { key: 'sessions', label: 'Séances', done: sessions.filter((x) => days.includes(x.date)).length, goal: profile.about?.sessionsPerWeek ?? 4, color: c.accentSoft },
      { key: 'weigh', label: 'Pesées', done: weighs, goal: 2, color: c.cyan },
      { key: 'protein', label: 'Jours de protéines', done: protDays, goal: 7, color: c.amber },
    ];
  }, [td, meals, weighIns, profile, sessions]);
  const olos = useStagePerch('Progrès'), top = useRef(0);
  const b = bmi(g.nowKg, profile.heightCm), bz = bmiZone(b);
  const recs = strengthRecords(sessions).slice(0, 3);
  const night = checkins.slice().sort((a, z) => z.date.localeCompare(a.date)).find((x) => sleepHours(x) != null);
  const nSupp = supplements.filter((x) => suppLogs.some((l) => l.supplementId === x.id && l.date === td)).length;
  const photos = measures.filter((m) => m.photoUri).length;

  // régularité : chaque jour des 5 dernières semaines, plus ou moins proche de l'objectif calorique
  const reg = useMemo(() => leaves(meals, (d) => targetOn(profile, d, sessions, workouts).kcal, td), [meals, profile, sessions, workouts, td]);

  // mensurations : dernière mesure comparée au début de la période
  const ms = measures.slice().sort((a, z) => a.date.localeCompare(z.date));
  const lastM = ms[ms.length - 1], fromM = ms.filter((m) => m.date <= from).pop() ?? ms[0];
  const mRows = lastM ? ([['Bras', 'armCm'], ['Poitrine', 'chestCm'], ['Taille', 'waistCm'], ['Cuisse', 'thighCm']] as const).filter(([, key]) => lastM[key] != null) : [];

  const Metric = ({ l, v, u, d, onPress }: { l: string; v: string; u?: string; d?: React.ReactNode; onPress?: () => void }) => (
    <View style={st.metric}>
      <Text style={h.muted}>{l}</Text>
      <Text style={st.mv}>{v}{u ? <Text style={st.mu}>{u}</Text> : null}</Text>
      {d ?? <Text style={[h.muted, { fontSize: 11.5 }]}> </Text>}
    </View>);

  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: TAB_END }} showsVerticalScrollIndicator={false} scrollEventThrottle={80} onScroll={(e) => olos.scroll(e.nativeEvent.contentOffset.y)}>
      <PageHeader title="Progrès" sub={`Objectif ${fnum(g.targetKg)} kg`} right={<AccountButton />} />
      <View onLayout={(e) => { top.current = e.nativeEvent.layout.y; }}><TimeTravel v={trip} start={g.startKg} target={g.targetKg} onOlos={(x, y) => olos.spot(x, top.current + y)} /></View>

      <WeekRings rings={rings} />

      {undo ? <AddedBar text={undo.text} onUndo={() => { clearTimeout(timer.current); undo.back(); setUndo(null); }} /> : null}
      {adv.kind === 'change' && kept ? null : (
        <AdviceCard a={adv}
          main={adv.kind === 'change' ? { title: 'Ajuster mon objectif', go: () => answer(true) } : adv.kind === 'weigh' ? { title: 'Me peser', go: () => navigation.navigate('ProgPoids', { weigh: true }) } : adv.kind === 'log' || adv.kind === 'eat' ? { title: 'Noter un repas', go: () => navigation.navigate('Journal') } : adv.kind === 'reached' ? { title: 'Choisir mon prochain objectif', go: go('ProgPoids') } : undefined}
          second={adv.kind === 'change' ? { title: 'Garder ce rythme', go: () => answer(false) } : undefined} />)}

      <Head title="Tout le suivi" />
      <TileGrid>
        <BigTile title="Mes chiffres" value={scored ? `${score.total}/100` : undefined} sub={scored ? 'Score, régularité, rétro du mois' : 'Score après 3 jours'} color={c.accentSoft} onPress={go('ProgResume')}><HubArt.Chiffres color={c.accentSoft} score={scored ? score.total : null} /></BigTile>
        <BigTile title="Poids" value={`${fnum(g.nowKg)} kg`} sub={`Objectif ${fnum(g.targetKg)} kg, courbe détaillée`} color={c.cyan} onPress={go('ProgPoids')}><HubArt.Poids color={c.cyan} /></BigTile>
        <BigTile title="Corps" value={lastComp ? `${fnum(lastComp.fatPct)} %` : undefined} sub={photos ? `Mesures, ${photos} photo${photos > 1 ? 's' : ''} avant / après` : 'Mesures et photos avant / après'} color={c.coral} onPress={go('ProgCorps')}><HubArt.Corps color={c.coral} /></BigTile>
        <BigTile title="Nutrition" value={wk.days ? `${wk.kcal.toLocaleString('fr-FR')} kcal` : undefined} sub={wk.days ? `Moyenne par jour noté (hors aujourd'hui), protéines ${wk.protein} g` : 'Calories et macronutriments'} color={c.orange} onPress={go('ProgNutrition')}><HubArt.Nutrition color={c.orange} /></BigTile>
        <BigTile title="Sommeil" value={night ? dur(sleepHours(night)!) : undefined} sub={night ? 'Dernière nuit' : 'Nuit, humeur, énergie'} color={c.indigo} onPress={go('ProgSommeil')}><HubArt.Sommeil color={c.indigo} /></BigTile>
        <BigTile title="Force" value={recs[0] ? `${fnum(recs[0].best1rm)} kg` : undefined} sub={recs[0] ? `${recs[0].name}, maximum estimé` : 'Records et niveau de force'} color={c.amber} onPress={go('ProgForce')}><HubArt.Force color={c.amber} /></BigTile>
      </TileGrid>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  weigh: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.09)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginBottom: 12 },
  metric: { width: '32%', padding: 11, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.075)', backgroundColor: c.card },
  mv: { color: c.text, fontFamily: font.num, fontSize: 23, marginVertical: 3 },
  mu: { color: c.mute, fontFamily: font.regular, fontSize: 11 },
  big: { color: c.text, fontFamily: font.num, fontSize: 26 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  setL: { width: 104, color: c.text, fontFamily: font.regular, fontSize: 12.5 },
  setN: { width: 38, textAlign: 'right', color: c.mute, fontFamily: font.regular, fontSize: 12 },
  tip: { color: '#C9C3DA', fontFamily: font.regular, fontSize: 13, lineHeight: 19, marginTop: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.09)' },
});
