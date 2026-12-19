import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from './icons';
import { hTap } from './haptics';
import { useReveal } from './ui';
import { c, font } from './ui';

/** Bouton « Demander à Olos » : il s'inscrit comme cible, Olos vient parfois s'y poser en disant « Besoin d'aide ? ». */
export function AskOlos({ onPress, label = 'Demander à Olos' }: { onPress: () => void; label?: string }) {
  const r = useReveal({ hint: "Besoin d'aide ?", fkey: 'ask' });
  return (
    <View ref={r.ref} collapsable={false} style={{ marginTop: 6 }}>
      <Pressable onPress={() => { hTap(); onPress(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', paddingVertical: 11, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: c.accentSoft, backgroundColor: 'rgba(155,123,255,0.14)' }}>
        <Icon name="sparkle" size={20} color={c.accentSoft} glow />
        <Text style={{ color: '#fff', fontFamily: font.medium, fontSize: 14 }}>{label}</Text>
      </Pressable>
    </View>);
}
