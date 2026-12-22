import React, { useLayoutEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { hTap } from '../../haptics';
import { Icon } from '../../icons';
import { c, font, s } from '../../ui';
import { GROUP_LOOK, info, liftGroup } from '../../data/liftInfo';
import { Group } from '../../data/exercises';
import { BigBtn, Pill, Thumb } from '../../sport/kit';
import { useFooter } from '../../sport/kit';
import { estMinutes, fmt, useLive } from '../../sport/live';
import { BLOCK_COLOR } from '../../sport/blockKit';
import { finisher } from '../../data/finishers';

/** Page d'une séance enregistrée : aperçu complet, accès aux fiches d'exercice, lancement. */
export default function Programme({ route, navigation }: any) {
  const foot = useFooter();
  const { programs, sessions } = useStore();
  const l = useLive();
  const p = programs.find((x) => x.id === route.params?.id);
  useLayoutEffect(() => {
    navigation.setOptions({ title: p?.name ?? 'Séance', headerRight: () => p ? <Pressable hitSlop={10} onPress={() => { hTap(); navigation.navigate('SportEditeur', { id: p.id }); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 8 }}><Icon name="edit" size={18} color={c.accentSoft} /><Text style={{ color: c.accentSoft, fontFamily: font.semi }}>Modifier</Text></Pressable> : null });
  }, [p?.name]);
  if (!p) return <View style={s.screen}><Text style={{ color: c.mute }}>Séance introuvable.</Text></View>;
  const groups = Array.from(new Set(p.exercises.map((e) => liftGroup(e.exerciseId)).filter(Boolean))) as Group[];
  const sets = p.exercises.reduce((t, e) => t + e.sets, 0);
  const done = sessions.filter((x) => x.title === p.name);
  const launch = () => { if (l) navigation.navigate('SportLive'); else navigation.navigate('SportAvant', { id: p.id }); };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <View style={st.statsRow}>
          {[{ v: p.exercises.length, l: 'exercices' }, { v: sets, l: 'séries' }, { v: `~${estMinutes(p.exercises)}`, l: 'minutes' }, { v: done.length, l: 'fois faite' }].map((x) => (
            <View key={x.l} style={st.stat}><Text style={st.statV}>{x.v}</Text><Text style={st.statL}>{x.l}</Text></View>))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>{groups.map((g) => <Pill key={g} text={g} color={GROUP_LOOK[g].color} />)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
          {p.warmup !== 'off' && <Pill text="Échauffement auto" color={BLOCK_COLOR.warmup} />}
          {p.finisher && <Pill text={`Finisher · ${finisher(p.finisher.id).name}`} color={BLOCK_COLOR.finisher} />}
          {p.cooldown && <Pill text="Retour au calme" color={BLOCK_COLOR.cooldown} />}
        </View>

        <Text style={st.section}>Déroulé</Text>
        {p.exercises.map((e, i) => {
          const inf = info(e.exerciseId);
          return (
            <Pressable key={i} onPress={() => { hTap(); navigation.navigate('SportExercice', { id: e.exerciseId }); }} style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]}>
              <Text style={st.num}>{i + 1}</Text>
              <Thumb id={e.exerciseId} size={60} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={st.name}>{e.name}</Text>
                <Text style={st.meta}>{e.sets} × {e.reps}{e.weightKg ? ` · ${e.weightKg} kg` : ''} · repos {fmt(e.restSec ?? inf.rest)}</Text>
                <View style={st.tipLine}><Icon name="bulb" size={13} color={c.amber} /><Text style={st.tip} numberOfLines={1}>{inf.tips[0]}</Text></View>
              </View>
              <Icon name="chevron" size={18} color={c.mute} />
            </Pressable>);
        })}
      </ScrollView>
      <View style={foot}>
        <BigBtn icon="play" title={l ? 'Reprendre la séance en cours' : 'Lancer la séance'} onPress={launch} />
      </View>
    </View>);
}

const st = StyleSheet.create({
  statsRow: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)' },
  statV: { color: c.text, fontFamily: font.bold, fontSize: 20 },
  statL: { color: c.mute, fontFamily: font.regular, fontSize: 11 },
  section: { color: c.text, fontFamily: font.bold, fontSize: 17, marginTop: 14, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)', marginBottom: 8 },
  num: { color: c.mute, fontFamily: font.bold, fontSize: 13, width: 20, textAlign: 'center' },
  name: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  meta: { color: c.accentSoft, fontFamily: font.medium, fontSize: 12.5, marginTop: 2 },
  tipLine: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  tip: { color: c.mute, fontFamily: font.regular, fontSize: 12, flex: 1 },
  footer: { position: 'absolute', left: 16, right: 16, bottom: 28 },
});
