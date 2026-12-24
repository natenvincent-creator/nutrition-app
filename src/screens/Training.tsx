import { TAB_END } from '../lib/pageEnd';
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView as RNScroll, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { hTap } from '../haptics';
import { KScroll as ScrollView } from '../keyboard';
import { todayEdits, todayPrograms } from '../lib/pain';
import { useStore } from '../store';
import { READY } from '../data/readySessions';
import { Icon } from '../icons';
import { Card, PressScale, c, font, s } from '../ui';
import { BodyStage } from '../sport/BodyStage';
import { useStagePerch } from '../orb/StageOlos';
import { clockText, usualSessionHour } from '../lib/moment';
import { likelyTrainingDay } from '../lib/plan';
import { today } from '../lib/nutrition';
import { monday } from '../lib/cycle';
import { RaceCard } from '../friends/RaceCard';
import { dayShift } from '../lib/progress';
import { DAY_NAMES, activePlan, dowOf, nextInPlan, planOn, planWeek } from '../lib/programWeek';
import { Program } from '../types';
import { GROUP_LOOK } from '../data/liftInfo';
import { BigBtn, IconBtn, groupColor } from '../sport/kit';
import { Bar, Delta, Head, QuickRow, Row, Seg, h } from '../hubKit';
import { RecLegend, scoreColor, useRecovery } from '../sport/recoveryKit';
import { MuscleKey, liftMuscles } from '../sport/muscles';
import { ProgramExercise } from '../types';
import { lastPerf, programTrend, recentRecords, setsByGroup, totals, weekDays, weekStart, weekStreak } from '../lib/training';
import { fnum, frDate } from '../lib/suivi';
import { MarcheCard } from './sport/Marche';
import { estMinutes, fmt, makeItem, startLive, useLive } from '../sport/live';
import { Button, PageHeader } from '../kit';
import { AccountButton } from '../AccountButton';
import { Mannequin } from '../sport/Mannequin';
import { CycleCard } from '../program/CycleCard';
import { PainCard } from '../pain/PainCard';
import { HubTools } from '../sport/HubTools';

/** Cible de la prochaine fois : +2,5 kg si les répétitions visées ont été faites, sinon +1 répétition. */
function nextTarget(sessions: any[], e: ProgramExercise) {
  const lp = lastPerf(sessions, e.exerciseId);
  if (e.lighter || e.deload) { const kg = makeItem(e, sessions).sets[0].kg; return { main: kg ? `${fnum(kg)} kg` : `${e.reps} rép.`, delta: 'Allégé', up: false }; }
  if (e.instead) return { main: e.weightKg || lp?.kg ? `${fnum(lp?.kg || e.weightKg!)} kg` : `${e.reps} rép.`, delta: 'Remplacé', up: false };
  if (e.startKg) return { main: `${fnum(e.startKg)} kg`, delta: 'Déblocage', up: true };
  if (!lp) return { main: e.weightKg ? `${fnum(e.weightKg)} kg` : `${e.reps} rép.`, delta: 'Première fois', up: false };
  if (lp.kg > 0 && lp.reps >= e.reps) return { main: `${fnum(lp.kg + 2.5)} kg`, delta: '+2,5 kg', up: true };
  if (lp.kg > 0) return { main: `${fnum(lp.kg)} kg × ${lp.reps + 1}`, delta: '+1 rép.', up: true };
  return { main: `${lp.reps + 1} rép.`, delta: '+1 rép.', up: true };
}
/** Muscles visés par une séance type (principal de chaque exercice). */
const programMuscles = (p: Program) => Array.from(new Set(p.exercises.map((e) => liftMuscles(e.exerciseId).primary))) as MuscleKey[];

const daysAgo = (d?: string) => { if (!d) return null; const n = Math.round((Date.now() - new Date(d).getTime()) / 864e5); return n <= 0 ? "aujourd'hui" : n === 1 ? 'hier' : `il y a ${n} j`; };

/** Onglet Sport : le corps allumé sur les muscles du jour (ou sa récupération), la séance conseillée, la semaine, les actions, puis séries, séances et records. */
export default function Training({ navigation }: any) {
  const { sessions, programs: saved, profile, settings } = useStore();
  // séance du jour adaptée par Olos : visible ici aussi, sans changer la séance type
  const edits = useMemo(() => todayEdits(settings, sessions), [settings.dayEdits, settings.pains, sessions]);
  const programs = useMemo(() => todayPrograms(saved, settings, sessions), [saved, settings.dayEdits, settings.pains, settings.cycle, sessions]);
  const l = useLive();
  const nav = (r: string, p?: any) => () => navigation.navigate(r, p);
  const goal = profile.about?.sessionsPerWeek ?? 4;
  const days = useMemo(() => weekDays(sessions), [sessions]);
  const ws = weekStart();
  const week = useMemo(() => totals(sessions, ws, ws + 7 * 864e5), [sessions, ws]);
  // comparée au même moment de la semaine passée (jusqu'au même jour), pas à la semaine entière
  const prevWeek = useMemo(() => { const end = new Date(); end.setHours(24, 0, 0, 0); return totals(sessions, ws - 7 * 864e5, end.getTime() - 7 * 864e5); }, [sessions, ws]);
  const streak = useMemo(() => weekStreak(sessions), [sessions]);
  const rec = useRecovery();
  const pctOf = (m: MuscleKey) => rec.muscles.find((x) => x.m === m)?.pct ?? 1;
  const byGroup = useMemo(() => setsByGroup(sessions), [sessions]);
  const records = useMemo(() => recentRecords(sessions).slice(0, 3), [sessions]);
  const lastDone = (p: Program) => sessions.slice().reverse().find((x) => x.title === p.name)?.date;
  // Séance suggérée : ses muscles sont les plus reposés, puis celle faite il y a le plus longtemps.
  const ranked = useMemo(() => programs.slice().sort((a, b) => {
    const tired = (p: Program) => programMuscles(p).reduce((t, m) => t + (1 - pctOf(m)), 0);
    const plan = planOn(programs) ? nextInPlan(programs, sessions)?.program.id : undefined;
    const pin = (p: Program) => (p.id === edits?.programId && !edits?.skip ? 0 : p.id === plan ? 1 : p.plan && !planOn(programs) ? 3 : 2); // un programme qui commence plus tard passe après tes séances
    return pin(a) - pin(b) || tired(a) - tired(b) || (lastDone(a) ?? '').localeCompare(lastDone(b) ?? '');
  }), [programs, rec, sessions, edits]);
  const [pick, setPick] = useState(0);
  const next = ranked.length ? ranked[pick % ranked.length] : undefined;
  const launch = (p: Program) => { if (l) navigation.navigate('SportLive'); else navigation.navigate('SportAvant', { id: p.id }); };
  const volPct = prevWeek.vol ? Math.round(((week.vol - prevWeek.vol) / prevWeek.vol) * 100) : null;
  const { height } = useWindowDimensions();
  // les animations du bas de page ne jouent que lorsqu'il est à l'écran
  const toolsY = useRef(Infinity), [toolsSeen, setToolsSeen] = useState(false);
  const nextMs = useMemo(() => (next ? programMuscles(next) : []), [next?.id, next?.exercises]);
  // muscles secondaires : éclairés plus doucement que les principaux
  const helpers = useMemo(() => (next ? Array.from(new Set(next.exercises.flatMap((e) => liftMuscles(e.exerciseId).secondary))).filter((m) => !nextMs.includes(m)) : []), [next?.id, next?.exercises, nextMs]);
  const [view, setView] = useState<'ses' | 'rec'>('ses');
  const td = today(), doneToday = sessions.some((x) => x.date === td), hour = edits?.hour ?? usualSessionHour(sessions);
  const eyebrow = doneToday ? 'Pour la prochaine fois' : likelyTrainingDay({ sessions, programs, profile, edits }, td) ? (hour ? `Prévue vers ${clockText(hour)}` : "Séance du jour") : next?.plan ? `Prévue ${DAY_NAMES[next.plan.day].toLowerCase()}` : 'Quand tu veux';
  const planned = useMemo(() => new Set(planWeek(programs, dayShift(monday(td), 6)).map((p) => p.plan.day)), [programs, td]);
  const nSets = next?.exercises.reduce((t, e) => t + e.sets, 0) ?? 0;
  const olos = useStagePerch('Sport'), top = useRef(0);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: TAB_END }} showsVerticalScrollIndicator={false}
      scrollEventThrottle={80} onScroll={(e) => { olos.scroll(e.nativeEvent.contentOffset.y); const on = e.nativeEvent.contentOffset.y + height * 0.8 > toolsY.current; if (on !== toolsSeen) setToolsSeen(on); }}>
      <PageHeader title="Sport" sub={`${week.n} séance${week.n > 1 ? 's' : ''} sur ${goal} cette semaine`} right={<AccountButton />} />
      <View onLayout={(e) => { top.current = e.nativeEvent.layout.y; }}>
        <BodyStage view={next ? view : 'rec'} main={nextMs} helpers={helpers} rec={rec} onMuscle={(m) => navigation.navigate('SportMuscle', { m })} onOlos={(x, y) => olos.spot(x, top.current + y)} />
      </View>
      {next ? <Seg big value={view} options={[{ v: 'ses', l: 'Séance du jour' }, { v: 'rec', l: 'Récupération' }]} onChange={setView} /> : null}

      {l ? (
        <PressScale morph={c.amber} onPress={() => navigation.navigate('SportLive')}>
          <View style={st.liveBanner}>
            <View style={st.liveDot} />
            <View style={{ flex: 1 }}>
              <Text style={st.liveTitle}>Séance en cours, {l.title}</Text>
              <Text style={st.liveSub}>{l.items[l.idx]?.name ?? 'Ajoute un exercice'}{l.restEnd ? `, repos ${fmt((l.restEnd - Date.now()) / 1000)}` : ''}</Text>
            </View>
            <Icon name="chevron" size={20} color={c.text} />
          </View>
        </PressScale>) : null}

      {view === 'rec' || !next ? (
        <Card key="rec" pad={16} accent={scoreColor(rec.score)} style={{ borderColor: `${scoreColor(rec.score)}57` }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={[st.eyebrow, { color: scoreColor(rec.score) }]}>Forme du jour</Text>
              <Text accessibilityRole="header" style={st.recTitle}>{rec.headline}</Text>
            </View>
            <Text accessibilityLabel={`${rec.score} sur 100`} style={st.score}>{rec.score}<Text style={st.unit}> /100</Text></Text>
          </View>
          <View>
            <Text style={st.recSub}>{rec.sub}</Text>
            <View style={{ flexDirection: 'row', gap: 14, marginTop: 10, flexWrap: 'wrap' }}>
              {rec.factors.filter((f) => f.key !== 'kcal').map((f) => (
                <View key={f.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Icon name={f.key === 'sleep' ? 'moon' : f.key === 'protein' ? 'leaf' : 'drop'} size={14} color={f.key === 'protein' ? c.accentSoft : c.cyan} />
                  <Text style={st.factT}>{f.value}</Text>
                </View>))}
            </View>
          </View>
          <RecLegend />
          <Button title="Voir muscle par muscle" variant="secondary" onPress={nav('SportRecup')} style={{ marginTop: 14 }} />
        </Card>) : null}

      {!l && (view === 'ses' || !next) && (next ? (
        <Card key="ses" pad={16} accent={c.accentSoft} style={{ borderColor: 'rgba(201,184,255,0.34)' }}>
          <View style={[st.between, { alignItems: 'flex-start', gap: 10 }]}>
            <View style={{ flex: 1 }}>
              <Text style={st.eyebrow}>{eyebrow}</Text>
              <Text accessibilityRole="header" style={[st.sesT, next.name.length > 12 && { fontSize: 22, lineHeight: 30 }]} numberOfLines={2}>{next.name}</Text>
            </View>
            {ranked.length > 1 ? <Pressable accessibilityRole="button" onPress={() => { hTap(); setPick((x) => x + 1); }} style={st.change}><Icon name="swap" size={16} color="#D9CCFF" /><Text style={st.changeT}>Changer</Text></Pressable> : null}
          </View>
          <Text style={st.sesS}>{next.exercises.length} exercice{next.exercises.length > 1 ? 's' : ''}, {nSets} séries, environ {estMinutes(next.exercises)} min{lastDone(next) ? `. Faite ${daysAgo(lastDone(next))}` : ''}</Text>
          <RNScroll key={next.id} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginTop: 12 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {next.exercises.map((e, i) => {
              const t = nextTarget(sessions, e);
              return (
                <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${e.name}, ${e.sets} séries de ${e.reps}, ${t.main}, ${t.delta}`} onPress={nav('SportExercice', { id: e.exerciseId })} style={st.tile}>
                  <Mannequin id={e.exerciseId} size={100} />
                  <Text style={st.tileN} numberOfLines={1}>{e.name}</Text>
                  <Text style={st.tileS} numberOfLines={1}>{e.sets} × {e.reps}, {t.main.split(' × ')[0]}</Text>
                  <Text style={[st.tileD, { color: t.up ? c.mint : '#B9B4C8' }]} numberOfLines={1}>{t.delta}</Text>
                </Pressable>);
            })}
          </RNScroll>
          <View style={{ marginTop: 14, gap: 4 }}>
            <Button title="Lancer la séance" onPress={() => launch(next)} />
            <Button title="Voir le détail" variant="plain" onPress={nav('SportProgramme', { id: next.id })} />
          </View>
        </Card>) : (
        <Card glow accent={c.amber} pad={16}>
          <Text style={st.heroLabel}>Commence ici</Text>
          <Text style={st.heroTitle}>Ta première séance</Text>
          <Text style={h.muted}>Prends un programme pour toute la semaine, crée ta séance ou demande-la à Olos.</Text>
          <BigBtn style={{ marginTop: 14 }} color="#FFF1DE" title="Choisir un programme" onPress={nav('SportComplet')} />
          <BigBtn style={{ marginTop: 10 }} ghost title="Une seule séance prête" onPress={nav('SportPretes')} />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <BigBtn style={{ flex: 1 }} ghost icon="plus" title="Créer" onPress={nav('SportEditeur')} />
            <BigBtn style={{ flex: 1 }} ghost title="Avec Olos" onPress={nav('SeanceIA')} />
          </View>
        </Card>))}

      <CycleCard navigation={navigation} />
      <PainCard navigation={navigation} />

      <Card pad={14}>
        <View style={st.between}><Text style={st.cardT}>Cette semaine</Text><Text style={h.muted}>{streak > 1 ? `Série : ${streak} semaines` : `${week.n} / ${goal} séances`}</Text></View>
        <View style={st.days}>
          {days.map((d, i) => (
            <View key={i} style={{ alignItems: 'center', flex: 1 }}>
              <Text style={[h.muted, { fontSize: 11.5 }]}>{d.letter}</Text>
              <View style={[st.dot, d.sessions.length ? st.dotOn : null, !d.sessions.length && planned.has(i) && !(i < dowOf(td)) ? st.dotPlan : null, d.today && !d.sessions.length ? st.dotToday : null]}>
                {d.sessions.length ? <Text style={st.dotT}>{d.sessions[0].title.trim().charAt(0).toUpperCase()}</Text> : null}
              </View>
            </View>))}
        </View>
        <View style={st.statRow}>
          <View><Text style={h.muted}>Volume</Text><View style={st.inline}><Text style={st.num}>{week.vol >= 1000 ? (week.vol / 1000).toFixed(1).replace('.', ',') : Math.round(week.vol)}</Text><Text style={st.unit}>{week.vol >= 1000 ? ' t' : ' kg'}</Text><Delta v={week.n ? volPct : null} unit=" %" digits={0} style={{ marginLeft: 6 }} /></View></View>
          <View><Text style={h.muted}>Durée</Text><View style={st.inline}><Text style={st.num}>{week.min}</Text><Text style={st.unit}> min</Text></View></View>
          <View><Text style={h.muted}>Dépensées</Text><View style={st.inline}><Text style={st.num}>{Math.round(week.kcal).toLocaleString('fr-FR')}</Text><Text style={st.unit}> kcal</Text></View></View>
        </View>
      </Card>

      <RaceCard onOpen={nav('Amis')} />

      <Card pad={14}>
        <QuickRow items={[
          { label: 'Séance libre', icon: 'plus', onPress: () => { if (!l) startLive('Séance libre', [], sessions); navigation.navigate('SportLive'); } },
          { label: 'Avec Olos', icon: 'sparkle', onPress: nav('SeanceIA') },
          { label: 'Saisie rapide', icon: 'edit', onPress: nav('Carnet', { tab: 'quick' }) },
          { label: 'Dicter', icon: 'mic', onPress: nav('Dictée', { mode: 'seance' }) },
          { label: 'Cardio', icon: 'run', onPress: nav('Cardio') },
        ]} />
      </Card>

      <MarcheCard onOpen={nav('SportMarche')} onSetup={nav('Profil')} />

      <Head title="Séries par muscle" action="Zone utile 10 à 20" />
      <Card pad={14}>
        {!byGroup.some((g) => g.sets) ? <Text style={[h.muted, { marginBottom: 6, lineHeight: 18 }]}>Aucune série cette semaine. Chaque séance remplit ces barres : vise 10 à 20 séries par muscle.</Text> : null}
        {byGroup.map((g) => (
          <View key={g.group} style={st.setRow}>
            <Text style={st.setL}>{g.group}</Text>
            <View style={{ flex: 1 }}><Bar pct={g.sets / 30} zone={[10 / 30, 20 / 30]} color={g.sets >= 10 && g.sets <= 20 ? c.mint : g.sets > 20 ? c.coral : GROUP_LOOK[g.group].color} /></View>
            <Text style={st.setN}>{g.sets}</Text>
          </View>))}
      </Card>

      <Head title="Mes séances" action="Créer" onAction={nav('SportEditeur')} />
      <Card pad={14}>
        {saved.length ? saved.map((p, i) => {
          const tr = programTrend(sessions, p);
          return (
            <Row key={p.id} first={i === 0} color={groupColor(p.exercises[0]?.exerciseId ?? '')} title={p.name} onPress={nav('SportProgramme', { id: p.id })}
              sub={<>{tr.last ? `${daysAgo(tr.last.date)}, ${tr.minutes} min` : `${p.exercises.length} exercices, ~${estMinutes(p.exercises)} min`}{tr.pct != null ? <Text>{', volume '}<Delta v={tr.pct} unit=" %" digits={0} /></Text> : null}</>}
              accessory={<IconBtn name="play" tint={c.amber} size={36} onPress={() => launch(p)} label={`Lancer ${p.name}`} />} />);
        }) : <Row first title="Enregistre tes séances types" sub="Push, Pull, Jambes… pour les lancer en un geste" onPress={nav('SportEditeur')} />}
        <Row color={c.accentSoft} title="Programmes complets" sub={activePlan(saved) ? `${activePlan(saved)!.days} jours par semaine, en place` : 'De 2 à 5 jours par semaine, toute la semaine est prête'} onPress={nav('SportComplet')} />
        <Row color={c.mint} title="Séances prêtes" sub={`${READY.length} séances pour débuter, à la salle ou à la maison`} onPress={nav('SportPretes')} />
      </Card>

      {records.length ? (<>
        <Head title="Records récents" action="Historique" onAction={nav('SportHistorique')} />
        <Card pad={14}>
          {records.map((r, i) => (
            <Row key={r.id} first={i === 0} color={c.amber} title={r.name} sub={`${r.reps} rép., ${frDate(r.date)}`} onPress={nav('SportExercice', { id: r.id })}
              right={`${fnum(r.kg)} kg`} rightSub={<Delta v={r.gain} unit=" kg" />} />))}
        </Card></>) : null}

      <View onLayout={(e) => { toolsY.current = e.nativeEvent.layout.y; }}><HubTools navigation={navigation} seen={toolsSeen} /></View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  recSub: { color: '#DAD6E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20.5, marginTop: 8 },
  recTitle: { color: c.text, fontFamily: font.display, fontSize: 22, lineHeight: 28, marginTop: 2 },
  sesS: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 13.5, marginTop: 3 },
  sesT: { color: c.text, fontFamily: font.display, fontSize: 28, lineHeight: 34 },
  eyebrow: { color: c.accentSoft, fontFamily: font.semi, fontSize: 12.5 },
  score: { color: c.text, fontFamily: font.num, fontSize: 42, lineHeight: 46 },
  tileD: { alignSelf: 'stretch', fontFamily: font.semi, fontSize: 12, marginTop: 2 },
  tileS: { alignSelf: 'stretch', color: '#C6C1D3', fontFamily: font.regular, fontSize: 12, marginTop: 2 },
  tileN: { alignSelf: 'stretch', color: c.text, fontFamily: font.semi, fontSize: 12.5, marginTop: 2 },
  tile: { width: 124, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(185,163,255,0.2)', backgroundColor: 'rgba(185,163,255,0.08)', alignItems: 'center', paddingHorizontal: 9, paddingTop: 4, paddingBottom: 10 },
  changeT: { color: '#D9CCFF', fontFamily: font.semi, fontSize: 14 },
  change: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 46, paddingHorizontal: 15, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(185,163,255,0.4)' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  days: { flexDirection: 'row', marginTop: 10 },
  dot: { width: 30, height: 30, borderRadius: 15, marginTop: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: '#D9A257', borderColor: '#F3CE93' },
  dotPlan: { borderColor: 'rgba(201,184,255,0.55)', borderStyle: 'dashed' },
  dotToday: { borderColor: c.accentSoft, borderWidth: 1.5 },
  dotT: { color: '#1a1208', fontFamily: font.semi, fontSize: 11.5 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.09)' },
  inline: { flexDirection: 'row', alignItems: 'baseline', marginTop: 2 },
  num: { color: c.text, fontFamily: font.num, fontSize: 21 },
  unit: { color: c.mute, fontFamily: font.regular, fontSize: 11.5 },
  factT: { color: '#D9D4E6', fontFamily: font.regular, fontSize: 12 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  setL: { width: 78, color: c.text, fontFamily: font.regular, fontSize: 12.5 },
  setN: { width: 22, textAlign: 'right', color: c.mute, fontFamily: font.regular, fontSize: 12 },
  heroLabel: { color: c.amber, fontFamily: font.medium, fontSize: 13 },
  heroTitle: { color: c.text, fontFamily: font.display, fontSize: 26, marginTop: 2 },
  liveBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(233,184,114,0.45)', marginBottom: 12 },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.amber, shadowColor: c.amber, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  liveTitle: { color: c.text, fontFamily: font.bold, fontSize: 15 },
  liveSub: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 2 },
});
