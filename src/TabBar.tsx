import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './icons';
import { c, font } from './ui';
import { hTap } from './haptics';
import { useKeyboardOpen } from './keyboard';

const ICONS: Record<string, IconName> = { Accueil: 'home', Journal: 'book', Photo: 'scanner', Sport: 'dumbbell', 'Progrès': 'chart' };
const VISIBLE = ['Accueil', 'Journal', 'Photo', 'Sport', 'Progrès'];

/** Barre du bas : 5 onglets, bouton central (caméra) en relief lumineux. */
export function TabBar({ state, navigation }: any) {
  const ins = useSafeAreaInsets();
  const typing = useKeyboardOpen();
  // Pendant la saisie, la barre s'efface : le contenu prend toute la place au-dessus du clavier.
  return (
    <View style={[st.wrap, typing && { display: 'none' }, { paddingBottom: Math.max(ins.bottom, 8) }]}>
      <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
      {VISIBLE.map((name) => {
        const idx = state.routes.findIndex((r: any) => r.name === name);
        const focused = state.index === idx;
        const press = () => { navigation.navigate(name); hTap(); };
        if (name === 'Photo')
          return (
            <Pressable key={name} onPress={press} style={st.center}>
              <View style={st.centerBtn}>
                <LinearGradient colors={['#A78BFA', '#7C3AED', '#5B21B6']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 31 }]} />
                <LinearGradient colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 2, left: 8, right: 8, height: 26, borderRadius: 20 }} />
                <View style={{ zIndex: 2 }}><Icon name="scanner" size={30} color="#fff" /></View>
              </View>
            </Pressable>);
        return (
          <Pressable key={name} onPress={press} style={st.tab}>
            {focused && <LinearGradient colors={['rgba(167,139,250,0)', 'rgba(167,139,250,0.9)', 'rgba(167,139,250,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.active} />}
            <Icon name={ICONS[name]} size={23} color={focused ? c.accentSoft : c.mute} glow={focused} />
            <Text style={{ color: focused ? c.accentSoft : c.mute, fontSize: 10.5, marginTop: 3, fontFamily: font.medium }}>{name}</Text>
          </Pressable>);
      })}
    </View>
  );
}
const st = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(167,139,250,0.14)', backgroundColor: 'rgba(8,6,16,0.72)' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  active: { position: 'absolute', top: -8, width: 34, height: 2, borderRadius: 1 },
  center: { flex: 1, alignItems: 'center' },
  centerBtn: { top: -18, width: 62, height: 62, borderRadius: 31, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', shadowColor: '#8B5CF6', shadowOpacity: 0.95, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)', marginBottom: -18 },
});
