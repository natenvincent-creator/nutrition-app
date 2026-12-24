import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { clockText } from '../lib/moment';
import { Icon, IconName } from '../icons';
import { PressScale, c, font } from '../ui';

const STOPS: IconName[] = ['moon', 'dumbbell', 'leaf', 'clock'];

/** Le matin, avant le premier passage : l'entrée du point du matin, avec sa sève en miniature. */
export function MorningCard({ hours, onPress }: { hours: number | null; onPress: () => void }) {
  return (
    <PressScale onPress={onPress}>
      <View accessible accessibilityRole="button" accessibilityLabel="Ouvrir le point du matin" style={st.card}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: font.display, fontSize: 21 }}>Ton point du matin</Text>
            <Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 2 }}>{hours == null ? 'Note ta nuit, et ta journée s\'y adapte.' : `${clockText(hours)} de sommeil : ce que ça change aujourd'hui.`}</Text>
          </View>
          <Icon name="chevron" size={18} color={c.mute} />
        </View>
        <View style={{ height: 30, marginTop: 14, justifyContent: 'center' }}>
          <View style={st.sap} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{STOPS.map((x) => <View key={x} style={st.stop}><Icon name={x} size={15} color="#E3DCF7" /></View>)}</View>
        </View>
      </View>
    </PressScale>);
}
const st = StyleSheet.create({
  card: { backgroundColor: '#15131B', borderWidth: 1, borderColor: 'rgba(201,184,255,0.34)', borderRadius: 20, padding: 16, marginBottom: 12 },
  sap: { position: 'absolute', left: 6, right: 6, height: 5, borderRadius: 3, backgroundColor: '#9B7BFF' },
  stop: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: '#B9A3FF', backgroundColor: '#15131B', alignItems: 'center', justifyContent: 'center' },
});
