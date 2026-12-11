import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle, useWindowDimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { hTap } from './haptics';
import { useOrb } from './orb/OrbContext';

export const c = {
  bg: '#07060C', card: 'rgba(255,255,255,0.055)', border: 'rgba(255,255,255,0.09)', text: '#F4F3FA', mute: '#9A97B0',
  accent: '#8B5CF6', accentSoft: '#A78BFA', p: '#60A5FA', g: '#FBBF24', l: '#F472B6', ok: '#34D399', warn: '#F59E0B', bad: '#EF4444',
  // accents secondaires : l'interface n'est plus seulement violette
  cyan: '#22D3EE', mint: '#34D399', amber: '#FBBF24', coral: '#FB7185', orange: '#FB923C', indigo: '#818CF8',
};
export const font = { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semi: 'Inter_600SemiBold', bold: 'Inter_700Bold' };

/**
 * Révélation par Olos : à chaque « énergie » (changement d'onglet, fin de l'intro), l'élément s'allume
 * au passage de la vague, du bas (là où est Olos) vers le haut, en moins d'une seconde.
 */
export function useReveal() {
  const orb = useOrb() as ReturnType<typeof useOrb> | null;
  const energy = orb?.energy ?? 1;
  const { height: H } = useWindowDimensions();
  const y = useRef(H * 0.5);
  const v = useSharedValue(0);
  useEffect(() => {
    if (!energy) { const t = setTimeout(() => { v.value = withTiming(1, { duration: 400 }); }, 4500); return () => clearTimeout(t); }
    const delay = Math.max(0, Math.min(1, (H - y.current) / H)) * 300;
    v.value = 0;
    v.value = withDelay(delay, withTiming(1, { duration: 440, easing: Easing.out(Easing.cubic) }));
  }, [energy]);
  const style = useAnimatedStyle(() => ({ opacity: interpolate(v.value, [0, 1], [0.08, 1]), transform: [{ translateY: interpolate(v.value, [0, 1], [14, 0]) }, { scale: interpolate(v.value, [0, 1], [0.975, 1]) }] }));
  const flash = useAnimatedStyle(() => ({ opacity: Math.sin(Math.PI * Math.min(1, v.value)) * 0.9 }));
  const onLayout = (e: { nativeEvent: { layout: { y: number } } }) => { y.current = e.nativeEvent.layout.y + 120; };
  return { style, flash, onLayout, v };
}

/** Carte en verre dépoli : flou, voile en dégradé, liseré lumineux en haut ; s'allume quand Olos donne l'énergie. */
export const Card = ({ children, style, glow, accent }: { children: React.ReactNode; style?: ViewStyle; glow?: boolean; accent?: string }) => {
  const r = useReveal();
  const tint = accent ?? c.accentSoft;
  return (
    <Animated.View onLayout={r.onLayout} style={[s.card, glow && { ...s.glow, shadowColor: accent ?? c.accent, borderColor: `${accent ?? c.accent}66` }, style, r.style]}>
      <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
      <LinearGradient colors={glow ? [`${accent ?? c.accent}26`, 'rgba(255,255,255,0.02)'] : ['rgba(255,255,255,0.06)', 'rgba(255,255,255,0.015)']} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['transparent', `${tint}AA`, 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.topLine} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 22, borderWidth: 1.5, borderColor: tint }, r.flash]} />
      <View style={{ padding: 16 }}>{children}</View>
    </Animated.View>);
};
export const H = ({ children }: { children: React.ReactNode }) => <Text style={s.h}>{children}</Text>;
/** Sur-titre discret en petites capitales (structure les sections). */
export const Label = ({ children, color }: { children: React.ReactNode; color?: string }) => <Text style={[s.label, color ? { color } : null]}>{children}</Text>;
export const T = ({ children, mute, size, bold, color }: { children: React.ReactNode; mute?: boolean; size?: number; bold?: boolean; color?: string }) => (
  <Text style={{ color: color ?? (mute ? c.mute : c.text), fontFamily: bold ? font.semi : font.regular, fontSize: size ?? 14, lineHeight: (size ?? 14) * 1.4 }}>{children}</Text>);

/** Bouton en dégradé avec reflet, rebond ressort et haptique légère. */
export const Btn = ({ title, onPress, ghost, small }: { title: string; onPress: () => void; ghost?: boolean; small?: boolean }) => {
  const sc = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Pressable onPress={() => { hTap(); onPress(); }} onPressIn={() => (sc.value = withSpring(0.96))} onPressOut={() => (sc.value = withSpring(1))}>
      <Animated.View style={[s.btn, ghost && s.btnGhost, small && { paddingVertical: 9 }, st]}>
        {!ghost && <LinearGradient colors={['#9B6CFF', '#7C3AED', '#6D28D9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
        {!ghost && <LinearGradient colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']} style={[StyleSheet.absoluteFill, { bottom: '55%' }]} />}
        <Text style={{ color: '#FFFFFF', fontFamily: font.semi, fontSize: small ? 13 : 15, letterSpacing: 0.2 }}>{title}</Text>
      </Animated.View>
    </Pressable>);
};
export const Chip = ({ label, on, onPress, color }: { label: string; on?: boolean; onPress: () => void; color?: string }) => (
  <Pressable onPress={() => { hTap(); onPress(); }} style={[s.chip, on && { backgroundColor: `${color ?? c.accent}33`, borderColor: color ?? c.accentSoft }]}>
    <Text style={{ color: on ? '#fff' : c.mute, fontFamily: font.medium, fontSize: 13 }}>{label}</Text>
  </Pressable>);
export const Input = (p: TextInputProps) => {
  const [f, setF] = useState(false);
  return <TextInput placeholderTextColor={c.mute} {...p} onFocus={(e) => { setF(true); p.onFocus?.(e); }} onBlur={(e) => { setF(false); p.onBlur?.(e); }} style={[s.input, f && { borderColor: c.accentSoft, backgroundColor: 'rgba(139,92,246,0.08)' }, p.style]} />;
};
/** Jauge lumineuse : se remplit quand Olos donne l'énergie. */
export const Bar = ({ label, value, target, color }: { label: string; value: number; target: number; color: string }) => {
  const r = useReveal();
  const pct = Math.min(1, target ? value / target : 0);
  const fill = useAnimatedStyle(() => ({ width: `${100 * pct * r.v.value}%` }));
  return (
    <View style={{ marginVertical: 6 }} onLayout={r.onLayout}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>{label}</T><T mute>{Math.round(value)} / {target}</T></View>
      <View style={s.track}>
        <Animated.View style={[{ height: 6, borderRadius: 3, overflow: 'hidden', shadowColor: color, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }, fill]}>
          <LinearGradient colors={[`${color}99`, color]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      </View>
    </View>);
};
/** Petite tuile de statistique colorée (valeur + libellé). */
export const Tile = ({ value, label, color, icon }: { value: string; label: string; color: string; icon?: React.ReactNode }) => {
  const r = useReveal();
  return (
    <Animated.View onLayout={r.onLayout} style={[s.tile, r.style]}>
      <LinearGradient colors={[`${color}2E`, `${color}08`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{icon}<Text style={[s.label, { color, marginBottom: 0 }]}>{label}</Text></View>
      <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 20, marginTop: 6, letterSpacing: -0.3 }}>{value}</Text>
    </Animated.View>);
};
export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent', paddingHorizontal: 16, paddingTop: 8 },
  card: { borderRadius: 22, overflow: 'hidden', marginBottom: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
  topLine: { position: 'absolute', top: 0, left: 24, right: 24, height: 1 },
  glow: { shadowColor: c.accent, shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 0 }, borderColor: 'rgba(139,92,246,0.4)' },
  h: { color: c.text, fontSize: 19, fontFamily: font.bold, marginBottom: 8, letterSpacing: -0.3 },
  label: { color: c.mute, fontSize: 11, fontFamily: font.semi, letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 6 },
  btn: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center', marginVertical: 5, overflow: 'hidden', backgroundColor: c.accent, shadowColor: c.accent, shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 3 } },
  btnGhost: { backgroundColor: 'rgba(139,92,246,0.12)', borderWidth: 1, borderColor: 'rgba(167,139,250,0.45)', shadowOpacity: 0 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.035)', marginRight: 6, marginBottom: 6 },
  chipOn: { backgroundColor: 'rgba(139,92,246,0.2)', borderColor: c.accentSoft },
  input: { backgroundColor: 'rgba(255,255,255,0.045)', color: c.text, borderRadius: 13, padding: 13, marginVertical: 4, borderWidth: 1, borderColor: c.border, fontFamily: font.regular },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.07)', marginTop: 5, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  tile: { flex: 1, borderRadius: 18, padding: 12, overflow: 'hidden', borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.03)' },
});
