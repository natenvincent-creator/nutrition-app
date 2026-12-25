import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useStore } from '../store';
import { nextQuestion } from '../lib/olosQuestions';
import { today } from '../lib/nutrition';
import { hTap } from '../haptics';
import { Chip, c, font } from '../ui';

/** Une petite question d'Olos, une par jour au plus, qu'on peut passer. */
export function QuestionCard() {
  const { settings, setSettings, profile, setProfile, sessions } = useStore();
  const day = today(), q = nextQuestion(settings, day, sessions.length);
  if (!q) return null;
  const close = (state: 'done' | 'skip') => setSettings({ ...settings, asked: { ...settings.asked, [q.id]: state }, askedOn: day });
  return (
    <View style={st.card} accessibilityLabel="Question d'Olos">
      <Text style={st.ask}>{q.text}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {q.options.map((o) => <Chip key={o.label} label={o.label} on={false} onPress={() => { hTap(); setProfile({ ...profile, about: { ...profile.about, ...o.set } }); close('done'); }} />)}
      </View>
      <Pressable onPress={() => close('skip')} hitSlop={8} accessibilityRole="button"><Text style={st.skip}>Passer</Text></Pressable>
    </View>);
}
const st = StyleSheet.create({
  card: { backgroundColor: '#15131B', borderWidth: 1, borderColor: 'rgba(201,184,255,0.28)', borderRadius: 20, padding: 16, marginBottom: 12 },
  ask: { color: c.text, fontFamily: font.display, fontSize: 18, marginBottom: 10 },
  skip: { color: c.mute, fontFamily: font.medium, fontSize: 13.5, marginTop: 4 },
});
