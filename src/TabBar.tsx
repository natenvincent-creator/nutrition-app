import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './icons';
import { c, font } from './ui';
import { hTap } from './haptics';

const ICONS: Record<string, IconName> = { Accueil: 'home', Journal: 'book', Photo: 'camera', Sport: 'dumbbell', 'Progrès': 'chart' };
const VISIBLE = ['Accueil', 'Journal', 'Photo', 'Sport', 'Progrès'];

/** Barre du bas : 5 onglets, bouton central (caméra) en relief lumineux. */
export function TabBar({ state, navigation }: any) {
  const ins = useSafeAreaInsets();
  return (
    <View style={[st.wrap, { paddingBottom: Math.max(ins.bottom, 8) }]}>
      <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
      {VISIBLE.map((name) => {
        const idx = state.routes.findIndex((r: any) => r.name === name);
        const focused = state.index === idx;
        const press = () => { hTap(); navigation.navigate(name); };
        if (name === 'Photo')
          return (
            <Pressable key={name} onPress={press} style={st.center}>
              <View style={st.centerBtn}><Icon name="camera" size={28} color="#fff" /></View>
            </Pressable>);
        return (
          <Pressable key={name} onPress={press} style={st.tab}>
            <Icon name={ICONS[name]} size={23} color={focused ? c.accentSoft : c.mute} glow={focused} />
            <Text style={{ color: focused ? c.accentSoft : c.mute, fontSize: 10.5, marginTop: 3, fontFamily: font.medium }}>{name}</Text>
          </Pressable>);
      })}
    </View>
  );
}
const st = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: 8, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: 'rgba(7,7,13,0.6)' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  center: { flex: 1, alignItems: 'center' },
  centerBtn: { top: -18, width: 62, height: 62, borderRadius: 31, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', shadowColor: c.accent, shadowOpacity: 0.9, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)', marginBottom: -18 },
});
