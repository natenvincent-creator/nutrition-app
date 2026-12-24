import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSignedIn, useAccountName } from './services/cloud';
import { HAS_BACKEND } from './config';
import { Icon } from './icons';
import { hTap } from './haptics';
import { c, font } from './ui';

/** Accès au compte, à droite de chaque en-tête d'onglet : initiale, ou pastille tant qu'on n'est pas connecté.
 * Ouvre toujours Mon compte : réglages, aide et mises à jour doivent rester accessibles sans compte, et la connexion y est en haut. */
export function AccountButton() {
  const nav = useNavigation<any>();
  const signedIn = useSignedIn();
  const name = useAccountName();
  const out = HAS_BACKEND && signedIn === false;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={out ? 'Mon compte, non connecté' : 'Mon compte'} hitSlop={6}
      onPress={() => { hTap(); nav.navigate('Profil'); }}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 12 }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center' }}>
        {!out && name ? <Text style={{ color: c.text, fontFamily: font.display, fontSize: 16 }}>{name.trim().charAt(0).toUpperCase()}</Text> : <Icon name="user" size={18} color={c.text} />}
        {out && <View style={{ position: 'absolute', right: -1, top: -1, width: 9, height: 9, borderRadius: 5, backgroundColor: c.accentSoft, borderWidth: 1.5, borderColor: '#07060A' }} />}
      </View>
    </Pressable>);
}
