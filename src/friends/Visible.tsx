import React from 'react';
import { Text, View } from 'react-native';
import { Icon } from '../icons';
import { c, font } from '../ui';

const SEE = ['Ton prénom', 'Ton objectif de séances', 'Tes jours de séance'], NEVER = ['Ton poids, tes mesures et tes photos', 'Tes repas et tes calories', 'Ton sommeil et ton adresse e-mail'];
/** Ce que les amis voient, et ce qu'ils ne voient jamais. */
export function Visible() {
  const list = (title: string, items: string[], ok: boolean) => (
    <View style={{ marginTop: 20 }}>
      <Text accessibilityRole="header" style={{ color: c.text, fontFamily: font.display, fontSize: 20, marginBottom: 8 }}>{title}</Text>
      {items.map((t) => <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.09)' }}><Icon name={ok ? 'check' : 'close'} size={17} color={ok ? c.accentSoft : '#8E889D'} /><Text style={{ flex: 1, color: '#DAD6E6', fontFamily: font.regular, fontSize: 15 }}>{t}</Text></View>)}
    </View>);
  return <>{list('Tes amis voient', SEE, true)}{list('Ils ne voient jamais', NEVER, false)}</>;
}
