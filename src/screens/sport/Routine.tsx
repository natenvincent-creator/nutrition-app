import { PAGE_END } from '../../lib/pageEnd';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, Vibration, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { c, font, s } from '../../ui';
import { Icon } from '../../icons';
import { hMed, hSuccess, hTap } from '../../haptics';
import { h } from '../../hubKit';
import { ROUTINES } from '../../data/routines';
import { today } from '../../lib/nutrition';
import { Mannequin } from '../../sport/Mannequin';
import { ScoreRing } from '../../sport/recoveryKit';
import { BigBtn } from '../../sport/kit';
import { breathAt } from '../../sport/guideSteps';

const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.max(0, t) % 60).padStart(2, '0')}`;

/** Routine de récupération guidée : un mouvement après l'autre, minuteur, côté gauche puis droit. */
export default function RoutineScreen({ route, navigation }: any) {
  const rt = ROUTINES.find((x) => x.id === route.params?.id) ?? ROUTINES[0];
  const { settings, setSettings } = useStore();
  const { width } = useWindowDimensions();
  // Étapes à plat : un mouvement « par côté » compte deux étapes.
  const steps = rt.moves.flatMap((m, i) => (m.sides ? [{ m, i, side: 'côté gauche' }, { m, i, side: 'côté droit' }] : [{ m, i, side: '' }]));
  const [k, setK] = useState(0);
  const [left, setLeft] = useState(steps[0].m.secs);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  const saved = useRef(false);
  useLayoutEffect(() => { navigation.setOptions({ title: rt.title }); }, []);

  const go = (n: number) => {
    if (n >= steps.length) { finish(); return; }
    const j = Math.max(0, n); setK(j); setLeft(steps[j].m.secs); hMed();
  };
  const finish = () => {
    setDone(true); hSuccess();
    if (!saved.current) { saved.current = true; setSettings({ ...settings, routinesDone: [...(settings.routinesDone ?? []).slice(-30), { date: today(), id: rt.id }] }); }
  };
  useEffect(() => {
    if (paused || done) return;
    const t = setInterval(() => setLeft((v) => v - 1), 1000);
    return () => clearInterval(t);
  }, [paused, done]);
  useEffect(() => { if (left <= 0 && !done) go(k + 1); }, [left]);

  const cur = steps[k], next = steps[k + 1];
  // Respiration lente : Holmos donne le rythme (vibration courte pour inspirer, longue pour souffler).
  const slow = /souffle 6 s/.test(cur.m.cue), br = breathAt(cur.m.secs - left);
  useEffect(() => { if (slow && !paused && !done) Vibration.vibrate(br.inhale ? 60 : 240); }, [slow, br.inhale, paused, done]);
  if (done) return (
    <View style={[s.screen, { alignItems: 'center', justifyContent: 'center', paddingBottom: PAGE_END }]}>
      <ScoreRing value={1} size={150} stroke={8} color={c.mint}><Icon name="check" size={44} color={c.mint} stroke={2.2} /></ScoreRing>
      <Text style={[st.title, { marginTop: 20 }]}>Routine terminée</Text>
      <Text style={[h.muted, { marginTop: 6, textAlign: 'center' }]}>{rt.moves.length} mouvements, la récupération en tient compte.</Text>
      <BigBtn title="Retour" onPress={() => navigation.goBack()} style={{ marginTop: 24, alignSelf: 'stretch' }} />
    </View>);

  return (
    <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false}>
      <Text style={[h.muted, { textAlign: 'center' }]}>Mouvement {cur.i + 1} sur {rt.moves.length}</Text>
      <View style={st.bars}>
        {rt.moves.map((_, i) => <View key={i} style={st.bar}><View style={[st.fill, { backgroundColor: rt.color, width: i < cur.i ? '100%' : i === cur.i ? `${Math.round((1 - left / cur.m.secs) * 100)}%` : '0%' }]} /></View>)}
      </View>
      <View style={[st.hero, { backgroundColor: `${rt.color}10` }]}>
        <Mannequin key={cur.m.pose} pose={cur.m.pose} size={Math.min(280, width - 80)} animate paused={paused} bare />
      </View>
      <Text style={st.title}>{cur.m.name}</Text>
      <Text style={st.cue}>{cur.m.cue}</Text>
      {slow ? <Text style={[st.title, { color: rt.color }]}>{br.inhale ? 'Inspire' : 'Souffle'}, {br.count}</Text> : null}
      <View style={{ alignItems: 'center', marginTop: 18 }}>
        <ScoreRing value={left / cur.m.secs} size={140} stroke={8} color={rt.color}>
          <Text style={st.time}>{mmss(left)}</Text>
          {cur.side ? <Text style={h.muted}>{cur.side}</Text> : null}
        </ScoreRing>
      </View>
      <View style={st.ctrls}>
        <Pressable accessibilityLabel="Précédent" onPress={() => { hTap(); go(k - 1); }} style={st.side}><Icon name="prev" size={22} color={c.text} /></Pressable>
        <Pressable accessibilityLabel={paused ? 'Reprendre' : 'Pause'} onPress={() => { hTap(); setPaused((v) => !v); }} style={st.main}><Icon name={paused ? 'play' : 'pause'} size={30} color={c.ink} stroke={2} /></Pressable>
        <Pressable accessibilityLabel="Suivant" onPress={() => { hTap(); go(k + 1); }} style={st.side}><Icon name="next" size={22} color={c.text} /></Pressable>
      </View>
      <Text style={[h.muted, { textAlign: 'center', marginTop: 16 }]}>{next ? `Ensuite : ${next.m.name}${next.side ? `, ${next.side}` : ''}` : 'Dernier mouvement'}</Text>
    </ScrollView>);
}

const st = StyleSheet.create({
  bars: { flexDirection: 'row', gap: 4, marginTop: 10 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  hero: { alignItems: 'center', marginTop: 14, borderRadius: 26, paddingVertical: 6 },
  title: { color: c.text, fontFamily: font.display, fontSize: 24, textAlign: 'center', marginTop: 12 },
  cue: { color: c.mute, fontFamily: font.regular, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 6, paddingHorizontal: 10 },
  time: { color: c.text, fontFamily: font.num, fontSize: 42 },
  ctrls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 18, marginTop: 20 },
  side: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.04)' },
  main: { width: 76, height: 76, borderRadius: 38, backgroundColor: c.light, alignItems: 'center', justifyContent: 'center' },
});
