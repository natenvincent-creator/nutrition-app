import React, { useLayoutEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { todayPrograms } from '../../lib/pain';
import { WEEKS, cycleAt } from '../../lib/cycle';
import { useStore } from '../../store';
import { hTap } from '../../haptics';
import { Icon } from '../../icons';
import { Card, c, font, s } from '../../ui';
import { liftName } from '../../data/liftInfo';
import { bestScore, finisher, scoreText, suggestFinisher } from '../../data/finishers';
import { BigBtn, Thumb } from '../../sport/kit';
import { BLOCK_COLOR, BlockHead, Check, DrillRow, Flames, Seg, Timeline } from '../../sport/blockKit';
import { WarmMode, cooldownPreview, musclesText, warmupPreview, warmupWhy } from '../../sport/blocks';
import { useRecovery } from '../../sport/recoveryKit';
import { defaultOpts, estMinutes, startLive } from '../../sport/live';
import { finisherBus } from '../../sport/pick';
import { FinisherPlan } from '../../types';
import { Footer, useFooterEnd } from '../../nav/footer';

type FinMode = 'end' | 'none';

/**
 * « Avant de commencer » : on règle l'échauffement (complet, court, passer), le finisher et le retour au calme
 * pour aujourd'hui, avec la raison de chaque conseil. La séance type n'est pas modifiée.
 */
export default function Avant({ route, navigation }: any) {
  const footerEnd = useFooterEnd();
  const { programs, sessions, settings } = useStore();
  const rec = useRecovery();
  const p = todayPrograms(programs, settings, sessions).find((x) => x.id === route.params?.id) ?? programs.find((x) => x.id === route.params?.id);
  const d = defaultOpts(p), cyc = cycleAt(settings.cycle);
  const [warm, setWarm] = useState<WarmMode>(d.warmup);
  const [fin, setFin] = useState<FinisherPlan | null>(d.finisher ?? (p ? suggestFinisher(p.exercises) : null));
  const [finMode, setFinMode] = useState<FinMode>(d.finisher ? 'end' : 'none');
  const [cool, setCool] = useState(d.cooldown);
  const [why, setWhy] = useState(false);
  useLayoutEffect(() => { navigation.setOptions({ title: 'Avant de commencer' }); }, []);
  if (!p) return <View style={s.screen}><Text style={{ color: c.mute }}>Séance introuvable.</Text></View>;

  const wp = warmupPreview(p.exercises, warm === 'off' ? 'full' : warm, sessions);
  const cp = cooldownPreview(p.exercises);
  const pctOf = (m: string) => rec.muscles.find((x) => x.m === m)?.pct ?? 1;
  const last = sessions.length ? new Date(sessions[sessions.length - 1].date).getTime() : null;
  const whyLines = warmupWhy({ muscles: wp.muscles, pct: pctOf as any, heavy: wp.heavy, hoursSinceLast: last ? (Date.now() - last) / 3.6e6 : null });
  const lowRec = wp.muscles.some((m) => pctOf(m) < 0.8);
  const f = fin ? finisher(fin.id) : null;
  const best = fin ? bestScore(sessions, fin.id, fin.exerciseId) : null;
  const mins = { warmup: warm === 'off' ? 0 : wp.minutes, main: estMinutes(p.exercises), finisher: finMode === 'end' && f ? f.minutes : 0, cooldown: cool ? cp.minutes : 0 };
  const total = mins.warmup + mins.main + mins.finisher + mins.cooldown;

  const otherFin = () => {
    finisherBus.onPick = (x) => { setFin(x); setFinMode('end'); };
    navigation.navigate('SportFinishers', { pick: true, exercises: p.exercises, current: fin });
  };
  const go = () => {
    startLive(p.name, p.exercises, sessions, p.id, { warmup: warm, finisher: finMode === 'end' ? fin : null, cooldown: cool });
    navigation.replace('SportLive');
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: footerEnd, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View>
          <Text style={st.title}>{p.name}</Text>
          <Text style={st.sub}>{p.exercises.length} exercices, environ {total} min</Text>
          {cyc ? <Text style={[st.sub, { color: c.mint }]}>Semaine {cyc.week + 1} sur 6 : {WEEKS[cyc.week].title.toLowerCase()}</Text> : null}
        </View>
        <Timeline parts={[{ key: 'warmup', min: mins.warmup }, { key: 'main', min: mins.main }, { key: 'finisher', min: mins.finisher }, { key: 'cooldown', min: mins.cooldown }]} />

        <Card pad={14}>
          <BlockHead n={1} kind="warmup" sub={`Préparé pour ${musclesText(wp.muscles)}`} right={lowRec ? <Text style={st.adv}>Conseillé</Text> : undefined} />
          <View style={{ marginTop: 12 }}>
            <Seg value={warm} color={BLOCK_COLOR.warmup} onChange={setWarm} options={[{ id: 'full', label: `Inclure, ${warmupPreview(p.exercises, 'full', sessions).minutes} min` }, { id: 'short', label: `Court, ${warmupPreview(p.exercises, 'short', sessions).minutes} min` }, { id: 'off', label: 'Passer' }]} />
          </View>
          {warm !== 'off' && (
            <View style={{ marginTop: 10 }}>
              {wp.lines.map((x, k) => <DrillRow key={k} name={x.name} detail={x.detail} pose={x.pose} color={BLOCK_COLOR.warmup} />)}
              {wp.heavy && <DrillRow id={wp.heavy.exerciseId} name={`Série légère : ${wp.heavy.name}`} sub={`${String(wp.heavy.light.kg).replace('.', ',')} kg × ${wp.heavy.light.reps}, la moitié de ta charge`} color={BLOCK_COLOR.warmup} />}
            </View>)}
          <Pressable onPress={() => { hTap(); setWhy((v) => !v); }} style={st.whyBtn}>
            <Icon name="info" size={15} color={c.accentSoft} /><Text style={st.whyBtnT}>Pourquoi ?</Text><Icon name={why ? 'up' : 'down'} size={14} color={c.accentSoft} />
          </Pressable>
          {why && <View style={{ gap: 6, marginTop: 4 }}>{whyLines.map((w, k) => <Text key={k} style={st.whyT}>{w}</Text>)}</View>}
        </Card>

        <Card pad={14}>
          <BlockHead n={2} kind="main" sub={`${p.exercises.reduce((t, e) => t + e.sets, 0)} séries${sessions.length ? ', charges proposées selon ta dernière séance' : ' : commence léger, on règle les charges au fil des séances'}`} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {p.exercises.slice(0, 8).map((e, k) => <Thumb key={k} id={e.exerciseId} size={42} />)}
          </View>
        </Card>

        <Card pad={14}>
          <BlockHead n={3} kind="finisher" sub={f && fin ? `${f.name}, ${liftName(fin.exerciseId)}` : 'Aucun finisher prévu'} right={f ? <Flames n={f.flames} /> : undefined} />
          <View style={{ marginTop: 12 }}>
            <Seg value={finMode} color={BLOCK_COLOR.finisher} onChange={(v) => (v === 'end' && !fin ? otherFin() : setFinMode(v))} options={[{ id: 'end', label: 'À la fin' }, { id: 'none', label: 'Pas aujourd\'hui' }]} />
          </View>
          {f && fin && finMode === 'end' && (
            <View style={{ marginTop: 10, gap: 8 }}>
              <Text style={st.finShort}>{f.short}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="trophy" size={15} color={best != null ? c.amber : c.mute} />
                <Text style={st.finRec}>{best != null ? `Record : ${scoreText(f.score, best)}. À battre aujourd'hui.` : 'Premier essai : ton score servira de référence.'}</Text>
              </View>
            </View>)}
          <Pressable onPress={otherFin} style={st.whyBtn}><Icon name="swap" size={15} color={c.accentSoft} /><Text style={st.whyBtnT}>{fin ? 'Choisir un autre finisher' : 'Choisir un finisher'}</Text></Pressable>
        </Card>

        <Pressable onPress={() => { hTap(); setCool((v) => !v); }}>
          <Card pad={14}>
            <BlockHead n={4} kind="cooldown" sub={`${cp.lines.length} étirements des muscles travaillés, ${cp.minutes} min`} right={<Check on={cool} color={BLOCK_COLOR.cooldown} />} />
            {cool && <View style={{ marginTop: 8 }}>{cp.lines.map((x, k) => <DrillRow key={k} name={x.name} detail={x.detail} pose={x.pose} color={BLOCK_COLOR.cooldown} />)}</View>}
          </Card>
        </Pressable>
        <Text style={st.foot}>Ces choix valent pour aujourd'hui. Pour changer la séance type, utilise « Modifier ».</Text>
      </ScrollView>
      <Footer><BigBtn icon="play" title={`Lancer la séance, ${total} min`} onPress={go} /></Footer>
    </View>);
}

const st = StyleSheet.create({
  title: { color: c.text, fontFamily: font.display, fontSize: 26, letterSpacing: -0.3 },
  sub: { color: c.mute, fontFamily: font.regular, fontSize: 13.5, marginTop: 2 },
  adv: { color: BLOCK_COLOR.warmup, fontFamily: font.semi, fontSize: 12, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: `${BLOCK_COLOR.warmup}1A`, overflow: 'hidden' },
  whyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, alignSelf: 'flex-start' },
  whyBtnT: { color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5 },
  whyT: { color: c.text, fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  finShort: { color: c.mute, fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  finRec: { flex: 1, color: c.text, fontFamily: font.medium, fontSize: 13 },
  foot: { color: c.mute, fontFamily: font.regular, fontSize: 12, textAlign: 'center' },
});
