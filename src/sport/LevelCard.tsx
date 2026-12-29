import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { hSuccess, hTap } from '../haptics';
import { useStore } from '../store';
import { About } from '../types';
import { Card, c, font } from '../ui';

const CHOICES: { label: string; sub: string; level: About['level']; perWeek: number }[] = [
  { label: 'Je n’ai jamais essayé', sub: '2 séances par semaine, des exercices simples', level: 'debutant', perWeek: 2 },
  { label: 'Je débute (moins de 6 mois)', sub: '3 séances par semaine, charges guidées', level: 'debutant', perWeek: 3 },
  { label: 'Je m’entraîne déjà', sub: '4 séances par semaine, programme complet', level: 'intermediaire', perWeek: 4 },
];

/** Sur l'accueil Sport, une seule question de niveau : elle règle les jours du programme et l'aide en séance. Passable. */
export function LevelCard() {
  const { profile, setProfile, settings, setSettings, sessions } = useStore();
  const [done, setDone] = useState<string | null>(null);
  if (done) return (
    <Card pad={14}><Text style={st.t}>C’est réglé</Text><Text style={st.s}>{done}. Tu peux le changer dans « Programmes complets ».</Text></Card>);
  if (profile.about?.level || sessions.length > 0 || settings.asked?.level) return null;
  const pick = (x: typeof CHOICES[number]) => {
    hSuccess();
    setProfile({ ...profile, about: { ...profile.about, level: x.level, sessionsPerWeek: x.perWeek } });
    setSettings({ ...settings, asked: { ...settings.asked, level: 'done', sessions: 'done' } });
    setDone(`${x.perWeek} séances par semaine`);
  };
  return (
    <Card pad={14} accent={c.accentSoft}>
      <Text style={st.t}>Où en es-tu en musculation ?</Text>
      <Text style={st.s}>Une seule question : Holmos règle ton programme et t’aide plus ou moins en séance.</Text>
      {CHOICES.map((x) => (
        <Pressable key={x.label} accessibilityRole="button" onPress={() => pick(x)} style={st.opt}>
          <Text style={st.ot}>{x.label}</Text><Text style={st.os}>{x.sub}</Text>
        </Pressable>))}
      <Pressable hitSlop={8} accessibilityRole="button" onPress={() => { hTap(); setSettings({ ...settings, asked: { ...settings.asked, level: 'skip' } }); }}><Text style={st.skip}>Passer</Text></Pressable>
    </Card>);
}
const st = StyleSheet.create({
  t: { color: c.text, fontFamily: font.display, fontSize: 18 }, s: { color: c.mute, fontFamily: font.regular, fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  opt: { backgroundColor: 'rgba(155,123,255,0.10)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.3)', borderRadius: 14, paddingVertical: 11, paddingHorizontal: 13, marginTop: 8, minHeight: 48 },
  ot: { color: c.text, fontFamily: font.semi, fontSize: 15 }, os: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 1 },
  skip: { color: c.mute, fontFamily: font.medium, fontSize: 13.5, marginTop: 12 },
});
