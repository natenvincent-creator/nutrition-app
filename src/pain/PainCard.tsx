import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useStore } from '../store';
import { DOCTOR, LEVELS, activePains, painDays, painToCheck, setPain, zone } from '../lib/pain';
import { today } from '../lib/nutrition';
import { hSuccess, hTap } from '../haptics';
import { Icon } from '../icons';
import { Button } from '../kit';
import { Card, c, font } from '../ui';

/** Page Sport : signaler une douleur, voir celles en cours, et donner des nouvelles après 3 jours. */
export function PainCard({ navigation, onlyAsk }: { navigation: any; onlyAsk?: boolean }) {
  const { settings, setSettings } = useStore();
  const act = activePains(settings), ask = painToCheck(settings);
  if (ask) {
    const z = zone(ask.zone), long = painDays(ask) >= DOCTOR;
    const answer = (l: 0 | 1 | 2 | 3) => { hSuccess(); setSettings((p) => ({ ...p, pains: setPain(p.pains, ask.zone, l) })); };
    return (
      <Card pad={16} accent={LEVELS[1].color}>
        <Text accessibilityRole="header" style={st.t}>{`Comment va ${z.the} ?`}</Text>
        <Text style={st.s}>{long ? 'La douleur dure depuis plus de deux semaines : montre-la à un médecin ou à un kiné.' : `Tu l'as signalée il y a ${painDays(ask)} jours. Tes séances sont adaptées depuis.`}</Text>
        <View style={{ flexDirection: 'row', gap: 9, marginTop: 13 }}>
          <View style={{ flex: 1.3 }}><Button title="Mieux" onPress={() => answer(0)} /></View>
          <View style={{ flex: 1 }}><Button title="Pareil" variant="secondary" onPress={() => answer(ask.level)} /></View>
          <View style={{ flex: 1 }}><Button title="Pire" variant="secondary" onPress={() => navigation.navigate('SportMal', { zone: ask.zone })} /></View>
        </View>
      </Card>);
  }
  if (onlyAsk) return null; // l'accueil Sport n'affiche que la question d'Olos ; le reste est dans Récupération
  const p = act.find((x) => x.level > 0), ease = act.filter((x) => x.level === 0);
  const names = act.filter((x) => x.level > 0).map((x) => zone(x.zone).name);
  return (
    <Card pad={0}>
      <Pressable accessibilityRole="button" onPress={() => { hTap(); navigation.navigate('SportMal'); }} style={({ pressed }) => [st.row, pressed && { opacity: 0.75 }]}>
        <View style={[st.dot, { borderColor: p ? LEVELS[p.level - 1].color : '#E9DFFF', backgroundColor: p ? LEVELS[p.level - 1].color : 'transparent' }]} />
        <View style={{ flex: 1 }}>
          <Text style={st.r}>{names.length ? `${names.join(', ')} : séances adaptées` : 'J\'ai mal ici'}</Text>
          <Text style={st.s}>{names.length ? `${LEVELS[p!.level - 1].name}, depuis ${painDays(p!) ? `${painDays(p!)} jour${painDays(p!) > 1 ? 's' : ''}` : 'aujourd\'hui'}` : ease.length ? `${zone(ease[0].zone).name} : reprise en douceur, 10 % plus léger cette semaine` : 'Montre où, et tes exercices s\'adaptent'}</Text>
        </View>
        <Icon name="chevron" size={17} color={c.mute} />
      </Pressable>
    </Card>);
}
const st = StyleSheet.create({
  t: { color: c.text, fontFamily: font.display, fontSize: 19 }, s: { color: c.mute, fontFamily: font.regular, fontSize: 13, lineHeight: 18, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, minHeight: 68, paddingVertical: 10 }, r: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2.5 },
});
