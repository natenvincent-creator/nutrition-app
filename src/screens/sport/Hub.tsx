import { repLabel } from '../../data/holds';
import { PAGE_END } from '../../lib/pageEnd';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { Card, c, font, s } from '../../ui';
import { READY } from '../../data/readySessions';
import { GROUP_LOOK, liftGroup } from '../../data/liftInfo';
import { today } from '../../lib/nutrition';
import { monday } from '../../lib/cycle';
import { dayShift } from '../../lib/progress';
import { DAY_NAMES, activePlan, dowOf, planWeek } from '../../lib/programWeek';
import { fnum, frDate } from '../../lib/suivi';
import { programTrend, recentRecords, setsByGroup, totals, weekDays, weekStart, weekStreak } from '../../lib/training';
import { Bar, Delta, Head, QuickRow, Row, h } from '../../hubKit';
import { IconBtn, groupColor } from '../../sport/kit';
import { estMinutes, startLive, useLive } from '../../sport/live';
import { RaceCard } from '../../friends/RaceCard';
import { MarcheCard } from './Marche';
import { Program } from '../../types';
import { Sheet } from '../../progress/scenes';
import { BoardScene, ConsoleScene, Floor, RailScene } from '../../sport/decors';

const daysAgo = (d?: string) => { if (!d) return null; const n = Math.round((Date.now() - new Date(d).getTime()) / 864e5); return n <= 0 ? "aujourd'hui" : n === 1 ? 'hier' : `il y a ${n} j`; };

/** Page Créer une séance : toutes les façons d'en commencer une. */
export function Creer({ navigation }: any) {
  const { sessions } = useStore();
  const l = useLive();
  const nav = (r: string, p?: any) => () => navigation.navigate(r, p);
  return (
    <Floor><ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
      <ConsoleScene running={!!l} onPress={() => { if (!l) startLive('Séance libre', [], sessions); navigation.navigate('SportLive'); }} />
      <Sheet>
      <Card pad={14}>
        <QuickRow items={[
          { label: 'Avec Olos', icon: 'sparkle', onPress: nav('SeanceIA') },
          { label: 'Saisie rapide', icon: 'edit', onPress: nav('Carnet', { tab: 'quick' }) },
          { label: 'Dicter', icon: 'mic', onPress: nav('Dictée', { mode: 'seance' }) },
          { label: 'Cardio', icon: 'run', onPress: nav('Cardio') },
        ]} />
      </Card>
      <Head title="Préparer une séance" />
      <Card pad={14}>
        <Row first color={c.accentSoft} title="Nouvelle séance type" sub="Choisis tes exercices, séries et répétitions" onPress={nav('SportEditeur')} />
        <Row color={c.mint} title="Séances prêtes" sub={`${READY.length} séances pour débuter, à la salle ou à la maison`} onPress={nav('SportPretes')} />
        <Row color={c.amber} title="Programmes complets" sub="De 2 à 5 jours par semaine, toute la semaine est prête" onPress={nav('SportComplet')} />
        <Row color={c.cyan} title="Créer un exercice" sub="Donne son nom, Olos remplit la fiche" onPress={nav('SportNouvelExo')} />
      </Card>
      </Sheet>
    </ScrollView></Floor>);
}

/** Page Mes séances : les séances types enregistrées, à lancer en un geste, et les programmes. */
export function MesSeances({ navigation }: any) {
  const { sessions, programs: saved } = useStore();
  const l = useLive();
  const nav = (r: string, p?: any) => () => navigation.navigate(r, p);
  const launch = (p: Program) => { if (l) navigation.navigate('SportLive'); else navigation.navigate('SportAvant', { id: p.id }); };
  return (
    <Floor><ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
      <RailScene onOpen={(id) => navigation.navigate('SportProgramme', { id })} onNew={nav('SportEditeur')}
        tags={saved.slice(0, 4).map((p) => ({ id: p.id, name: p.name, sub: Array.from(new Set(p.exercises.map((e) => liftGroup(e.exerciseId)).filter(Boolean))).slice(0, 2).join(", "), min: `${estMinutes(p.exercises)} min`, color: groupColor(p.exercises[0]?.exerciseId ?? '') }))} />
      <Sheet>
      <Head title={saved.length > 4 ? `Mes séances, ${saved.length} en tout` : 'Mes séances'} action="Créer" onAction={nav('SportEditeur')} />
      <Card pad={14}>
        {saved.length ? saved.map((p, i) => {
          const tr = programTrend(sessions, p);
          return (
            <Row key={p.id} first={i === 0} color={groupColor(p.exercises[0]?.exerciseId ?? '')} title={p.name} onPress={nav('SportProgramme', { id: p.id })}
              sub={<>{tr.last ? `${daysAgo(tr.last.date)}, ${tr.minutes} min` : `${p.exercises.length} exercices, ~${estMinutes(p.exercises)} min`}{tr.pct != null ? <Text>{', volume '}<Delta v={tr.pct} unit=" %" digits={0} /></Text> : null}</>}
              accessory={<IconBtn name="play" tint={c.amber} size={36} onPress={() => launch(p)} label={`Lancer ${p.name}`} />} />);
        }) : <Row first title="Enregistre tes séances types" sub="Push, Pull, Jambes… pour les lancer en un geste" onPress={nav('SportEditeur')} />}
      </Card>
      <Head title="Programmes" />
      <Card pad={14}>
        <Row first color={c.accentSoft} title="Programmes complets" sub={activePlan(saved) ? `${activePlan(saved)!.days} jours par semaine, en place` : 'De 2 à 5 jours par semaine, toute la semaine est prête'} onPress={nav('SportComplet')} />
        <Row color={c.mint} title="Séances prêtes" sub={`${READY.length} séances pour débuter, à la salle ou à la maison`} onPress={nav('SportPretes')} />
      </Card>
      </Sheet>
    </ScrollView></Floor>);
}

/** Page Ma semaine : séances, volume, séries par muscle, marche, course entre amis et records. */
export function Semaine({ navigation }: any) {
  const { sessions, programs, profile } = useStore();
  const nav = (r: string, p?: any) => () => navigation.navigate(r, p);
  const goal = profile.about?.sessionsPerWeek ?? 4;
  const td = today(), ws = weekStart();
  const days = useMemo(() => weekDays(sessions), [sessions]);
  const week = useMemo(() => totals(sessions, ws, ws + 7 * 864e5), [sessions, ws]);
  const prevWeek = useMemo(() => { const end = new Date(); end.setHours(24, 0, 0, 0); return totals(sessions, ws - 7 * 864e5, end.getTime() - 7 * 864e5); }, [sessions, ws]);
  const streak = useMemo(() => weekStreak(sessions), [sessions]);
  const byGroup = useMemo(() => setsByGroup(sessions), [sessions]);
  const records = useMemo(() => recentRecords(sessions).slice(0, 3), [sessions]);
  const planned = useMemo(() => new Set(planWeek(programs, dayShift(monday(td), 6)).map((p) => p.plan.day)), [programs, td]);
  const volPct = prevWeek.vol ? Math.round(((week.vol - prevWeek.vol) / prevWeek.vol) * 100) : null;
  return (
    <Floor><ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
      <BoardScene n={week.n} goal={goal} streak={streak}
        days={days.map((d, i) => ({ letter: d.letter, title: d.sessions[0]?.title, planned: planned.has(i), today: d.today, past: i < dowOf(td) }))} />
      <Sheet>
      <Card pad={14}>
        <View style={st.statRow}>
          <View><Text style={h.muted}>Volume</Text><View style={st.inline}><Text style={st.num}>{week.vol >= 1000 ? (week.vol / 1000).toFixed(1).replace('.', ',') : Math.round(week.vol)}</Text><Text style={st.unit}>{week.vol >= 1000 ? ' t' : ' kg'}</Text><Delta v={week.n ? volPct : null} unit=" %" digits={0} style={{ marginLeft: 6 }} /></View></View>
          <View><Text style={h.muted}>Durée</Text><View style={st.inline}><Text style={st.num}>{week.min}</Text><Text style={st.unit}> min</Text></View></View>
          <View><Text style={h.muted}>Dépensées</Text><View style={st.inline}><Text style={st.num}>{Math.round(week.kcal).toLocaleString('fr-FR')}</Text><Text style={st.unit}> kcal</Text></View></View>
        </View>
      </Card>

      <RaceCard onOpen={nav('Amis')} />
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

      {records.length ? (<>
        <Head title="Records récents" action="Historique" onAction={nav('SportHistorique')} />
        <Card pad={14}>
          {records.map((r, i) => (
            <Row key={r.id} first={i === 0} color={c.amber} title={r.name} sub={`${repLabel(r.id, r.reps)}, ${frDate(r.date)}`} onPress={nav('SportExercice', { id: r.id })}
              right={`${fnum(r.kg)} kg`} rightSub={<Delta v={r.gain} unit=" kg" />} />))}
        </Card></>) : null}
      </Sheet>
    </ScrollView></Floor>);
}

const st = StyleSheet.create({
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
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  setL: { width: 78, color: c.text, fontFamily: font.regular, fontSize: 12.5 },
  setN: { width: 22, textAlign: 'right', color: c.mute, fontFamily: font.regular, fontSize: 12 },
});
