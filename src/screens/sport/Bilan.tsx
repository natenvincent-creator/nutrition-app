import { doneText } from '../../data/holds';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { uid, useStore } from '../../store';
import { Icon } from '../../icons';
import { c, font, s } from '../../ui';
import { BigBtn, Thumb } from '../../sport/kit';
import { info } from '../../data/liftInfo';
import { play } from '../../orb/sounds';
import { ExerciseLog } from '../../types';
import { useOrbActions } from '../../orb/OrbContext';
import { hSuccess, hTap } from '../../haptics';
import { Card } from '../../ui';
import { FinisherResult } from '../../types';
import type { LiveItem } from '../../sport/live';
import { todayPrograms } from '../../lib/pain';
import { Change, applyChanges, diffSession, programFromItems } from '../../sport/changes';
import { better, finisher, scoreText } from '../../data/finishers';
import { liftName } from '../../data/liftInfo';
import { ADDED, BLOCK_COLOR, Check, Flames } from '../../sport/blockKit';
import { useRecovery } from '../../sport/recoveryKit';
import { MUSCLE_LABEL, MuscleKey, liftMuscles } from '../../sport/muscles';
import { etaText, pctColor } from '../../lib/recovery';
import { useDay } from '../../lib/day';
import { TonContreToi } from '../../Gadgets';
import { trajectories, versus } from '../../lib/versus';
import { today } from '../../lib/nutrition';
import { Footer, useFooterEnd } from '../../nav/footer';

/**
 * Fin de séance : le bilan, les records, le score du finisher, puis ce qui a changé par rapport à la séance type
 * (cases à cocher) : mettre à jour la séance type, en faire une nouvelle, ou la garder telle quelle.
 */
export default function Bilan({ route, navigation }: any) {
  const footerEnd = useFooterEnd();
  const { title, minutes, kcal, exercises, records, programId, saved, items = [], fin, finPrev, warm, cool } = route.params as { title: string; minutes: number; kcal: number; exercises: ExerciseLog[]; records: string[]; programId?: string; saved: boolean; items?: LiveItem[]; fin?: FinisherResult; finPrev?: number | null; warm?: boolean; cool?: boolean };
  useEffect(() => { play('goal'); }, []);
  const { setPrograms, programs, sessions: past, settings } = useStore();
  const vs = React.useMemo(() => (saved ? versus(past, { title, date: today(), exercises }) : null), []);
  const trj = React.useMemo(() => (saved ? trajectories(past, { date: today(), exercises }) : []), []);
  const prog = programs.find((x) => x.id === programId);
  // séance adaptée pour la journée ou une douleur : on ne propose pas de modifier la séance type
  const adapted = !!prog && todayPrograms(programs, settings, past).find((x) => x.id === prog.id)?.exercises !== prog.exercises;
  const [changes, setChanges] = useState<Change[]>(() => (prog && saved && !adapted ? diffSession(prog, items) : []));
  const [decided, setDecided] = useState<string | null>(null);
  const onN = changes.filter((x) => x.on).length;
  const toggle = (k: string) => { hTap(); setChanges((cs) => cs.map((x) => (x.key === k ? { ...x, on: !x.on } : x))); };
  const update = () => { if (!prog) return; setPrograms((ps) => ps.map((x) => (x.id === prog.id ? applyChanges(x, items, changes) : x))); hSuccess(); setDecided(`« ${prog.name} » mise à jour (${onN} changement${onN > 1 ? 's' : ''}).`); say('Séance type mise à jour.', 'ok'); };
  const asNew = () => {
    if (!prog) return;
    const n = applyChanges({ ...prog, plan: undefined, id: uid(), name: `${prog.name} · ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` }, items, changes);
    setPrograms((ps) => [...ps, n]); hSuccess(); setDecided(`Nouvelle séance « ${n.name} » enregistrée. « ${prog.name} » ne change pas.`); say('Nouvelle séance enregistrée.', 'ok');
  };
  const keepAsIs = () => { hTap(); setDecided(`« ${prog?.name} » reste telle quelle.`); };
  const finRec = fin && finPrev != null && better(finisher(fin.id).score, fin.score, finPrev);
  const { say } = useOrbActions();
  const [kept, setKept] = useState(false);
  const sets = exercises.reduce((t, e) => t + e.sets.length, 0);
  const vol = exercises.reduce((t, e) => t + e.sets.reduce((u, x) => u + (x.unit === 's' ? 0 : x.weightKg * x.reps), 0), 0);
  const keep = () => {
    const name = title === 'Séance libre' ? `Séance du ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` : title;
    setPrograms((p) => [...p, items.length ? programFromItems(uid(), name, items) : { id: uid(), name, exercises: exercises.map((e) => ({ exerciseId: e.exerciseId, name: e.name, sets: e.sets.length, reps: e.sets[e.sets.length - 1].reps, weightKg: e.sets[e.sets.length - 1].weightKg || undefined, restSec: info(e.exerciseId).rest })) }]);
    setKept(true); say('Séance ajoutée à tes séances.', 'ok');
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: footerEnd }}>
        <View style={{ alignItems: 'center', marginTop: 6 }}>
          <View style={st.badge}><Icon name={saved ? 'check' : 'close'} size={34} color={saved ? c.mint : c.mute} stroke={2.2} /></View>
          <Text style={st.title}>{saved ? 'Séance terminée' : 'Rien à enregistrer'}</Text>
          <Text style={st.sub}>{title}</Text>
        </View>
        <View style={st.grid}>
          {[{ v: `${minutes} min`, l: 'durée' }, { v: String(sets), l: 'séries' }, { v: vol >= 1000 ? `${(vol / 1000).toFixed(1)} t` : `${vol} kg`, l: 'volume' }, { v: `${kcal}`, l: 'kcal' }].map((x) => (
            <View key={x.l} style={st.stat}><Text style={st.statV}>{x.v}</Text><Text style={st.statL}>{x.l}</Text></View>))}
        </View>
        {records.length > 0 && (
          <View style={st.rec}>
            <Icon name="trophy" size={20} color={c.amber} />
            <Text style={st.recT}>{records.length > 1 ? 'Nouveaux records' : 'Nouveau record'} : {records.join(', ')}</Text>
          </View>)}
        {fin && fin.score > 0 && (
          <View style={[st.rec, { borderColor: 'rgba(240,138,108,0.45)', backgroundColor: 'rgba(240,138,108,0.08)' }]}>
            <Flames n={finisher(fin.id).flames} />
            <View style={{ flex: 1 }}>
              <Text style={st.recT}>Finisher, {fin.name} sur {liftName(fin.exerciseId).toLowerCase()} : {scoreText(finisher(fin.id).score, fin.score)}</Text>
              <Text style={st.meta}>{finRec ? `Nouveau record (avant : ${scoreText(finisher(fin.id).score, finPrev!)}).` : finPrev != null ? `Record : ${scoreText(finisher(fin.id).score, finPrev)}. Holmos te proposera de le battre.` : 'Premier score : il devient ta référence.'}</Text>
            </View>
          </View>)}
        {(warm || cool) && (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            {warm && <View style={[st.blk, { borderColor: `${BLOCK_COLOR.warmup}55` }]}><Icon name="bolt" size={14} color={BLOCK_COLOR.warmup} /><Text style={st.blkT}>Échauffement fait</Text></View>}
            {cool && <View style={[st.blk, { borderColor: `${BLOCK_COLOR.cooldown}55` }]}><Icon name="stretch" size={14} color={BLOCK_COLOR.cooldown} /><Text style={st.blkT}>Étirements faits</Text></View>}
          </View>)}
        {saved && <TonContreToi v={vs} tr={trj} title={title} />}
        {saved && <Next exercises={exercises} navigation={navigation} />}
        {prog && changes.length > 0 && (
          <Card pad={14} style={{ marginTop: 14 }}>
            <Text style={st.chT}>Tu as modifié {prog.name}</Text>
            <Text style={st.meta}>Coche ce que tu veux garder pour la prochaine fois.</Text>
            <View style={{ marginTop: 8 }}>
              {changes.map((x) => (
                <Pressable key={x.key} disabled={!!decided} onPress={() => toggle(x.key)} style={st.chRow}>
                  <Check on={x.on} color={x.kind === 'skip' ? c.coral : ADDED} />
                  <View style={{ flex: 1 }}>
                    <Text style={st.name}>{x.title}</Text>
                    <Text style={st.meta}>{x.detail}</Text>
                  </View>
                  {x.exerciseId && <Thumb id={x.exerciseId} size={36} />}
                </Pressable>))}
            </View>
            {decided ? (
              <View style={[st.rec, { marginTop: 10, borderColor: 'rgba(143,217,182,0.4)', backgroundColor: 'rgba(143,217,182,0.08)' }]}><Icon name="check" size={18} color={c.mint} /><Text style={st.recT}>{decided}</Text></View>
            ) : (
              <View style={{ gap: 8, marginTop: 12 }}>
                <BigBtn icon="check" title={onN ? `Mettre à jour ${prog.name} (${onN} changement${onN > 1 ? 's' : ''})` : 'Aucun changement coché'} onPress={onN ? update : () => {}} color={onN ? c.accent : 'rgba(255,255,255,0.12)'} />
                <BigBtn ghost icon="plus" title="Enregistrer comme nouvelle séance" onPress={asNew} />
                <Pressable onPress={keepAsIs} style={{ alignSelf: 'center', padding: 8 }}><Text style={{ color: c.mute, fontFamily: font.semi, fontSize: 14 }}>Garder {prog.name} tel quel</Text></Pressable>
              </View>)}
            <Text style={[st.meta, { textAlign: 'center', marginTop: 6 }]}>Ta séance d'aujourd'hui est enregistrée dans ton historique dans tous les cas.</Text>
          </Card>)}
        {exercises.map((e) => (
          <View key={e.exerciseId} style={st.row}>
            <Thumb id={e.exerciseId} size={46} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={st.name}>{e.name}</Text>
              <Text style={st.meta}>{e.sets.map(doneText).join(', ')}</Text>
            </View>
          </View>))}
        {saved && !programId && !kept && <BigBtn ghost icon="plus" title="Garder comme séance type" onPress={keep} style={{ marginTop: 12 }} />}
      </ScrollView>
      <Footer><BigBtn title="Terminé" onPress={() => navigation.popTo('Tabs', { screen: 'Sport' })} /></Footer>
    </View>);
}

/**
 * « Et maintenant » : la séance relie la récupération et la nutrition. Quand chaque muscle travaillé sera prêt,
 * combien de protéines il reste à manger aujourd'hui, et un geste pour noter le repas qui suit.
 */
function Next({ exercises, navigation }: { exercises: ExerciseLog[]; navigation: any }) {
  const rec = useRecovery();
  const { target, eaten } = useDay();
  const ms = Array.from(new Set(exercises.map((e) => liftMuscles(e.exerciseId).primary))) as MuscleKey[];
  const rows = ms.map((m) => rec.muscles.find((x) => x.m === m)).filter(Boolean).slice(0, 4) as { m: MuscleKey; pct: number; hoursLeft: number }[];
  const protLeft = Math.max(0, Math.round(target.protein - eaten.protein));
  return (
    <Card pad={14} style={{ marginTop: 14 }}>
      <Text style={st.chT}>Et maintenant</Text>
      <Text style={st.meta}>Ce que cette séance change pour les prochains jours.</Text>
      <View style={{ marginTop: 10, gap: 8 }}>
        {rows.map((r) => (
          <View key={r.m} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: pctColor(r.pct) }} />
            <Text style={[st.name, { flex: 1 }]}>{MUSCLE_LABEL[r.m]}</Text>
            <Text style={st.meta}>{etaText(r.hoursLeft)}</Text>
          </View>))}
      </View>
      <View style={[st.rec, { marginTop: 12, borderColor: 'rgba(188,217,245,0.35)', backgroundColor: 'rgba(188,217,245,0.06)' }]}>
        <Icon name="drop" size={18} color={c.cyan} />
        <View style={{ flex: 1 }}>
          <Text style={st.recT}>{protLeft > 0 ? `Encore ${protLeft} g de protéines aujourd'hui` : 'Objectif de protéines atteint aujourd\'hui'}</Text>
          <Text style={st.meta}>{protLeft > 0 ? 'Un repas avec 30 à 40 g de protéines dans les 2 heures aide les muscles à se réparer.' : 'Pense à boire et à bien dormir : c\'est là que les muscles se reconstruisent.'}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        <Pressable onPress={() => { hTap(); navigation.navigate('Ajouter'); }} style={st.nBtn}><Icon name="plus" size={16} color={c.accentSoft} /><Text style={st.nBtnT}>Noter un repas</Text></Pressable>
        <Pressable onPress={() => { hTap(); navigation.navigate('SportRecup'); }} style={st.nBtn}><Icon name="leaf" size={16} color={c.accentSoft} /><Text style={st.nBtnT}>Récupération</Text></Pressable>
      </View>
    </Card>);
}

const st = StyleSheet.create({
  nBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(201,184,255,0.4)' },
  nBtnT: { color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5 },
  badge: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(52,211,153,0.5)', backgroundColor: 'rgba(52,211,153,0.1)', shadowColor: c.mint, shadowOpacity: 0.6, shadowRadius: 20, shadowOffset: { width: 0, height: 0 } },
  title: { color: c.text, fontFamily: font.bold, fontSize: 26, marginTop: 14, letterSpacing: -0.5 },
  sub: { color: c.mute, fontFamily: font.regular, fontSize: 14, marginTop: 2 },
  grid: { flexDirection: 'row', gap: 8, marginTop: 20 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(21,19,27,0.94)' },
  statV: { color: c.text, fontFamily: font.bold, fontSize: 17 },
  statL: { color: c.mute, fontFamily: font.regular, fontSize: 11 },
  rec: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(233,184,114,0.4)', backgroundColor: 'rgba(233,184,114,0.08)' },
  recT: { flex: 1, color: c.text, fontFamily: font.semi, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(21,19,27,0.94)', marginTop: 10 },
  name: { color: c.text, fontFamily: font.semi, fontSize: 14.5 },
  meta: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 3 },
  chT: { color: c.text, fontFamily: font.semi, fontSize: 17 },
  chRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  blk: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12, borderWidth: 1 },
  blkT: { color: c.text, fontFamily: font.medium, fontSize: 12.5 },
});
