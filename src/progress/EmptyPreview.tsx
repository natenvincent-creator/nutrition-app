import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../kit';
import { Card, c, font } from '../ui';

/** Page vide qui guide : ce qu'il faut faire en un geste, puis un aperçu estompé de ce que la page deviendra. */
export function EmptyPreview({ title, body, action, onAction, preview }: { title: string; body: string; action: string; onAction: () => void; preview: { label: string; pct: number }[] }) {
  return (
    <View style={{ gap: 10 }}>
      <Card pad={16}>
        <Text accessibilityRole="header" style={st.title}>{title}</Text>
        <Text style={st.body}>{body}</Text>
        <View style={{ marginTop: 12 }}><Button title={action} onPress={onAction} /></View>
      </Card>
      <View accessible accessibilityLabel="Aperçu de ce que cette page affichera" style={st.ghost}>
        <Text style={st.eye}>Ce que tu verras ici</Text>
        {preview.map((r) => (
          <View key={r.label} style={{ marginTop: 9 }}>
            <Text style={st.lab}>{r.label}</Text>
            <View style={st.track}><View style={[st.fill, { width: `${Math.round(r.pct * 100)}%` }]} /></View>
          </View>))}
      </View>
    </View>);
}

const st = StyleSheet.create({
  title: { color: c.text, fontFamily: font.display, fontSize: 21, lineHeight: 27 },
  body: { color: '#DAD6E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 6 },
  ghost: { opacity: 0.55, padding: 14, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.18)' },
  eye: { color: c.mute, fontFamily: font.semi, fontSize: 12.5 },
  lab: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', marginTop: 4 },
  fill: { height: 6, borderRadius: 3, backgroundColor: c.accentSoft },
});
