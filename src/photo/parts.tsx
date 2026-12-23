import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from '../icons';
import { hTap } from '../haptics';
import { today } from '../lib/nutrition';
import { frDate } from '../lib/suivi';
import { surface, type } from '../kit';
import { c, font } from '../ui';

const GLASS = 'rgba(12,14,14,0.86)', EDGE = 'rgba(201,184,255,0.24)';

/** Bouton rond posé sur l'image. */
export function RoundButton({ icon, label, onPress, on, size = 44 }: { icon: IconName; label: string; onPress: () => void; on?: boolean; size?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} hitSlop={8} onPress={() => { hTap(); onPress(); }}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.light : GLASS, borderWidth: 1, borderColor: EDGE, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
      <Icon name={icon} size={20} color={on ? c.ink : c.text} />
    </Pressable>);
}

/** « Déjeuner, aujourd'hui » : où ira le repas. */
export const destText = (slot: string, date?: string) =>
  `${slot}, ${!date || date === today() ? "aujourd'hui" : frDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}`;

/** Barre du haut commune au viseur et au résultat : fermer, repas choisi, action à droite. */
export function TopBar({ title, onClose, onTitle, right }: { title: string; onClose: () => void; onTitle: () => void; right?: React.ReactNode }) {
  const ins = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, top: ins.top + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <RoundButton icon="close" label="Fermer" onPress={onClose} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Repas : ${title}. Changer`} onPress={() => { hTap(); onTitle(); }}
        style={{ flexShrink: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: GLASS, borderWidth: 1, borderColor: EDGE }}>
        <Text numberOfLines={1} style={{ flexShrink: 1, color: c.text, fontFamily: font.semi, fontSize: 14 }}>{title}</Text>
        <Icon name="down" size={14} color={c.text} />
      </Pressable>
      {right ?? <View style={{ width: 44 }} />}
    </View>);
}

/** Feuille qui monte du bas, par-dessus l'image. */
export function PhotoSheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ins = useSafeAreaInsets();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(160)} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5,4,8,0.62)' }]}>
        <Pressable accessibilityLabel="Fermer" style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <Animated.View accessibilityViewIsModal entering={SlideInDown.duration(260)} exiting={SlideOutDown.duration(180)}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: surface.sheet, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: EDGE, paddingHorizontal: 16, paddingTop: 10, paddingBottom: Math.max(ins.bottom, 12) + 12, gap: 12 }}>
        <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)' }} />
        <Text accessibilityRole="header" style={type.title}>{title}</Text>
        {children}
      </Animated.View>
    </View>);
}
