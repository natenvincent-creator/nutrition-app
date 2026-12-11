import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { hTap } from './haptics';

export const c = {
  bg: '#07070D', card: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.10)', text: '#F4F5FA', mute: '#8E93A8',
  accent: '#8B5CF6', accentSoft: '#A78BFA', p: '#60A5FA', g: '#FBBF24', l: '#F472B6', ok: '#34D399', warn: '#F59E0B', bad: '#EF4444',
};
export const font = { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semi: 'Inter_600SemiBold', bold: 'Inter_700Bold' };

/** Carte en verre dépoli : flou + voile translucide + liseré lumineux. */
export const Card = ({ children, style, glow }: { children: React.ReactNode; style?: ViewStyle; glow?: boolean }) => (
  <View style={[s.card, glow && s.glow, style]}>
    <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
    <View style={{ padding: 16 }}>{children}</View>
  </View>
);
export const H = ({ children }: { children: React.ReactNode }) => <Text style={s.h}>{children}</Text>;
export const T = ({ children, mute, size, bold, color }: { children: React.ReactNode; mute?: boolean; size?: number; bold?: boolean; color?: string }) => (
  <Text style={{ color: color ?? (mute ? c.mute : c.text), fontFamily: bold ? font.semi : font.regular, fontSize: size ?? 14 }}>{children}</Text>);

/** Bouton avec rebond ressort et haptique légère. */
export const Btn = ({ title, onPress, ghost, small }: { title: string; onPress: () => void; ghost?: boolean; small?: boolean }) => {
  const sc = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Pressable onPress={() => { hTap(); onPress(); }} onPressIn={() => (sc.value = withSpring(0.96))} onPressOut={() => (sc.value = withSpring(1))}>
      <Animated.View style={[s.btn, ghost && s.btnGhost, small && { padding: 9 }, st]}>
        <Text style={{ color: '#FFFFFF', fontFamily: font.semi, fontSize: small ? 13 : 15 }}>{title}</Text>
      </Animated.View>
    </Pressable>);
};
export const Chip = ({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) => (
  <Pressable onPress={() => { hTap(); onPress(); }} style={[s.chip, on && s.chipOn]}><Text style={{ color: on ? '#fff' : c.mute, fontFamily: font.medium, fontSize: 13 }}>{label}</Text></Pressable>);
export const Input = (p: TextInputProps) => {
  const [f, setF] = useState(false);
  return <TextInput placeholderTextColor={c.mute} {...p} onFocus={(e) => { setF(true); p.onFocus?.(e); }} onBlur={(e) => { setF(false); p.onBlur?.(e); }} style={[s.input, f && { borderColor: c.accent }, p.style]} />;
};
export const Bar = ({ label, value, target, color }: { label: string; value: number; target: number; color: string }) => (
  <View style={{ marginVertical: 6 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>{label}</T><T mute>{Math.round(value)} / {target}</T></View>
    <View style={s.track}><View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: `${Math.min(100, target ? (value / target) * 100 : 0)}%`, shadowColor: color, shadowOpacity: 0.8, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }} /></View>
  </View>);
export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent', paddingHorizontal: 16, paddingTop: 8 },
  card: { borderRadius: 20, overflow: 'hidden', marginBottom: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
  glow: { shadowColor: c.accent, shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, borderColor: 'rgba(139,92,246,0.45)' },
  h: { color: c.text, fontSize: 20, fontFamily: font.bold, marginBottom: 8, letterSpacing: -0.3 },
  btn: { backgroundColor: c.accent, borderRadius: 14, padding: 14, alignItems: 'center', marginVertical: 5, shadowColor: c.accent, shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 2 } },
  btnGhost: { backgroundColor: 'rgba(139,92,246,0.15)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.5)', shadowOpacity: 0 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: c.border, marginRight: 6, marginBottom: 6 },
  chipOn: { backgroundColor: c.accent, borderColor: c.accent },
  input: { backgroundColor: 'rgba(255,255,255,0.05)', color: c.text, borderRadius: 12, padding: 12, marginVertical: 4, borderWidth: 1, borderColor: c.border, fontFamily: font.regular },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
});
