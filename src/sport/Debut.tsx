import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { eachSide, isHold } from '../data/holds';
import { info } from '../data/liftInfo';
import { hSuccess, hTap } from '../haptics';
import { Icon } from '../icons';
import { useStore } from '../store';
import { c, font } from '../ui';
import { Felt, applyFelt, firstLoad, firstTime, plainAim } from './felt';
import { LiveItem, live } from './live';

/**
 * Première fois sur un exercice : quoi faire, en mots simples, avant la première série. Ouvert d'office pour un débutant,
 * replié sur une ligne pour les autres. Disparaît dès la première série faite.
 */
export function FirstTime({ it, col }: { it: LiveItem; col: string }) {
  const { profile, sessions } = useStore(), level = profile.about?.level;
  const [open, setOpen] = useState(level ? level === 'debutant' : sessions.length < 8);
  if (!firstTime(it) || it.sets.some((t) => t.done)) return null;
  const inf = info(it.exerciseId), load = it.sets.some((t) => t.kg > 0) ? null : firstLoad(it.exerciseId);
  const rows = [...inf.tips.slice(0, 2), ...(load ? [load] : [])];
  return (
    <View style={[st.card, { borderColor: `${col}4D`, backgroundColor: `${col}10` }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => { hTap(); setOpen(!open); }} style={st.head}>
        <Text style={[st.title, { flex: 1 }]}>Première fois sur cet exercice</Text>
        <Icon name={open ? 'up' : 'down'} size={16} color={c.mute} />
      </Pressable>
      {open ? (<>
        <Text style={st.aim}>{plainAim(it, eachSide(it.exerciseId))}</Text>
        {rows.map((t, i) => (
          <View key={i} style={st.row}><Text style={[st.n, { color: col }]}>{i + 1}</Text><Text style={st.text}>{t}</Text></View>))}
      </>) : null}
    </View>);
}

const ASK: { v: Felt; t: string }[] = [{ v: 1, t: 'Trop facile' }, { v: 0, t: 'Bien' }, { v: -1, t: 'Trop dur' }];

/** Pendant le repos, la première fois sur un exercice : un mot sur la série, et la suite se règle toute seule. */
export function HowWasIt({ it, index, set }: { it: LiveItem; index: number; set: number }) {
  if (it.felt?.set === set) return <Text accessibilityLiveRegion="polite" style={st.answer}>{it.felt.text}</Text>;
  if (!firstTime(it) || !it.sets.some((t, k) => k > set && !t.done)) return null;
  const pick = (v: Felt) => { hSuccess(); live.set((l) => ({ ...l, items: l.items.map((x, k) => (k === index ? applyFelt(x, set, v) : x)) })); };
  return (
    <View style={st.ask}>
      <Text style={st.title}>C’était comment ?</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {ASK.map((a) => <Pressable key={a.v} accessibilityRole="button" onPress={() => pick(a.v)} style={({ pressed }) => [st.pick, pressed && { opacity: 0.7 }]}><Text style={st.pickT}>{a.t}</Text></Pressable>)}
      </View>
      <Text style={st.small}>{isHold(it.exerciseId) ? '« Bien » : tu aurais pu tenir encore quelques secondes.' : '« Bien » : tu aurais pu en faire 2 ou 3 de plus.'}</Text>
    </View>);
}

const st = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 4 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 },
  title: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  aim: { color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 7 },
  n: { width: 12, fontFamily: font.semi, fontSize: 14, lineHeight: 20 },
  text: { flexShrink: 1, color: '#D9D4E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  ask: { gap: 10, padding: 15, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' },
  pick: { flex: 1, minHeight: 46, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(201,184,255,0.35)', backgroundColor: 'rgba(201,184,255,0.09)', alignItems: 'center', justifyContent: 'center' },
  pickT: { color: c.text, fontFamily: font.semi, fontSize: 14 },
  small: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, lineHeight: 17 },
  answer: { color: c.accentSoft, fontFamily: font.semi, fontSize: 14, textAlign: 'center', paddingVertical: 6 },
});
