import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { c, font } from './ui';

/** Deux ou trois choix côte à côte. */
export function Seg({ items, value, onChange, compact }: { items: { v: string; l: string }[]; value: string; onChange: (v: string) => void; compact?: boolean }) {
  return (
    <View style={st.seg}>{items.map((x) => { const on = x.v === value; return (
      <Pressable key={x.v} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(x.v)} style={[st.segB, compact && { paddingHorizontal: 2 }, on && { backgroundColor: c.light }]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: on ? c.ink : '#DAD6E6', fontFamily: font.semi, fontSize: compact ? 13 : 14 }}>{x.l}</Text></Pressable>); })}</View>);
}
const st = StyleSheet.create({
  seg: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)', backgroundColor: '#0C0D11', marginTop: 14 },
  segB: { flex: 1, height: 46, paddingHorizontal: 8, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
