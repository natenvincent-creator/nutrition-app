import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './icons';
import { c } from './ui';
import { hTap } from './haptics';
import { useKeyboardOpen } from './keyboard';

const ICONS: Record<string, IconName> = { Accueil: 'home', Journal: 'book', Produits: 'barcode', Sport: 'dumbbell', 'Progrès': 'chart' };
const VISIBLE = ['Accueil', 'Journal', 'Produits', 'Sport', 'Progrès'];

/** Barre du bas : 5 onglets sans libellé (accessibles), fond qui se fond dans la page, bouton central = le scan de produit. */
export function TabBar({ state, navigation }: any) {
  const ins = useSafeAreaInsets();
  const typing = useKeyboardOpen();
  // Pendant la saisie, la barre s'efface : le contenu prend toute la place au-dessus du clavier.
  return (
    <View style={[st.wrap, typing && { display: 'none' }, { paddingBottom: Math.max(ins.bottom, 8) }]}>
      <LinearGradient pointerEvents="none" colors={['rgba(9,8,12,0)', 'rgba(9,8,12,0.88)', 'rgba(9,8,12,0.97)']} locations={[0, 0.45, 1]} style={[StyleSheet.absoluteFill, { top: -26 }]} />
      {VISIBLE.map((name) => {
        const idx = state.routes.findIndex((r: any) => r.name === name);
        const focused = state.index === idx;
        const press = () => { navigation.navigate(name); hTap(); };
        if (name === 'Produits')
          return (
            <Pressable key={name} onPress={press} style={st.center} accessibilityRole="button" accessibilityLabel="Scanner un produit" accessibilityState={{ selected: focused }}>
              {({ pressed }) => (
                <View style={[st.lens, pressed && { transform: [{ scale: 0.94 }] }]}>
                  <View style={[st.lensGlow, focused && { backgroundColor: 'rgba(155,123,255,0.42)' }]} />
                  <Icon name="barcode" size={25} color={c.light} stroke={1.8} />
                </View>)}
            </Pressable>);
        return (
          <Pressable key={name} onPress={press} style={st.tab} accessibilityRole="tab" accessibilityLabel={name} accessibilityState={{ selected: focused }}>
            <Icon name={ICONS[name]} size={23} color={focused ? '#FFFFFF' : '#7E7992'} stroke={1.5} />
            <View style={[st.dot, { opacity: focused ? 1 : 0 }]} />
          </Pressable>);
      })}
    </View>
  );
}
const st = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', paddingTop: 10 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 6 },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 6, backgroundColor: c.accentSoft, shadowColor: c.accent, shadowOpacity: 1, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
  center: { flex: 1, alignItems: 'center' },
  lens: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#141020', borderWidth: 1, borderColor: 'rgba(201,184,255,0.55)', shadowColor: c.accent, shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, marginTop: -6 },
  lensGlow: { position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(155,123,255,0.18)' },
});
