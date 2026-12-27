import { EmptyPreview } from '../../progress/EmptyPreview';
import { PAGE_END } from '../../lib/pageEnd';
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { hTap, hTick } from '../../haptics';
import { Icon } from '../../icons';
import { EmptyState, alert } from '../../kit';
import { StageOlos, useStagePerch } from '../../orb/StageOlos';
import { Card, c, font, s } from '../../ui';
import { useHeaderHeight } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gearCat } from '../../data/liftGuide';
import { Zone, fillOf, monthCells, sessionNote, sessionRecords, sessionZone, setsText, shiftMonth } from '../../lib/history';
import { today, volume } from '../../lib/nutrition';
import { fnum, frDate } from '../../lib/suivi';
import { LIGHT, StageTitle, tint } from '../../sport/capsule';
import { IconBtn, Pill, Thumb } from '../../sport/kit';
import { startLive, useLive } from '../../sport/live';
import { Session } from '../../types';

const ZONE: Record<Zone, string> = { Bras: LIGHT.pink, Dos: LIGHT.blue, Jambes: LIGHT.mint, Pectoraux: LIGHT.violet, 'Épaules': LIGHT.coral, Abdos: LIGHT.teal, Autre: '#B8B2CC' };
const OLOS = 56, JARH = 40;
const tons = (kg: number) => (kg >= 1000 ? `${fnum(kg / 1000)} t` : `${Math.round(kg)} kg`);

/** Bocal d'une séance : la couleur dit le muscle, le niveau dit le volume. */
const Jar = React.memo(function Jar({ col, fill }: { col: string; fill: number }) {
  const y = 37 - 24 * fill;
  return (
    <Svg width={30} height={JARH} viewBox="0 0 30 40">
      <Rect x={9} y={1} width={12} height={5} rx={2} fill="#6F6C80" />
      <Path d={`M5.5 ${y}h19V33a4 4 0 0 1-4 4h-11a4 4 0 0 1-4-4z`} fill={col} opacity={0.88} />
      <Path d={`M5.5 ${y}h19`} stroke="#FFFFFF" strokeWidth={1.4} />
      <Path d="M10 6h10v5c4 2 6 5 6 9v13a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V20c0-4 2-7 6-9z" fill="rgba(221,232,240,0.07)" stroke="rgba(221,232,240,0.5)" strokeWidth={1} />
      <Path d="M8 19v12" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.4} strokeLinecap="round" />
    </Svg>);
});
const Stat = ({ v, l }: { v: string; l: string }) => <View style={{ flex: 1 }}><Text style={st.num}>{v}</Text><Text style={st.mute}>{l}</Text></View>;

/**
 * Historique des séances : un mois en bocaux, posés sur des étagères (une rangée par semaine).
 * Toucher un bocal ouvre la séance dessous, avec ses exercices, ses records et le bouton pour la refaire.
 */
export default function Historique({ navigation }: any) {
  const { sessions, removeSession } = useStore();
  const live = useLive();
  const sorted = useMemo(() => sessions.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? 0) - (b.start ?? 0)), [sessions]);
  const now = today().slice(0, 7), firstM = sorted[0]?.date.slice(0, 7) ?? now, lastM = sorted[sorted.length - 1]?.date.slice(0, 7) ?? now;
  const [month, setMonth] = useState(lastM);
  const [day, setDay] = useState<string | null>(null);
  const records = useMemo(() => sessionRecords(sorted), [sorted]);
  const inMonth = useMemo(() => sorted.filter((x) => x.date.startsWith(month)), [sorted, month]);
  const byDay = useMemo(() => { const m = new Map<string, Session[]>(); inMonth.forEach((x) => m.set(x.date, [...(m.get(x.date) ?? []), x])); return m; }, [inMonth]);
  const cells = useMemo(() => monthCells(month), [month]);
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const sel = day && byDay.has(day) ? day : inMonth[inMonth.length - 1]?.date ?? null;
  const shown = sel ? byDay.get(sel)! : [];
  const title = new Date(`${month}-15T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  useLayoutEffect(() => { navigation.setOptions({ headerTitleAlign: 'left', headerTitle: () => <StageTitle title="Historique" sub={`${sessions.length} séance${sessions.length > 1 ? 's' : ''} en tout`} /> }); }, [sessions.length]);
  const move = (by: number) => { setMonth((m) => shiftMonth(m, by)); setDay(null); };
  const zones = Array.from(new Set(inMonth.map(sessionZone)));
  const lifted = inMonth.reduce((t, x) => t + volume(x), 0);
  const nRec = inMonth.reduce((t, x) => t + (records.get(x.id)?.size ?? 0), 0);
  const olos = useStagePerch('SportHistorique'), headH = useHeaderHeight(), ins = useSafeAreaInsets(), at = useRef({ block: 0, olos: 0 });
  const perch = () => olos.spot(16 + 10 + OLOS / 2, headH - ins.top - 4 + at.current.block + at.current.olos + 7 + OLOS / 2);

  const redo = (x: Session) => {
    if (live) { navigation.navigate('SportLive'); return; }
    startLive(x.title, x.exercises.filter((e) => e.sets.length).map((e) => ({ exerciseId: e.exerciseId, name: e.name, sets: e.sets.length, reps: Math.max(...e.sets.map((t) => t.reps)), weightKg: Math.max(...e.sets.map((t) => t.weightKg)) || undefined })), sessions);
    navigation.navigate('SportLive');
  };
  const remove = (x: Session) => alert('Supprimer cette séance ?', `${x.title}, ${frDate(x.date)}. Elle ne comptera plus dans tes progrès.`, [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => removeSession(x.id) }]);

  if (!sessions.length) return (
    <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28}><View style={{ padding: 16 }}><EmptyPreview title="Ton premier bocal" body="Chaque séance terminée remplit un bocal, avec tes exercices et tes records. Tu pourras la refaire en un geste." action="Lancer une séance" onAction={() => navigation.popTo('Tabs', { screen: 'Sport' })} preview={[{ label: 'Séances ce mois-ci', pct: 0.5 }, { label: 'Kilos soulevés', pct: 0.7 }, { label: 'Records', pct: 0.3 }]} /></View></ScrollView>);

  return (
    <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e: any) => olos.scroll(e.nativeEvent.contentOffset.y)}>
      <View style={{ marginHorizontal: -16, paddingHorizontal: 14 }}>
        <LinearGradient pointerEvents="none" colors={['rgba(155,123,255,0)', 'rgba(155,123,255,0.16)', 'rgba(155,123,255,0.03)']} style={StyleSheet.absoluteFill} />
        <View style={st.monthRow}>
          <View style={{ opacity: month > firstM ? 1 : 0.25 }} pointerEvents={month > firstM ? 'auto' : 'none'}><IconBtn name="back" size={44} label="Mois précédent" onPress={() => move(-1)} /></View>
          <Text style={st.month}>{title.charAt(0).toUpperCase() + title.slice(1)}</Text>
          <View style={{ opacity: month < now ? 1 : 0.25 }} pointerEvents={month < now ? 'auto' : 'none'}><IconBtn name="chevron" size={44} label="Mois suivant" onPress={() => move(1)} /></View>
        </View>
        <View style={{ flexDirection: 'row', paddingHorizontal: 4, marginTop: 8, marginBottom: 12 }}>
          <Stat v={String(inMonth.length)} l={inMonth.length > 1 ? 'séances' : 'séance'} /><Stat v={tons(lifted)} l={lifted >= 1000 ? 'soulevées' : 'soulevés'} /><Stat v={String(nRec)} l={nRec > 1 ? 'records' : 'record'} />
        </View>
        <View style={{ flexDirection: 'row' }}>{'LMMJVSD'.split('').map((d, i) => <Text key={i} style={[st.mute, { flex: 1, textAlign: 'center' }]}>{d}</Text>)}</View>
        <Animated.View key={month} entering={FadeIn.duration(220)}>
          {weeks.map((w, i) => (
            <View key={i} style={{ marginTop: 4 }}>
              <View style={st.shelf} />
              <View style={{ flexDirection: 'row' }}>
                {Array.from({ length: 7 }, (_, j) => {
                  const d = w[j]; if (!d) return <View key={j} style={st.cell} />;
                  const list = byDay.get(d), x = list?.[list.length - 1], col = x ? ZONE[sessionZone(x)] : undefined, on = d === sel;
                  if (!x || !col) return <View key={j} style={st.cell}><Text style={[st.day, d === today() && { color: c.text }]}>{Number(d.slice(8))}</Text></View>;
                  return (
                    <Pressable key={j} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${frDate(d)}, ${x.title}, ${sessionZone(x)}`} onPress={() => { hTick(); setDay(d); }}
                      style={[st.cell, { borderColor: on ? col : 'transparent', backgroundColor: on ? `${col}2E` : undefined }]}>
                      <Jar col={col} fill={fillOf(x, inMonth)} />
                      <Text style={[st.day, { color: '#E6E1F2' }]}>{Number(d.slice(8))}{list!.length > 1 ? ` ×${list!.length}` : ''}</Text>
                    </Pressable>);
                })}
              </View>
            </View>))}
        </Animated.View>
        {zones.length ? <View style={st.legend}>{zones.map((z) => <View key={z} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: ZONE[z] }} /><Text style={st.legT}>{z}</Text></View>)}</View>
          : <Text style={[st.mute, { textAlign: 'center', paddingVertical: 14 }]}>Aucune séance ce mois-ci.</Text>}
        <LinearGradient colors={['#1E1D27', '#6F6C80', '#CFCADF', '#6F6C80', '#1E1D27']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 4, marginHorizontal: -14 }} />
      </View>

      {shown.slice().reverse().map((x, n) => {
        const z = sessionZone(x), col = ZONE[z], rec = records.get(x.id);
        const body = (id: string) => gearCat(id) === 'Poids du corps';
        const missing = x.exercises.filter((e) => e.sets.length && !body(e.exerciseId) && e.sets.every((t) => !t.weightKg)).length;
        const v = volume(x);
        return (
          <View key={x.id} onLayout={(e) => { if (n === 0) { at.current.block = e.nativeEvent.layout.y; perch(); } }} style={{ marginTop: 14 }}>
            <Card pad={16} accent={col} style={{ marginBottom: 10, borderWidth: 1, borderColor: `${col}57`, backgroundColor: tint(col, 0.09) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: col, fontFamily: font.semi, fontSize: 13 }}>{new Date(`${x.date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}{z === 'Autre' ? '' : `, ${z.toLowerCase()}`}</Text>
                  <Text accessibilityRole="header" numberOfLines={2} style={st.title}>{x.title}</Text>
                </View>
                {x.exercises.length ? <Pressable accessibilityRole="button" onPress={() => { hTap(); redo(x); }} style={[st.redo, { borderColor: `${col}73` }]}><Icon name={live ? 'play' : 'swap'} size={16} color={c.text} /><Text style={st.redoT}>{live ? 'En cours' : 'Refaire'}</Text></Pressable> : null}
              </View>
              <View style={st.stats}><Stat v={String(x.minutes)} l="minutes" /><Stat v={v ? Math.round(v).toLocaleString('fr-FR') : '0'} l="kg soulevés" /><Stat v={String(Math.round(x.kcal))} l="kcal" /></View>
            </Card>
            {x.exercises.length ? (
              <Card pad={14} style={{ marginBottom: 10 }}>
                {x.exercises.filter((e) => e.sets.length).map((e, i) => (
                  <Pressable key={`${e.exerciseId}${i}`} accessibilityRole="button" onPress={() => { hTap(); navigation.navigate('SportExercice', { id: e.exerciseId }); }} style={[st.ex, i > 0 && st.sep]}>
                    <Thumb id={e.exerciseId} size={48} />
                    <View style={{ flex: 1 }}><Text style={st.exT} numberOfLines={2}>{e.name}</Text><Text style={st.mute}>{setsText(e, body(e.exerciseId))}</Text></View>
                    {rec?.has(e.exerciseId) ? <Pill text="Record" color={col} /> : <Icon name="chevron" size={16} color="#7E7992" />}
                  </Pressable>))}
                {x.finisher ? <View style={[st.ex, st.sep]}><View style={st.fin}><Icon name="flame" size={22} color={c.coral} /></View><View style={{ flex: 1 }}><Text style={st.exT}>Finisher, {x.finisher.name}</Text><Text style={st.mute}>Score : {x.finisher.score}</Text></View></View> : null}
                {x.note ? <Text style={[st.mute, { paddingVertical: 10 }]}>{x.note}</Text> : null}
              </Card>) : null}
            {n === 0 ? (
              <View onLayout={(e) => { at.current.olos = e.nativeEvent.layout.y; perch(); }} style={st.olos}>
                <View style={{ marginLeft: -4 }}><StageOlos route="SportHistorique" size={OLOS} bandana rest={<Icon name="sparkle" size={20} color={c.accentSoft} />} /></View>
                <Text style={st.note}>{x.exercises.length ? sessionNote(x, sorted, rec?.size ?? 0, missing) : 'Séance notée sans exercices : seules la durée et la dépense comptent.'}</Text>
              </View>) : null}
            <Pressable accessibilityRole="button" onPress={() => { hTap(); remove(x); }} style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#A29DB3', fontFamily: font.medium, fontSize: 13.5 }}>Supprimer cette séance</Text></Pressable>
          </View>);
      })}
    </ScrollView>);
}

const st = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { color: c.text, fontFamily: font.display, fontSize: 21 },
  num: { color: c.text, fontFamily: font.numMedium, fontSize: 22 },
  mute: { color: '#A29DB3', fontFamily: font.regular, fontSize: 12.5 },
  shelf: { position: 'absolute', left: 0, right: 0, top: JARH + 3, height: 2, backgroundColor: '#5D5A6C' },
  cell: { flex: 1, height: JARH + 24, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 2, borderRadius: 12, borderWidth: 1, borderColor: 'transparent' },
  day: { color: '#7E7992', fontFamily: font.medium, fontSize: 12, lineHeight: 17 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 4, paddingVertical: 12 },
  legT: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 12.5 },
  title: { color: c.text, fontFamily: font.display, fontSize: 25, lineHeight: 31 },
  redo: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 46, paddingHorizontal: 14, borderRadius: 15, borderWidth: 1 },
  redoT: { color: c.text, fontFamily: font.semi, fontSize: 14 },
  stats: { flexDirection: 'row', marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.12)' },
  ex: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.1)' },
  exT: { color: c.text, fontFamily: font.semi, fontSize: 14.5 },
  fin: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(240,138,108,0.14)' },
  olos: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(201,184,255,0.28)', backgroundColor: 'rgba(21,19,27,0.94)', paddingHorizontal: 12, paddingVertical: 6 },
  note: { flex: 1, color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
});
