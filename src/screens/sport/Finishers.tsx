import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { hSuccess, hTap } from '../../haptics';
import { Icon } from '../../icons';
import { Card, c, font, s } from '../../ui';
import { Group } from '../../data/exercises';
import { liftGroup, liftName } from '../../data/liftInfo';
import { FINISHERS, FIN_DEFAULT, Finisher, bestScore, better, finExerciseChoices, scoreText } from '../../data/finishers';
import { BigBtn, Thumb, useFooter } from '../../sport/kit';
import { BLOCK_COLOR, Flames } from '../../sport/blockKit';
import { Chip } from '../../sport/recoveryKit';
import { finisherBus, pickBus } from '../../sport/pick';
import { ProgramExercise } from '../../types';

const GROUPS: Group[] = ['Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Jambes', 'Abdos'];
const F = BLOCK_COLOR.finisher;

/**
 * Catalogue des finishers : protocole, intensité, durée, déroulé, pourquoi ça marche et record à battre.
 * En mode choix, on choisit aussi l'exercice sur lequel le faire.
 */
export default function Finishers({ route, navigation }: any) {
  const { sessions } = useStore();
  const foot = useFooter();
  const pick: boolean = !!route.params?.pick;
  const ex: ProgramExercise[] = route.params?.exercises ?? [];
  const [group, setGroup] = useState<Group | null>(route.params?.group ?? null);
  const [open, setOpen] = useState<string | null>(route.params?.current?.id ?? null);
  const [exId, setExId] = useState<string | null>(route.params?.current?.exerciseId ?? null);
  const [extra, setExtra] = useState<string[]>([]);
  const choices = Array.from(new Set([...(exId ? [exId] : []), ...extra, ...finExerciseChoices(ex, group ?? undefined)]));
  const target = exId ?? choices[0] ?? (group ? FIN_DEFAULT[group] : 'curl-db');
  const list = group ? [...FINISHERS].sort((a, b) => Number(b.best.includes(group)) - Number(a.best.includes(group))) : FINISHERS;
  const sel = FINISHERS.find((f) => f.id === open);

  const other = () => {
    pickBus.onPick = (ids) => { if (ids[0]) { setExtra((x) => [ids[0], ...x]); setExId(ids[0]); } };
    navigation.navigate('SportBiblio', { pick: true });
  };
  const choose = () => {
    if (!sel) return;
    hSuccess(); finisherBus.onPick?.({ id: sel.id, exerciseId: target }); finisherBus.onPick = null; navigation.goBack();
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: pick ? 150 : 60 }} showsVerticalScrollIndicator={false}>
        <Text style={st.intro}>Le finisher est le dernier effort de la séance : court, très intense, sur un seul muscle. Il ajoute du stress métabolique sans allonger la séance. Ton score est noté pour que tu puisses le battre la fois suivante.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 12 }}>
          <Chip label="Tous" on={!group} onPress={() => { hTap(); setGroup(null); }} />
          {GROUPS.map((g) => <Chip key={g} label={g} on={group === g} color={F} onPress={() => { hTap(); setGroup(g); setExId(null); }} />)}
        </ScrollView>

        {list.map((f) => {
          const on = open === f.id;
          const best = bestScore(sessions, f.id, target);
          // Hors choix : meilleur score, quel que soit l'exercice.
          const anyBest = sessions.map((x) => x.finisher).filter((x) => x && x.id === f.id && x.score > 0).sort((a, b) => (better(f.score, a!.score, b!.score) ? -1 : 1))[0];
          const ideal = group && f.best.includes(group);
          return (
            <Card key={f.id} pad={14} style={{ marginBottom: 10, borderColor: on ? `${F}88` : undefined } as any}>
              <Pressable onPress={() => { hTap(); setOpen(on ? null : f.id); }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={st.name}>{f.name}</Text>
                      {ideal ? <Text style={st.ideal}>Idéal {group!.toLowerCase()}</Text> : null}
                    </View>
                    <Text style={st.short}>{f.short}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Flames n={f.flames} />
                    <Text style={st.min}>{f.minutes} min</Text>
                  </View>
                </View>
              </Pressable>
              {on && (
                <View style={{ marginTop: 12, gap: 12 }}>
                  <View style={{ gap: 6 }}>
                    {f.how.map((h, k) => (
                      <View key={k} style={{ flexDirection: 'row', gap: 10 }}>
                        <Text style={st.step}>{k + 1}</Text>
                        <Text style={st.how}>{h}</Text>
                      </View>))}
                  </View>
                  <View style={st.why}><Icon name="bulb" size={15} color={c.amber} /><Text style={st.whyT}>{f.why}</Text></View>
                  <Steps f={f} />
                  {pick && (<>
                    <Text style={st.label}>Sur quel exercice ?</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {choices.map((id) => (
                        <Pressable key={id} onPress={() => { hTap(); setExId(id); }} style={[st.exChip, target === id && { borderColor: F, backgroundColor: `${F}1F` }]}>
                          <Thumb id={id} size={30} />
                          <Text style={[st.exT, target === id && { color: c.text }]} numberOfLines={1}>{liftName(id)}</Text>
                        </Pressable>))}
                      <Pressable onPress={other} style={[st.exChip, { borderStyle: 'dashed' }]}><Icon name="search" size={15} color={c.accentSoft} /><Text style={[st.exT, { color: c.accentSoft }]}>Autre exercice</Text></Pressable>
                    </View>
                  </>)}
                  <View style={st.rec}>
                    <Icon name="trophy" size={15} color={(pick ? best != null : !!anyBest) ? c.amber : c.mute} />
                    <Text style={st.recT}>{!pick ? (anyBest ? `Ton record : ${scoreText(f.score, anyBest.score)} sur ${liftName(anyBest.exerciseId).toLowerCase()}.` : 'Pas encore de score : le premier sera ta référence.') : best != null ? `Ton record sur ${liftName(target).toLowerCase()} : ${scoreText(f.score, best)}. À battre.` : `Pas encore de score sur ${liftName(target).toLowerCase()} : le premier sera ta référence.`}</Text>
                  </View>
                  <Text style={st.note}>{pick ? `Compte dans la récupération${liftGroup(target) ? ` des ${liftGroup(target)!.toLowerCase()}` : ''}, comme une série de travail.` : 'Ajoute-le à une séance depuis « Modifier » ou au lancement, ou pendant la séance avec « Ajouter ».'}</Text>
                </View>)}
            </Card>);
        })}
      </ScrollView>
      {pick && <View style={foot}><BigBtn icon="flame" title={sel ? `Choisir ${sel.name}` : 'Choisis un finisher'} onPress={choose} color={sel ? c.accent : 'rgba(255,255,255,0.12)'} /></View>}
    </View>);
}

/** Déroulé chiffré : chaque série du protocole avec charge relative, reps et repos. */
function Steps({ f }: { f: Finisher }) {
  return (
    <View style={st.steps}>
      {f.steps.slice(0, 6).map((x, k) => (
        <View key={k} style={st.stepRow}>
          <Text style={st.stepL} numberOfLines={1}>{x.label}</Text>
          <Text style={st.stepV}>{Math.round(x.pct * 100)} %</Text>
          <Text style={st.stepV}>{x.unit === 's' ? `${x.reps} s` : `${x.reps} reps`}</Text>
          <Text style={[st.stepV, { width: 74, textAlign: 'right' }]}>{x.rest ? `repos ${x.rest} s` : 'enchaîné'}</Text>
        </View>))}
    </View>);
}

const st = StyleSheet.create({
  intro: { color: c.mute, fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 },
  name: { color: c.text, fontFamily: font.semi, fontSize: 16 },
  ideal: { color: F, fontFamily: font.semi, fontSize: 11.5, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, backgroundColor: `${F}1A`, overflow: 'hidden' },
  short: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 3, lineHeight: 18 },
  min: { color: c.mute, fontFamily: font.medium, fontSize: 12 },
  step: { width: 20, height: 20, borderRadius: 10, textAlign: 'center', lineHeight: 20, color: F, fontFamily: font.bold, fontSize: 11.5, backgroundColor: `${F}1A`, overflow: 'hidden' },
  how: { flex: 1, color: c.text, fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 },
  why: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 12, backgroundColor: 'rgba(233,184,114,0.08)' },
  whyT: { flex: 1, color: c.text, fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  steps: { borderRadius: 12, borderWidth: 1, borderColor: c.border, paddingVertical: 4, paddingHorizontal: 10 },
  stepRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, gap: 8 },
  stepL: { flex: 1, color: c.text, fontFamily: font.medium, fontSize: 13 },
  stepV: { color: c.mute, fontFamily: font.medium, fontSize: 12.5, fontVariant: ['tabular-nums'] },
  label: { color: c.mute, fontFamily: font.medium, fontSize: 12.5 },
  exChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 10, paddingLeft: 3, paddingVertical: 3, borderRadius: 999, borderWidth: 1, borderColor: c.border, maxWidth: '100%' },
  exT: { color: c.mute, fontFamily: font.medium, fontSize: 13, flexShrink: 1 },
  rec: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  recT: { flex: 1, color: c.text, fontFamily: font.medium, fontSize: 13 },
  note: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
});
