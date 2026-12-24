import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { KScroll as ScrollView } from '../../keyboard';
import { uid, useStore } from '../../store';
import { Program, Settings } from '../../types';
import { DaysPerWeek, daysFor, planExercises } from '../../data/readyPrograms';
import { READY_GEAR, ReadyGear } from '../../data/readySessions';
import { DAY_NAMES, activePlan, dowOf, dropPlan, nextMonday, programDays, startPlan } from '../../lib/programWeek';
import { setsPerMuscle } from '../../lib/sessionReview';
import { today } from '../../lib/nutrition';
import { frDate } from '../../lib/suivi';
import { BodyMap } from '../../sport/BodyMap';
import { bestSide } from '../../sport/lit';
import { estMinutes } from '../../sport/live';
import { MuscleKey } from '../../sport/muscles';
import { Footer, useFooterEnd } from '../../nav/footer';
import { hSuccess, hTap, hTick } from '../../haptics';
import { Icon } from '../../icons';
import { Button } from '../../kit';
import { c, font, s } from '../../ui';

/** Trois teintes selon les séries : au repère, à mi-chemin, un peu. */
const shade = (sets: number, full: number) => (sets >= full ? '#C9B8FF' : sets >= full / 2 ? '#8462E6' : '#4A3B78');
const lit = (sets: [MuscleKey, number][], full: number) => Object.fromEntries(sets.map(([m, n]) => [m, shade(n, full)])) as Partial<Record<MuscleKey, string>>;
const STAGE = 292;

/** Programmes complets : deux réglages (lieu, jours), le corps s'allume selon les séries, et la semaine se remplit. */
export default function Complet({ navigation }: any) {
  const { programs, setPrograms, sessions, settings, setSettings, profile, setProfile } = useStore(), { width: W } = useWindowDimensions(), footerEnd = useFooterEnd();
  const cur = activePlan(programs), day = today(), monday = nextMonday(day);
  const [gear, setGear] = useState<ReadyGear>(cur?.gear ?? 'salle');
  const [want, setWant] = useState<DaysPerWeek>((cur?.days as DaysPerWeek) ?? (Math.min(5, Math.max(2, profile.about?.sessionsPerWeek ?? 4)) as DaysPerWeek));
  const allowed = daysFor(gear), days = (allowed.includes(want) ? want : allowed[allowed.length - 1]) as DaysPerWeek;
  const [from, setFrom] = useState(monday), [open, setOpen] = useState<number | null>(null);
  const [undo, setUndo] = useState<{ programs: Program[]; cycle: Settings['cycle']; perWeek?: number } | null>(null);
  const same = !!cur && cur.gear === gear && cur.days === days;

  const first = dowOf(same ? cur!.from : from), order = (d: number) => (d - first + 7) % 7; // la première séance en tête
  const week = useMemo(() => programDays(gear, days, same ? cur!.from : from).map((x) => { const ex = planExercises(x.session); return { ...x, ex, min: estMinutes(ex), sets: setsPerMuscle(ex) }; }).sort((a, b) => order(a.day) - order(b.day)), [gear, days, from, same, cur?.from]);
  const all = useMemo(() => week.flatMap((x) => x.ex), [week]), body = useMemo(() => lit(setsPerMuscle(all), 9), [all]);
  const minutes = Math.round(week.reduce((a, x) => a + x.min, 0) / week.length), total = all.reduce((a, e) => a + e.sets, 0);
  useEffect(() => { setOpen(null); }, [gear, days, from]);

  const step = (k: number) => { const n = allowed[allowed.indexOf(days) + k]; if (n) { hTick(); setUndo(null); setWant(n); } };
  const perWeek = (n?: number) => setProfile({ ...profile, about: { ...profile.about, sessionsPerWeek: n } as typeof profile.about });
  const start = () => {
    const r = startPlan({ programs, sessions, cycle: settings.cycle, gear, days, from, id: uid });
    setUndo({ programs, cycle: settings.cycle, perWeek: profile.about?.sessionsPerWeek });
    setPrograms(r.programs); setSettings((p) => ({ ...p, cycle: r.cycle })); perWeek(days); hSuccess();
  };
  const back = () => { if (!undo) return; hTap(); setPrograms(undo.programs); setSettings((p) => ({ ...p, cycle: undo.cycle })); perWeek(undo.perWeek); setUndo(null); };
  const stop = () => { setUndo({ programs, cycle: settings.cycle, perWeek: profile.about?.sessionsPerWeek }); setPrograms(dropPlan(programs, sessions)); setSettings((p) => ({ ...p, cycle: { boosts: p.cycle?.boosts } })); };

  const when = from === day ? 'aujourd\'hui' : `${DAY_NAMES[dowOf(from)].toLowerCase()} ${frDate(from)}`;
  const bw = Math.min(112, (W - 178) / 2);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: footerEnd }} showsVerticalScrollIndicator={false}>
        <View style={{ marginHorizontal: -16 }}>
          <View style={{ height: STAGE, backgroundColor: '#14111C', overflow: 'hidden' }}>
            <Svg width={W} height={STAGE} viewBox={`0 0 390 ${STAGE}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}><Path d="M195 -60C70 -40 0 80 0 292M195 -60C320 -40 390 80 390 292M195 -60V292M-10 190C90 166 300 166 400 190" stroke="rgba(233,228,255,0.12)" strokeWidth={1.3} fill="none" /></Svg>
            <View style={{ position: 'absolute', left: 20, top: 22, width: 134 }}>
              <Text style={st.soft}>Par semaine</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7 }}><Text allowFontScaling={false} style={st.huge}>{days}</Text><Text style={st.soft}>jours</Text></View>
              <Text style={st.text}>{minutes} min chacune{'\n'}{total} séries en tout</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
                <Round sign="−" label="Un jour de moins" off={days === allowed[0]} onPress={() => step(-1)} />
                <Round sign="+" label="Un jour de plus" main off={days === allowed[allowed.length - 1]} onPress={() => step(1)} />
              </View>
            </View>
            <View accessible accessibilityLabel="Muscles travaillés dans la semaine, de face et de dos" style={{ position: 'absolute', right: 12, top: 18, flexDirection: 'row', gap: 2 }}>
              <BodyMap side="face" state={body} width={bw} /><BodyMap side="dos" state={body} width={bw} />
            </View>
          </View>
          <LinearGradient colors={['#55515F', '#D9D5E6', '#55515F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 5 }} />
          <View style={{ height: 14, backgroundColor: '#121017' }} />
        </View>

        <Seg items={READY_GEAR.map((g) => ({ v: g.id, l: g.label }))} value={gear} onChange={(g) => { hTick(); setUndo(null); setGear(g as ReadyGear); }} />
        <Text style={[st.soft, { lineHeight: 20, marginTop: 12 }]}>Plus un muscle est clair, plus il a de séries dans la semaine.</Text>
        {gear === 'corps' ? <Text style={[st.soft, { color: '#F3D7AE', lineHeight: 20, marginTop: 8 }]}>Sans matériel, le dos travaille peu. Avec des haltères, le programme sera plus complet. Au-delà de trois jours, les séances se répéteraient.</Text> : null}

        <Text accessibilityRole="header" style={st.h}>{!same ? 'Ta semaine' : cur!.from > day ? `Commence ${DAY_NAMES[dowOf(cur!.from)].toLowerCase()} ${frDate(cur!.from)}` : 'Ta semaine en place'}</Text>
        {!same && monday !== day ? <View style={{ marginBottom: 10 }}><Seg items={[{ v: monday, l: `Dès ${DAY_NAMES[0].toLowerCase()} ${frDate(monday)}` }, { v: day, l: 'Dès aujourd\'hui' }]} value={from === day ? day : monday} onChange={(v) => { hTick(); setFrom(v); }} /></View> : null}
        {week.map((x, i) => { const on = open === i; return (
          <Animated.View layout={LinearTransition.duration(200)} key={x.session.id} style={st.line}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={`${DAY_NAMES[x.day]}, ${x.session.name}, ${x.min} minutes`} onPress={() => { hTap(); setOpen(on ? null : i); }} style={st.row}>
              <BodyMap side={bestSide(x.ex)} state={lit(x.sets, 5)} width={30} />
              <View style={{ flex: 1 }}><Text style={st.soft}>{DAY_NAMES[x.day]}</Text><Text style={st.name}>{x.session.name}</Text></View>
              <Text style={st.soft}>{x.min} min</Text><Icon name={on ? 'up' : 'down'} size={16} color={c.mute} />
            </Pressable>
            {on ? <Animated.View entering={FadeIn.duration(200)} style={{ paddingLeft: 44, paddingBottom: 10 }}>{x.ex.map((e) => (
              <Pressable key={e.exerciseId} accessibilityRole="button" accessibilityLabel={`${e.name}, ${e.sets} séries de ${e.reps}`} onPress={() => { hTap(); navigation.navigate('SportExercice', { id: e.exerciseId }); }} style={st.ex}>
                <Text style={{ flex: 1, color: '#DAD6E6', fontFamily: font.regular, fontSize: 14.5 }}>{e.name}</Text><Text allowFontScaling={false} style={{ color: '#DAD6E6', fontFamily: font.num, fontSize: 18 }}>{e.sets} × {e.reps}{e.exerciseId === 'side-plank' ? ' s' : ''}</Text>
              </Pressable>))}</Animated.View> : null}
          </Animated.View>); })}
        <Text style={[st.soft, { lineHeight: 20, marginTop: 14 }]}>Une séance manquée glisse au jour suivant. Les charges et les séries montent sur cinq semaines, puis la sixième est plus légère. Tu peux modifier chaque séance dans « Mes séances ».</Text>
        {cur && !undo ? <Button title="Arrêter ce programme" variant="plain" onPress={stop} style={{ marginTop: 6 }} /> : null}
      </ScrollView>
      <Footer>
        {undo ? (
          <View accessibilityLiveRegion="polite" style={st.done}>
            <Icon name="check" size={19} color={c.accentSoft} /><Text numberOfLines={1} style={{ flex: 1, color: c.text, fontFamily: font.semi, fontSize: 14.5 }}>{cur ? 'Programme en place' : 'Programme arrêté'}</Text>
            <Pressable accessibilityRole="button" onPress={back} style={{ height: 48, justifyContent: 'center', paddingHorizontal: 12 }}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14.5 }}>Annuler</Text></Pressable>
          </View>
        ) : same ? <Button title="Voir ma progression" onPress={() => navigation.navigate('SportCycle')} />
          : <Button title={cur ? 'Remplacer mon programme' : `Commencer ${when}`} onPress={start} />}
      </Footer>
    </View>);
}

function Round({ sign, label, main, off, onPress }: { sign: string; label: string; main?: boolean; off?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!off }} disabled={off} onPress={onPress}
      style={({ pressed }) => ({ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: main ? c.light : 'rgba(201,184,255,0.5)', backgroundColor: main ? c.light : 'transparent', opacity: off ? 0.3 : pressed ? 0.7 : 1 })}>
      <Text allowFontScaling={false} style={{ color: main ? c.ink : c.text, fontFamily: font.regular, fontSize: 25, lineHeight: 30 }}>{sign}</Text>
    </Pressable>);
}
function Seg({ items, value, onChange }: { items: { v: string; l: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={st.seg}>{items.map((x) => { const on = x.v === value; return (
      <Pressable key={x.v} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(x.v)} style={[st.segB, on && { backgroundColor: c.light }]}><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: on ? c.ink : '#DAD6E6', fontFamily: font.semi, fontSize: 14 }}>{x.l}</Text></Pressable>); })}</View>);
}
const st = StyleSheet.create({
  soft: { color: '#B9B4C8', fontFamily: font.regular, fontSize: 14 }, huge: { color: c.text, fontFamily: font.num, fontSize: 70, lineHeight: 80 },
  text: { color: '#DAD6E6', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, marginTop: 4 }, h: { color: c.text, fontFamily: font.display, fontSize: 23, marginTop: 22, marginBottom: 8 },
  line: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }, row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 80 },
  name: { color: c.text, fontFamily: font.semi, fontSize: 16, marginTop: 1 }, ex: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
  seg: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)', backgroundColor: '#0C0D11', marginTop: 14 },
  segB: { flex: 1, height: 46, paddingHorizontal: 8, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, borderRadius: 14, paddingLeft: 14, backgroundColor: '#15131B', borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)' },
});
