import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Updates from 'expo-updates';
import { c, font } from './ui';

/**
 * Filet de sécurité du lancement : si l'accueil n'est pas apparu 5 s après la fin de l'intro, on le dit au lieu de laisser un écran vide.
 * La trace (quoi, quand, quelle version) reste sur le téléphone ; rien d'autre n'est touché, les données ne sont pas effacées.
 */
export const CRASH_KEY = 'holmos.lastCrash';
let homeSeen = false;
/** Appelé par l'accueil dès qu'il est monté. */
export const markHomeSeen = () => { homeSeen = true; };
export const isHomeSeen = () => homeSeen;

/** Garde la dernière erreur (texte court), sans jamais lever d'exception. */
export function logCrash(kind: string, message: string, stack?: string) {
  try {
    const rec = { kind, message: String(message).slice(0, 400), stack: String(stack ?? '').slice(0, 1200), at: new Date().toISOString(), version: Updates.updateId ?? 'embarquée' };
    AsyncStorage.setItem(CRASH_KEY, JSON.stringify(rec)).catch(() => {});
  } catch { /* la trace ne doit jamais casser l'appli */ }
}
export const readCrash = async (): Promise<string | null> => { try { return await AsyncStorage.getItem(CRASH_KEY); } catch { return null; } };

/** Après l'intro : si l'accueil ne s'est pas montré à temps, affiche un écran avec un bouton pour relancer. */
export function StartupWatch({ armed }: { armed: boolean }) {
  const [stuck, setStuck] = React.useState(false);
  React.useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => { if (!homeSeen) { logCrash('accueil-absent', "L'accueil ne s'est pas affiché 5 s après l'intro"); setStuck(true); } }, 5000);
    return () => clearTimeout(t);
  }, [armed]);
  if (!stuck) return null;
  return (
    <View style={[StyleSheet.absoluteFill, st.wrap]}>
      <Text style={st.t}>L'accueil ne s'est pas ouvert</Text>
      <Text style={st.s}>Tes données sont intactes. Relance l'appli ; si ça se reproduit, dis-le à Holmos (Mon compte, Aide).</Text>
      <Pressable accessibilityRole="button" onPress={() => { Updates.reloadAsync().catch(() => setStuck(false)); }} style={st.b}><Text style={st.bt}>Relancer</Text></Pressable>
    </View>);
}
const st = StyleSheet.create({
  wrap: { zIndex: 200, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 32 },
  t: { color: c.text, fontFamily: font.display, fontSize: 24, textAlign: 'center' },
  s: { color: c.mute, fontFamily: font.regular, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 10 },
  b: { marginTop: 24, height: 50, paddingHorizontal: 34, borderRadius: 16, backgroundColor: c.light, justifyContent: 'center' },
  bt: { color: c.ink, fontFamily: font.semi, fontSize: 15.5 },
});
