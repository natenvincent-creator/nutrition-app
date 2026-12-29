import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { c, font } from './ui';
import { logCrash } from './startupGuard';

/**
 * Filet de sécurité : si une page plante, l'app affiche ce message au lieu d'un écran vide.
 * « Reprendre » relance l'app sur l'accueil ; les données sont déjà enregistrées.
 */
export class CrashGuard extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { logCrash('page', error.message, error.stack); }
  render() {
    const e = this.state.error;
    if (!e) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Text style={{ color: c.text, fontFamily: font.display, fontSize: 24, textAlign: 'center' }}>Cette page a rencontré un problème</Text>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 10 }}>Tes données sont enregistrées. Reprends là où tu en étais.</Text>
        <Pressable onPress={() => this.setState({ error: null })} style={({ pressed }) => ({ marginTop: 24, height: 50, paddingHorizontal: 34, borderRadius: 16, backgroundColor: c.light, justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
          <Text style={{ color: c.ink, fontFamily: font.semi, fontSize: 15.5 }}>Reprendre</Text>
        </Pressable>
        <Text selectable numberOfLines={3} style={{ color: c.mute, fontFamily: font.regular, fontSize: 11, textAlign: 'center', marginTop: 28, opacity: 0.7 }}>{String(e.message).slice(0, 180)}</Text>
      </View>);
  }
}
