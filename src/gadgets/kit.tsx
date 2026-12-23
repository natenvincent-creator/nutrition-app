import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { c, font } from '../ui';
import { hTick } from '../haptics';

/** Pastille de choix des pages gadgets : claire quand elle est choisie. */
export const Pick = ({ label, on, onPress, col = '#B9A3FF', flex }: { label: string; on: boolean; onPress: () => void; col?: string; flex?: boolean }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { hTick(); onPress(); }} style={[g.pick, { borderColor: `${col}59` }, flex && { flex: 1, paddingHorizontal: 4 }, on && { backgroundColor: c.light, borderColor: c.light }]}>
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: on ? c.ink : '#D9D3E8', fontFamily: font.semi, fontSize: 14 }}>{label}</Text>
  </Pressable>);

export const g = StyleSheet.create({
  pick: { height: 46, paddingHorizontal: 16, borderRadius: 15, borderWidth: 1, backgroundColor: 'rgba(12,14,14,0.6)', alignItems: 'center', justifyContent: 'center' },
  eye: { fontFamily: font.semi, fontSize: 13.5 },
  title: { color: c.text, fontFamily: font.display, fontSize: 24, lineHeight: 31 },
  head: { color: c.text, fontFamily: font.semi, fontSize: 15, lineHeight: 20 },
  body: { color: '#D9D4E6', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21 },
  small: { color: '#A29DB3', fontFamily: font.regular, fontSize: 12.5, lineHeight: 17 },
  num: { color: c.text, fontFamily: font.num, fontSize: 40, lineHeight: 46 },
});
