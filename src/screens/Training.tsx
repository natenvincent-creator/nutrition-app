import React, { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { hTap } from '../haptics';
import { KScroll as ScrollView } from '../keyboard';
import { useStore } from '../store';
import { Icon } from '../icons';
import { Card, PressScale, c, font, s } from '../ui';
import { SerreSport } from '../serrePages';
import { Program } from '../types';
import { GROUP_LOOK, liftGroup } from '../data/liftInfo';
import { BigBtn, IconBtn, Pill, Thumb, groupColor } from '../sport/kit';
import { Bar, Delta, Head, QuickRow, Row, h } from '../hubKit';
import { BodyMap } from '../sport/BodyMap';
import { BodyPair, RecLegend, ScoreRing, recState, scoreColor, useRecovery } from '../sport/recoveryKit';
import { MUSCLE_SHORT, MuscleKey, liftMuscles } from '../sport/muscles';
import { pctColor } from '../lib/recovery';
import { ProgramExercise } from '../types';
import { lastPerf, programTrend, recentRecords, setsByGroup, totals, weekDays, weekStart, weekStreak } from '../lib/training';
import { fnum, frDate } from '../lib/suivi';
import { MarcheCard } from './sport/Marche';
import { estMinutes, fmt, startLive, useLive } from '../sport/live';
import { PageHeader } from '../kit';
import { AccountButton } from '../AccountButton';
import { HubTools } from '../sport/HubTools';

/** Cible de la prochaine fois : +2,5 kg si les répétitions visées ont été faites, sinon +1 répétition. */
function nextTarget(sessions: any[], e: ProgramExercise) {
  const lp = lastPerf(sessions, e.exerciseId);
  if (!lp) return { main: e.weightKg ? `${fnum(e.weightKg)} kg` : `${e.reps} rép.`, delta: 'Première fois', up: false };
  if (lp.kg > 0 && lp.reps >= e.reps) return { main: `${fnum(lp.kg + 2.5)} kg`, delta: '+2,5 kg', up: true };
  if (lp.kg > 0) return { main: `${fnum(lp.kg)} kg × ${lp.reps + 1}`, delta: '+1 rép.', up: true };
  return { main: `${lp.reps + 1} rép.`, delta: '+1 rép.', up: true };
}
/** Muscles visés par une séance type (principal de chaque exercice). */
const programMuscles = (p: Program) => Array.from(new Set(p.exercises.map((e) => liftMuscles(e.exerciseId).primary))) as MuscleKey[];

const daysAgo = (d?: string) => { if (!d) return null; const n = Math.round((Date.now() - new Date(d).getTime()) / 864e5); return n <= 0 ? "aujourd'hui" : n === 1 ? 'hier' : `il y a ${n} j`; };

/** Onglet Sport : la semaine, la séance du jour détaillée, une rangée d'actions, la récupération, les séries par muscle, les séances et les records. */
export default function Training({ navigation }: any) {
  const { sessions, programs, profile } = useStore();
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
  const recMap = useMemo(() => recState(rec), [rec]);
  const pctOf = (m: MuscleKey) => rec.muscles.find((x) => x.m === m)?.pct ?? 1;
  const byGroup = useMemo(() => setsByGroup(sessions), [sessions]);
  const records = useMemo(() => recentRecords(sessions).slice(0, 3), [sessions]);
  const lastDone = (p: Program) => sessions.slice().reverse().find((x) => x.title === p.name)?.date;
  // Séance suggérée : ses muscles sont les plus reposés, puis celle faite il y a le plus longtemps.
  const ranked = useMemo(() => programs.slice().sort((a, b) => {
    const tired = (p: Program) => programMuscles(p).reduce((t, m) => t + (1 - pctOf(m)), 0);
    return tired(a) - tired(b) || (lastDone(a) ?? '').localeCompare(lastDone(b) ?? '');
  }), [programs, rec, sessions]);
  const [pick, setPick] = useState(0);
  const next = ranked.length ? ranked[pick % ranked.length] : undefined;
  const launch = (p: Program) => { if (l) navigation.navigate('SportLive'); else navigation.navigate('SportAvant', { id: p.id }); };
  const volPct = prevWeek.vol ? Math.round(((week.vol - prevWeek.vol) / prevWeek.vol) * 100) : null;
  const { width, height } = useWindowDimensions();
  // les animations du bas de page ne jouent que lorsqu'il est à l'écran
  const toolsY = useRef(Infinity), [toolsSeen, setToolsSeen] = useState(false);
  const tileW = (width - 32 - 32 - 12) / 3;
  const nextMs = next ? programMuscles(next) : [];
  const nextRest = nextMs.length ? Math.round((nextMs.reduce((a, m) => a + pctOf(m), 0) / nextMs.length) * 100) : 100;
  const nextState = useMemo(() => Object.fromEntries(nextMs.map((m) => [m, c.accentSoft])), [next?.id, next?.exercises.length]);
  const groupsText = next ? Array.from(new Set(next.exercises.map((e) => liftGroup(e.exerciseId)).filter(Boolean))).join(', ') : '';

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}
      onScroll={(e) => { const on = e.nativeEvent.contentOffset.y + height * 0.8 > toolsY.current; if (on !== toolsSeen) setToolsSeen(on); }}>
      <PageHeader title="Sport" sub={`Cette semaine : ${week.n} séance${week.n > 1 ? 's' : ''} sur ${goal}`} right={<AccountButton />} />
      <SerreSport done={week.n} goal={goal} />

      {l ? (
        <PressScale morph={c.amber} onPress={() => navigation.navigate('SportLive')}>
          <View style={st.liveBanner}>
            <View style={st.liveDot} />
            <View style={{ flex: 1 }}>
              <Text style={st.liveTitle}>Séance en cours · {l.title}</Text>
              <Text style={st.liveSub}>{l.items[l.idx]?.name ?? 'Ajoute un exercice'}{l.restEnd ? ` · repos ${fmt((l.restEnd - Date.now()) / 1000)}` : ''}</Text>
            </View>
            <Icon name="chevron" size={20} color={c.text} />
          </View>
        </PressScale>) : null}

      <Card pad={14}>
        <View style={st.between}><Text style={st.cardT}>Cette semaine</Text><Text style={h.muted}>{streak > 1 ? `Série : ${streak} semaines` : `${week.n} / ${goal} séances`}</Text></View>
        <View style={st.days}>
          {days.map((d, i) => (
            <View key={i} style={{ alignItems: 'center', flex: 1 }}>
              <Text style={[h.muted, { fontSize: 11.5 }]}>{d.letter}</Text>
              <View style={[st.dot, d.sessions.length ? st.dotOn : null, d.today && !d.sessions.length ? st.dotToday : null]}>
                {d.sessions.length ? <Text style={st.dotT}>{d.sessions[0].title.trim().charAt(0).toUpperCase()}</Text> : null}
              </View>
            </View>))}
        </View>
        <View style={st.statRow}>
          <View><Text style={h.muted}>Volume</Text><View style={st.inline}><Text style={st.num}>{week.vol >= 1000 ? (week.vol / 1000).toFixed(1).replace('.', ',') : Math.round(week.vol)}</Text><Text style={st.unit}>{week.vol >= 1000 ? ' t' : ' kg'}</Text><Delta v={volPct} unit=" %" digits={0} style={{ marginLeft: 6 }} /></View></View>
          <View><Text style={h.muted}>Durée</Text><View style={st.inline}><Text style={st.num}>{week.min}</Text><Text style={st.unit}> min</Text></View></View>
          <View><Text style={h.muted}>Dépensées</Text><View style={st.inline}><Text style={st.num}>{Math.round(week.kcal).toLocaleString('fr-FR')}</Text><Text style={st.unit}> kcal</Text></View></View>
        </View>
      </Card>

      {!l && (next ? (
        <Card glow accent={c.amber} pad={16}>
          <View style={st.between}>
            <Text style={st.heroLabel}>Séance du jour</Text>
            {ranked.length > 1 ? <Pressable hitSlop={8} onPress={() => { hTap(); setPick((x) => x + 1); }} style={st.change}><Icon name="swap" size={14} color={c.text} /><Text style={st.changeT}>Changer</Text></Pressable> : null}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 }}>
            <View style={{ flexDirection: 'row' }}><BodyMap side="face" state={nextState} width={46} /><BodyMap side="dos" state={nextState} width={46} /></View>
            <View style={{ flex: 1 }}>
              <Text style={st.heroTitle} numberOfLines={1}>{next.name}</Text>
              <Text style={h.muted} numberOfLines={1}>{groupsText}{lastDone(next) ? ` · ${daysAgo(lastDone(next))}` : ''}</Text>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                {[[next.exercises.length, 'exos'], [next.exercises.reduce((t, e) => t + e.sets, 0), 'séries'], [estMinutes(next.exercises), 'min']].map(([v, u]) => (
                  <Text key={u as string}><Text style={st.statN}>{v}</Text><Text style={h.muted}> {u}</Text></Text>))}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 }}>
                <Icon name={nextRest >= 90 ? 'check' : 'clock'} size={14} color={pctColor(nextRest / 100)} stroke={2} />
                <Text style={[st.restT, { color: pctColor(nextRest / 100) }]}>Muscles reposés à {nextRest} %</Text>
              </View>
            </View>
          </View>
          <View style={st.tiles}>
            {next.exercises.slice(0, 6).map((e, i) => {
              const t = nextTarget(sessions, e);
              return (
                <Pressable key={i} onPress={nav('SportExercice', { id: e.exerciseId })} style={[st.tile, { width: tileW }]}>
                  <View style={st.tileImg}><Thumb id={e.exerciseId} size={tileW - 22} /></View>
                  <Text style={st.tileN} numberOfLines={2}>{e.name}</Text>
                  <Text style={st.tileS}>{e.sets} × {e.reps}</Text>
                  <Text style={st.tileT} numberOfLines={1}>{t.main}</Text>
                  <Text style={[st.tileD, { color: t.up ? c.mint : c.mute }]} numberOfLines={1}>{t.delta}</Text>
                </Pressable>);
            })}
          </View>
          {next.exercises.length > 6 ? <Text style={[h.muted, { marginTop: 6 }]}>+ {next.exercises.length - 6} exercice{next.exercises.length > 7 ? 's' : ''}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <BigBtn style={{ flex: 1 }} color="#FFF1DE" icon="play" title="Lancer la séance" onPress={() => launch(next)} />
            <BigBtn style={{ width: 88 }} ghost title="Voir" onPress={nav('SportProgramme', { id: next.id })} />
          </View>
        </Card>) : (
        <Card glow accent={c.amber} pad={16}>
          <Text style={st.heroLabel}>Commence ici</Text>
          <Text style={st.heroTitle}>Ta première séance</Text>
          <Text style={h.muted}>Crée-la en une minute, demande-la à Olos, ou lance une séance libre.</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <BigBtn style={{ flex: 1.4 }} color="#FFF1DE" icon="plus" title="Créer" onPress={nav('SportEditeur')} />
            <BigBtn style={{ flex: 1 }} ghost title="Avec Olos" onPress={nav('SeanceIA')} />
          </View>
        </Card>))}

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

      <Head title="Récupération" action="Tout voir" onAction={nav('SportRecup')} />
      <Pressable onPress={() => { hTap(); navigation.navigate('SportRecup'); }}>
        <Card pad={16}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <ScoreRing value={rec.score / 100} size={104} stroke={8} color={scoreColor(rec.score)}>
              <Text style={st.score}>{rec.score}</Text><Text style={[h.muted, { fontSize: 11 }]}>forme</Text>
            </ScoreRing>
            <View style={{ flex: 1 }}>
              <Text style={st.recHead}>{rec.headline}</Text>
              <Text style={[h.muted, { marginTop: 4, lineHeight: 17 }]} numberOfLines={2}>{rec.sub}</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                {rec.factors.filter((f) => f.key !== 'kcal').map((f) => (
                  <View key={f.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon name={f.key === 'sleep' ? 'moon' : f.key === 'protein' ? 'leaf' : 'drop'} size={13} color={f.key === 'protein' ? c.accentSoft : c.cyan} />
                    <Text style={st.factT}>{f.value}</Text>
                  </View>))}
              </View>
            </View>
          </View>
          <View style={{ marginTop: 12 }}><BodyPair state={recMap} width={62} /></View>
          <RecLegend />
          <View style={[st.between, st.recFoot]}><Text style={h.rowT}>Voir la récupération</Text><Icon name="chevron" size={18} color={c.mute} /></View>
        </Card>
      </Pressable>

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
        {programs.length ? programs.map((p, i) => {
          const tr = programTrend(sessions, p);
          return (
            <Row key={p.id} first={i === 0} color={groupColor(p.exercises[0]?.exerciseId ?? '')} title={p.name} onPress={nav('SportProgramme', { id: p.id })}
              sub={<>{tr.last ? `${daysAgo(tr.last.date)} · ${tr.minutes} min` : `${p.exercises.length} exercices · ~${estMinutes(p.exercises)} min`}{tr.pct != null ? <Text>{' · volume '}<Delta v={tr.pct} unit=" %" digits={0} /></Text> : null}</>}
              accessory={<IconBtn name="play" tint={c.amber} size={36} onPress={() => launch(p)} label={`Lancer ${p.name}`} />} />);
        }) : <Row first title="Enregistre tes séances types" sub="Push, Pull, Jambes… pour les lancer en un geste" onPress={nav('SportEditeur')} />}
      </Card>

      {records.length ? (<>
        <Head title="Records récents" action="Historique" onAction={nav('Carnet', { tab: 'hist' })} />
        <Card pad={14}>
          {records.map((r, i) => (
            <Row key={r.id} first={i === 0} color={c.amber} title={r.name} sub={`${r.reps} rép. · ${frDate(r.date)}`} onPress={nav('SportExercice', { id: r.id })}
              right={`${fnum(r.kg)} kg`} rightSub={<Delta v={r.gain} unit=" kg" />} />))}
        </Card></>) : null}

      <View onLayout={(e) => { toolsY.current = e.nativeEvent.layout.y; }}><HubTools navigation={navigation} seen={toolsSeen} /></View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  days: { flexDirection: 'row', marginTop: 10 },
  dot: { width: 30, height: 30, borderRadius: 15, marginTop: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: '#D9A257', borderColor: '#F3CE93' },
  dotToday: { borderColor: c.accentSoft, borderWidth: 1.5 },
  dotT: { color: '#1a1208', fontFamily: font.semi, fontSize: 11.5 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.09)' },
  inline: { flexDirection: 'row', alignItems: 'baseline', marginTop: 2 },
  num: { color: c.text, fontFamily: font.num, fontSize: 21 },
  unit: { color: c.mute, fontFamily: font.regular, fontSize: 11.5 },
  change: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: c.border },
  changeT: { color: c.text, fontFamily: font.medium, fontSize: 12 },
  statN: { color: c.text, fontFamily: font.numMedium, fontSize: 18 },
  restT: { fontFamily: font.medium, fontSize: 12 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  tile: { padding: 6, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.03)' },
  tileImg: { alignItems: 'center', borderRadius: 10 },
  tileN: { color: c.text, fontFamily: font.semi, fontSize: 11.5, lineHeight: 14, minHeight: 28, marginTop: 4 },
  tileS: { color: c.mute, fontFamily: font.regular, fontSize: 11, marginTop: 2 },
  tileT: { color: c.text, fontFamily: font.medium, fontSize: 11.5, marginTop: 2 },
  tileD: { fontFamily: font.regular, fontSize: 11 },
  score: { color: c.text, fontFamily: font.num, fontSize: 34, lineHeight: 38 },
  recHead: { color: c.text, fontFamily: font.semi, fontSize: 15, lineHeight: 20 },
  factT: { color: '#D9D4E6', fontFamily: font.regular, fontSize: 12 },
  recFoot: { marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.09)' },
  ex: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.09)' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  setL: { width: 78, color: c.text, fontFamily: font.regular, fontSize: 12.5 },
  setN: { width: 22, textAlign: 'right', color: c.mute, fontFamily: font.regular, fontSize: 12 },
  kicker: { color: c.amber, fontFamily: font.semi, fontSize: 11, letterSpacing: 2, marginTop: 4 },
  title: { color: c.text, fontFamily: font.display, fontSize: 28, marginTop: 6, marginBottom: 4 },
  heroLabel: { color: c.amber, fontFamily: font.medium, fontSize: 13 },
  heroTitle: { color: c.text, fontFamily: font.display, fontSize: 26, marginTop: 2 },
  heroSub: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 2 },
  liveBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(233,184,114,0.45)', marginBottom: 12 },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.amber, shadowColor: c.amber, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  liveTitle: { color: c.text, fontFamily: font.bold, fontSize: 15 },
  liveSub: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 2 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 2 },
  stat: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 12, backgroundColor: 'rgba(12,14,14,0.88)' },
  statV: { color: c.text, fontFamily: font.bold, fontSize: 19, marginTop: 6, letterSpacing: -0.3 },
  statL: { color: c.mute, fontFamily: font.regular, fontSize: 11 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(201,184,255,0.45)' },
  emptyT: { flex: 1, color: c.mute, fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 },
  prog: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 20, borderWidth: 1, borderColor: c.border, marginBottom: 10, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.025)' },
  ago: { color: c.mute, fontFamily: font.regular, fontSize: 11.5, alignSelf: 'center', marginBottom: 6 },
  progName: { color: c.text, fontFamily: font.bold, fontSize: 16.5, letterSpacing: -0.2 },
  progSub: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 },
  create: { flex: 1, padding: 14, borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  createIcon: { marginBottom: 14 },
  createT: { color: c.text, fontFamily: font.display, fontSize: 17 },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tool: { width: '31%', flexGrow: 1, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)' },
  toolIcon: { marginBottom: 10 },
  toolT: { color: c.text, fontFamily: font.semi, fontSize: 13.5 },
  toolS: { color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 2 },
});
