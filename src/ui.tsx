import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
export const c = { bg: '#0A0A12', card: '#16161F', text: '#F2F5F8', mute: '#8A96A3', accent: '#8B5CF6', p: '#60A5FA', g: '#FBBF24', l: '#F472B6' };
export const Card = ({ children }: { children: React.ReactNode }) => <View style={s.card}>{children}</View>;
export const H = ({ children }: { children: React.ReactNode }) => <Text style={s.h}>{children}</Text>;
export const T = ({ children, mute }: { children: React.ReactNode; mute?: boolean }) => <Text style={{ color: mute ? c.mute : c.text }}>{children}</Text>;
export const Btn = ({ title, onPress }: { title: string; onPress: () => void }) => (
  <Pressable onPress={onPress} style={s.btn}><Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{title}</Text></Pressable>);
export const Input = (p: TextInputProps) => <TextInput placeholderTextColor={c.mute} {...p} style={s.input} />;
export const Bar = ({ label, value, target, color }: { label: string; value: number; target: number; color: string }) => (
  <View style={{ marginVertical: 6 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>{label}</T><T mute>{Math.round(value)} / {target}</T></View>
    <View style={s.track}><View style={{ height: 8, borderRadius: 4, backgroundColor: color, width: `${Math.min(100, target ? (value / target) * 100 : 0)}%` }} /></View>
  </View>);
export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg, padding: 16 },
  card: { backgroundColor: c.card, borderRadius: 16, padding: 16, marginBottom: 12 },
  h: { color: c.text, fontSize: 22, fontWeight: '700', marginBottom: 8 },
  btn: { backgroundColor: c.accent, borderRadius: 12, padding: 14, alignItems: 'center', marginVertical: 6 },
  input: { backgroundColor: '#0F141B', color: c.text, borderRadius: 10, padding: 12, marginVertical: 4 },
  track: { height: 8, borderRadius: 4, backgroundColor: '#0F141B', marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
});
