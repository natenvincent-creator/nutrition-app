import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore } from '../store';
import { Icon } from '../icons';
import { Card, PressScale, c, font, s } from '../ui';
import { SerreSport } from '../serrePages';
import { Program } from '../types';
import { GROUP_LOOK } from '../data/liftInfo';
import { BigBtn, IconBtn, Pill, Thumb, groupColor } from '../sport/kit';
import { Bar, Delta, Head, QuickRow, Row, h } from '../hubKit';
import { RecoveryMap, recColor, recText } from '../sport/RecoveryMap';
import { lastPerf, programGroups, programTrend, recentRecords, recovery, setsByGroup, totals, weekDays, weekStart, weekStreak } from '../lib/training';
import { fnum, frDate } from '../lib/suivi';
import { MarcheCard } from './sport/Marche';
import { estMinutes, fmt, startLive, useLive } from '../sport/live';
import { PageHeader } from '../kit';
import { AccountButton } from '../AccountButton';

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
  const prevWeek = useMemo(() => totals(sessions, ws - 7 * 864e5, ws), [sessions, ws]);
  const streak = useMemo(() => weekStreak(sessions), [sessions]);
  const rec = useMemo(() => recovery(sessions), [sessions]);
  const byGroup = useMemo(() => setsByGroup(sessions), [sessions]);
  const records = useMemo(() => recentRecords(sessions).slice(0, 3), [sessions]);
  const lastDone = (p: Program) => sessions.slice().reverse().find((x) => x.title === p.name)?.date;
  // Séance suggérée : ses muscles sont les plus reposés, puis celle faite il y a le plus longtemps.
  const ranked = useMemo(() => programs.slice().sort((a, b) => {
    const tired = (p: Program) => programGroups(p).reduce((t, g) => t + (rec.find((r) => r.group === g)?.hoursLeft ?? 0), 0);
    return tired(a) - tired(b) || (lastDone(a) ?? '').localeCompare(lastDone(b) ?? '');
  }), [programs, rec, sessions]);
  const [pick, setPick] = useState(0);
  const next = ranked.length ? ranked[pick % ranked.length] : undefined;
  const launch = (p: Program) => { if (!l) startLive(p.name, p.exercises, sessions, p.id); navigation.navigate('SportLive'); };
  const volPct = prevWeek.vol ? Math.round(((week.vol - prevWeek.vol) / prevWeek.vol) * 100) : null;
  const trained = rec.filter((r) => r.last).sort((a, b) => a.hoursLeft - b.hoursLeft);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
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
          <Text style={st.heroLabel}>Séance du jour, suggérée</Text>
          <Text style={st.heroTitle} numberOfLines={1}>{next.name}</Text>
          <Text style={h.muted}>{next.exercises.length} exercices · {next.exercises.reduce((t, e) => t + e.sets, 0)} séries · ~{estMinutes(next.exercises)} min{lastDone(next) ? ` · ${daysAgo(lastDone(next))}` : ''}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
            {programGroups(next).slice(0, 3).map((g) => { const r = rec.find((x) => x.group === g)!; return <Pill key={g} text={`${g}, ${recText(r).toLowerCase()}`} color={recColor(r)} />; })}
          </View>
          {next.exercises.slice(0, 3).map((e, i) => {
            const lp = lastPerf(sessions, e.exerciseId);
            return (
              <View key={i} style={[st.ex, i === 0 && { borderTopWidth: 0, marginTop: 4 }]}>
                <Thumb id={e.exerciseId} size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={h.rowT} numberOfLines={1}>{e.name}</Text>
                  <Text style={h.rowS}>{lp ? `Dernière fois : ${lp.sets} × ${lp.reps}${lp.kg ? ` · ${fnum(lp.kg)} kg` : ''}` : `${e.sets} × ${e.reps}${e.weightKg ? ` · ${fnum(e.weightKg)} kg` : ''}`}</Text>
                </View>
                {lp ? (lp.dKg ? <Delta v={lp.dKg} unit=" kg" /> : lp.dReps ? <Delta v={lp.dReps} unit=" rép." digits={0} /> : <Text style={h.rowS}>=</Text>) : null}
              </View>);
          })}
          {next.exercises.length > 3 ? <Text style={[h.muted, { marginTop: 4 }]}>+ {next.exercises.length - 3} exercice{next.exercises.length > 4 ? 's' : ''}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <BigBtn style={{ flex: 1.5 }} color="#FFF1DE" icon="play" title="Lancer" onPress={() => launch(next)} />
            <BigBtn style={{ flex: 1 }} ghost title="Voir" onPress={nav('SportProgramme', { id: next.id })} />
            {ranked.length > 1 ? <IconBtn name="next" onPress={() => setPick((x) => x + 1)} size={48} label="Autre séance" /> : null}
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

      <Head title="Récupération" badge="Nouveau" />
      <Card pad={14}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <RecoveryMap rec={rec} />
          <View style={{ flex: 1 }}>
            {trained.length ? trained.slice(0, 5).map((r) => (
              <View key={r.group} style={[st.between, { paddingVertical: 4 }]}>
                <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 13 }}>{r.group}</Text>
                <Text style={{ color: recColor(r), fontFamily: font.medium, fontSize: 12.5 }}>{recText(r)}</Text>
              </View>)) : <Text style={h.muted}>Fais une séance : Holmos suivra la récupération de chaque muscle.</Text>}
            <Text style={[h.muted, { fontSize: 11.5, marginTop: 8 }]}>Estimé d'après tes séances et le nombre de séries.</Text>
          </View>
        </View>
      </Card>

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

      <Card pad={14}>
        <Row first title="Bibliothèque d'exercices" sub="Illustrations et astuces" onPress={nav('SportBiblio')} />
        <Row title="Historique complet" sub="Séances et records" onPress={nav('Carnet', { tab: 'hist' })} />
        <Row title="Boutique et compléments" sub="Doses, rappels et offres" color={c.amber} onPress={nav('SportSuppl')} />
      </Card>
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
