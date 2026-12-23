import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore, uid } from '../store';
import { dailyTargets, today } from '../lib/nutrition';
import { Card, PressScale, c, font, s } from '../ui';
import { Icon } from '../icons';
import { SerreProgres } from '../serrePages';
import { BigBtn, Pill, Stepper } from '../sport/kit';
import { Area } from '../progress/kit';
import { TRACK_TEXT, bmi, bmiZone, dur, fnum, frDate, goalInfo, prevEnd, scoreLook, sleepHours, strengthRecords, weekScore, weekStats, weekTips } from '../lib/suivi';
import { weightTrend } from '../lib/progress';
import { compositions } from '../lib/bodyfat';
import { hSuccess } from '../haptics';
import { useOrbActions } from '../orb/OrbContext';
import { Bar, Delta, Head, QuickRow, Row, Seg, h } from '../hubKit';
import { PageHeader } from '../kit';
import { MachineAVoyager } from '../Gadgets';
import { forecast } from '../lib/forecast';
import { monthLabel, retroMonth } from '../lib/retro';
import { AccountButton } from '../AccountButton';

type Period = '7' | '30' | '90' | 'all';
const PERIODS: { v: Period; l: string }[] = [{ v: '7', l: '7 j' }, { v: '30', l: '30 j' }, { v: '90', l: '3 mois' }, { v: 'all', l: 'Tout' }];
const dayShift = (d: string, n: number) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

/** Onglet Progrès : actions en haut, période au choix, chiffres clés avec leur évolution, courbe, régularité, score, force, mensurations. */
export default function Progress({ navigation }: any) {
  const { profile, setProfile, weighIns, setWeighIns, meals, sessions, measures, checkins, supplements, suppLogs } = useStore();
  const { say } = useOrbActions();
  const { width } = useWindowDimensions();
  const [period, setPeriod] = useState<Period>('30');
  const [weighOpen, setWeighOpen] = useState(false);
  const g = useMemo(() => goalInfo(profile, weighIns), [profile, weighIns]);
  const [kg, setKg] = useState(Math.round(g.nowKg * 10) / 10);
  const go = (r: string) => () => navigation.navigate(r);
  const td = today();
  const firstDate = [...weighIns.map((w) => w.date), ...meals.map((m) => m.date)].sort()[0] ?? td;
  const from = period === 'all' ? firstDate : dayShift(td, -Number(period));

  // chiffres clés et leur évolution sur la période
  const series = useMemo(() => weightTrend(weighIns).series, [weighIns]);
  const inP = series.filter((p) => p.date >= from);
  const before = series.filter((p) => p.date <= from).pop() ?? inP[0];
  const dWeight = before && inP.length ? g.nowKg - before.t : null;
  const weightAt = (d: string) => (weighIns.filter((x) => x.date <= d).sort((a, z) => z.date.localeCompare(a.date))[0] ?? weighIns[0])?.weightKg ?? profile.weightKg;
  const comp = compositions(profile, measures, weightAt), lastComp = comp[comp.length - 1];
  const compFrom = comp.filter((x) => x.date <= from).pop() ?? comp[0];
  const wk = useMemo(() => weekStats(td, meals, sessions, checkins), [meals, sessions, checkins, td]);
  const pw = useMemo(() => weekStats(prevEnd(), meals, sessions, checkins), [meals, sessions, checkins]);
  const score = weekScore(wk, profile, g), prevScore = weekScore(pw, profile, g), look = scoreLook(score.total), tr = TRACK_TEXT[g.onTrack];
  const scored = wk.days >= 3 || sessions.length > 0 || weighIns.length > 1;
  const tip = weekTips(wk, pw, profile, g).find((t) => !t.good);
  const rm = useMemo(() => retroMonth(td, { meals, sessions, weighIns, profile }), [meals.length, sessions.length, weighIns.length]);
  const fc = useMemo(() => forecast(profile, weighIns), [profile, weighIns]);
  const b = bmi(g.nowKg, profile.heightCm), bz = bmiZone(b);
  const recs = strengthRecords(sessions).slice(0, 3);
  const night = checkins.slice().sort((a, z) => z.date.localeCompare(a.date)).find((x) => sleepHours(x) != null);
  const nSupp = supplements.filter((x) => suppLogs.some((l) => l.supplementId === x.id && l.date === td)).length;
  const photos = measures.filter((m) => m.photoUri).length;

  // régularité : chaque jour des 5 dernières semaines, objectif calorique atteint ou non
  const kTarget = dailyTargets(profile).kcal;
  const cal = useMemo(() => {
    const start = new Date(td + 'T12:00:00'); const dow = (start.getDay() + 6) % 7;
    const first = dayShift(td, -dow - 28);
    return Array.from({ length: 35 }, (_, i) => {
      const d = dayShift(first, i); if (d > td) return { d, k: 'future' as const };
      const kcal = meals.filter((m) => m.date === d).reduce((a, m) => a + m.kcal, 0);
      const r = kcal / kTarget;
      return { d, k: !kcal ? 'none' as const : Math.abs(1 - r) <= 0.1 ? 'ok' as const : Math.abs(1 - r) <= 0.2 ? 'near' as const : 'far' as const };
    });
  }, [meals, kTarget, td]);
  const okDays = cal.filter((x) => x.k === 'ok').length, countDays = cal.filter((x) => x.k !== 'future').length;
  const CAL = { ok: 'rgba(143,217,182,0.6)', near: 'rgba(233,184,114,0.55)', far: 'rgba(240,138,108,0.55)', none: 'rgba(255,255,255,0.05)', future: 'transparent' };

  // mensurations : dernière mesure comparée au début de la période
  const ms = measures.slice().sort((a, z) => a.date.localeCompare(z.date));
  const lastM = ms[ms.length - 1], fromM = ms.filter((m) => m.date <= from).pop() ?? ms[0];
  const mRows = lastM ? ([['Bras', 'armCm'], ['Poitrine', 'chestCm'], ['Taille', 'waistCm'], ['Cuisse', 'thighCm']] as const).filter(([, key]) => lastM[key] != null) : [];

  const weigh = () => {
    setWeighIns((p) => [...p.filter((x) => x.date !== td), { id: uid(), date: td, weightKg: kg }]);
    setProfile({ ...profile, weightKg: kg }); hSuccess(); setWeighOpen(false); say(`Pesée enregistrée : ${fnum(kg)} kg.`, 'ok');
  };

  const Metric = ({ l, v, u, d, onPress }: { l: string; v: string; u?: string; d?: React.ReactNode; onPress?: () => void }) => (
    <View style={st.metric}>
      <Text style={h.muted}>{l}</Text>
      <Text style={st.mv}>{v}{u ? <Text style={st.mu}>{u}</Text> : null}</Text>
      {d ?? <Text style={[h.muted, { fontSize: 11.5 }]}> </Text>}
    </View>);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
      <PageHeader title="Progrès" sub={`Objectif ${fnum(g.targetKg)} kg`} right={<AccountButton />} />
      <SerreProgres start={g.startKg} now={g.nowKg} target={g.targetKg}>
        <Text style={{ color: c.text, fontFamily: font.display, fontSize: 17, marginTop: 8 }}>{Math.abs(g.leftKg) < 0.1 ? 'Objectif atteint' : `Encore ${fnum(Math.abs(g.leftKg))} kg`}</Text>
        <View style={{ flexDirection: 'row', marginTop: 8 }}><Pill text={tr.label} color={tr.color} /></View>
      </SerreProgres>

      {rm ? <PressScale onPress={() => navigation.navigate('RetroMois', { month: rm })}><Card pad={14} accent={c.accentSoft}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="sparkle" size={20} color={c.accentSoft} /><View style={{ flex: 1 }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Rétro de {monthLabel(rm)}</Text><Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>Ton mois en stories : calories, séances, records, poids.</Text></View><Icon name="chevron" size={18} color={c.mute} /></View></Card></PressScale> : null}
      {fc ? <MachineAVoyager fc={fc} /> : null}

      <Card pad={14}>
        <QuickRow color={c.accentSoft} items={[
          { label: 'Me peser', icon: 'scale', onPress: () => setWeighOpen((x) => !x) },
          { label: 'Mesures', icon: 'ruler', onPress: go('ProgCorps') },
          { label: 'Photo', icon: 'image', onPress: go('ProgPhotos') },
          { label: 'Ma nuit', icon: 'moon', onPress: go('ProgSommeil') },
          { label: 'Compléments', icon: 'pill', onPress: go('ProgSuppl') },
        ]} />
        {weighOpen ? (
          <View style={st.weigh}>
            <Stepper value={kg} onChange={setKg} step={0.1} min={30} max={250} format={(v) => `${fnum(v)} kg`} />
            <BigBtn style={{ flex: 1 }} icon="check" title="Enregistrer" onPress={weigh} />
          </View>) : null}
      </Card>

      <Seg value={period} options={PERIODS} onChange={setPeriod} />

      <View style={st.grid}>
        <Metric l="Poids" v={fnum(g.nowKg)} u=" kg" d={<Delta v={dWeight} unit=" kg" good={g.targetKg >= g.startKg ? 'up' : 'down'} />} />
        <Metric l="Rythme" v={g.rate != null ? `${g.rate >= 0 ? '+' : ''}${fnum(g.rate, 1)}` : '–'} u=" kg/sem" d={<Text style={[h.muted, { fontSize: 11.5, color: tr.color }]}>visé {profile.gainKgPerWeek >= 0 ? '+' : ''}{fnum(profile.gainKgPerWeek, 2)}</Text>} />
        <Metric l="Masse maigre" v={lastComp ? fnum(lastComp.leanKg) : '–'} u={lastComp ? ' kg' : ''} d={lastComp && compFrom ? <Delta v={lastComp.leanKg - compFrom.leanKg} unit=" kg" /> : <Text style={[h.muted, { fontSize: 11.5 }]}>Mensurations</Text>} />
        <Metric l="Masse grasse" v={lastComp ? fnum(lastComp.fatPct) : '–'} u={lastComp ? ' %' : ''} d={lastComp && compFrom ? <Delta v={lastComp.fatPct - compFrom.fatPct} unit=" pt" good="down" /> : <Text style={[h.muted, { fontSize: 11.5 }]}>Mensurations</Text>} />
        <Metric l="IMC" v={fnum(b)} d={<Text style={[h.muted, { fontSize: 11.5, color: bz.color }]}>{bz.label}</Text>} />
        <Metric l="Score" v={scored ? String(score.total) : '–'} u={scored ? '/100' : ''} d={scored ? <Delta v={score.total - prevScore.total} digits={0} /> : <Text style={[h.muted, { fontSize: 11.5 }]}>Après 3 jours</Text>} />
      </View>

      <Card pad={16}>
        <View style={st.between}><Text style={st.cardT}>Poids et tendance</Text>{g.etaDate ? <Text style={h.muted}>Arrivée vers {frDate(g.etaDate, { month: 'long', year: 'numeric' })}</Text> : null}</View>
        <Area pts={(inP.length >= 2 ? inP : series.slice(-2)).map((p) => ({ label: frDate(p.date), v: p.t }))} width={width - 64} height={160} target={g.targetKg} unit=" kg" id="hub" />
        <Text style={[h.muted, { marginTop: 6 }]}>{tr.text}</Text>
      </Card>

      <Head title="Régularité" badge="Nouveau" action={`Objectif calorique : ${okDays} / ${countDays} j`} />
      <Card pad={14}>
        {!meals.length ? <Text style={[h.muted, { marginBottom: 10, lineHeight: 18 }]}>Note tes repas : chaque jour se colorera selon que tu atteins ton objectif calorique ou non.</Text> : null}
        <View style={st.calHead}>{'LMMJVSD'.split('').map((x, i) => <Text key={i} style={st.calL}>{x}</Text>)}</View>
        <View style={st.cal}>{cal.map((x) => <View key={x.d} style={[st.calD, { backgroundColor: CAL[x.k] }, x.d === td && st.calToday]} />)}</View>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
          {[['Atteint', CAL.ok], ['Proche', CAL.near], ['Loin', CAL.far], ['Rien noté', 'rgba(255,255,255,0.12)']].map(([l, col]) => (
            <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: col }} /><Text style={[h.muted, { fontSize: 11.5 }]}>{l}</Text></View>))}
        </View>
      </Card>

      <Head title="Score de la semaine" action="Bilan et conseils" onAction={go('ProgBilan')} />
      {scored ? <Card pad={14} accent={look.color}>
        <View style={[st.between, { marginBottom: 8 }]}><Text style={[st.cardT, { color: look.color }]}>{look.label}</Text><Text style={st.big}>{score.total}<Text style={st.mu}>/100</Text></Text></View>
        {score.parts.map((p) => (
          <View key={p.label} style={st.setRow}>
            <Text style={st.setL}>{p.label}</Text>
            <View style={{ flex: 1 }}><Bar pct={p.got / p.max} color={p.got / p.max >= 0.75 ? c.mint : p.got / p.max >= 0.45 ? c.accentSoft : c.amber} /></View>
            <Text style={st.setN}>{p.got}/{p.max}</Text>
          </View>))}
        {tip ? <Text style={st.tip}>À faire : {tip.text}</Text> : null}
      </Card> : (
      <Card pad={14}>
        <Text style={st.cardT}>Ton score arrive bientôt</Text>
        <Text style={[h.muted, { marginTop: 4, lineHeight: 18 }]}>Note tes repas pendant 3 jours, ou fais une séance : Holmos calculera ton score sur 100 (calories, protéines, séances, sommeil et poids) et te donnera tes conseils de la semaine.</Text>
      </Card>)}

      {recs.length ? (<>
        <Head title="Force" action="Tout voir" onAction={go('ProgForce')} />
        <Card pad={14}>
          {recs.map((r, i) => <Row key={r.id} first={i === 0} color={c.amber} title={r.name} sub={`1RM estimé · ${frDate(r.lastDate)}`} right={`${fnum(r.best1rm)} kg`} rightSub={<Delta v={r.best1rm - r.first1rm} unit=" kg" />} onPress={go('ProgForce')} />)}
        </Card></>) : null}

      {mRows.length ? (<>
        <Head title="Mensurations" action="Tout voir" onAction={go('ProgCorps')} />
        <Card pad={14}>
          {mRows.map(([l, key], i) => <Row key={l} first={i === 0} color={c.cyan} title={l} right={`${fnum(lastM![key]!)} cm`} rightSub={fromM && fromM[key] != null && fromM !== lastM ? <Delta v={lastM![key]! - fromM[key]!} unit=" cm" good={key === 'waistCm' ? 'none' : 'up'} /> : undefined} />)}
        </Card></>) : null}

      <Card pad={14}>
        <Row first title="Sommeil" sub={night ? `Dernière nuit · ${dur(sleepHours(night)!)}` : 'Nuit, humeur, énergie'} color={c.indigo} onPress={go('ProgSommeil')} />
        <Row title="Nutrition détaillée" sub={wk.days ? `Moyenne 7 j · ${wk.kcal} kcal · P${wk.protein} g` : 'Calories et macronutriments'} color={c.orange} onPress={go('ProgNutrition')} />
        <Row title="Photos avant / après" sub={`${photos} photo${photos > 1 ? 's' : ''}, protégées`} color={c.coral} onPress={go('ProgPhotos')} />
        <Row title="Compléments" sub={supplements.length ? `${nSupp} / ${supplements.length} pris aujourd'hui` : 'Rappels et suivi du jour'} color={c.mint} onPress={go('ProgSuppl')} />
        <Row title="Bilan et réglages du suivi" sub="Conseils, eau, rappels" onPress={go('ProgBilan')} />
      </Card>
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
  calHead: { flexDirection: 'row', marginBottom: 6 },
  calL: { flex: 1, textAlign: 'center', color: c.mute, fontFamily: font.regular, fontSize: 11 },
  cal: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 5 },
  calD: { width: '13%', marginHorizontal: '0.64%', aspectRatio: 1, borderRadius: 6 },
  calToday: { borderWidth: 1.5, borderColor: c.accentSoft },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  setL: { width: 104, color: c.text, fontFamily: font.regular, fontSize: 12.5 },
  setN: { width: 38, textAlign: 'right', color: c.mute, fontFamily: font.regular, fontSize: 12 },
  tip: { color: '#C9C3DA', fontFamily: font.regular, fontSize: 13, lineHeight: 19, marginTop: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.09)' },
});
