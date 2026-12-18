import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KScroll as ScrollView } from '../keyboard';
import { Backdrop } from '../Backdrop';
import { OlosArt } from '../orb/OlosArt';
import { signIn } from '../services/cloud';
import { Btn, Input, T, c, font } from '../ui';

/** Création de compte / connexion, affichée avant l'accueil guidé. Le compte donne accès à Olos (quota d'IA) et à la sauvegarde cloud. */
export default function Auth() {
  const ins = useSafeAreaInsets();
  const [create, setCreate] = useState(true);
  const [email, setEmail] = useState(''); const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const go = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setMsg({ t: 'Entre une adresse e-mail valide.', bad: true });
    if (pw.length < 6) return setMsg({ t: 'Le mot de passe doit faire au moins 6 caractères.', bad: true });
    setBusy(true); setMsg(null);
    try {
      await signIn(email.trim(), pw, create);
      // Si la confirmation d'e-mail est activée côté serveur, la session n'existe pas encore.
      setMsg({ t: create ? "Compte créé. Si rien ne se passe, confirme ton e-mail puis connecte-toi." : 'Connecté.' });
    } catch (e: any) {
      const m = String(e?.message ?? e);
      setMsg({ t: /invalid login/i.test(m) ? 'E-mail ou mot de passe incorrect.' : /already/i.test(m) ? 'Ce compte existe déjà : connecte-toi.' : m, bad: true });
    } finally { setBusy(false); }
  };
  return (
    <Animated.View entering={FadeIn.duration(300)} style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, zIndex: 50 }]}>
      <Backdrop />
      <ScrollView contentContainerStyle={{ paddingTop: ins.top + 40, paddingHorizontal: 24, paddingBottom: ins.bottom + 24, gap: 14 }}>
        <Animated.View entering={FadeInDown.delay(100)} style={{ alignItems: 'center', marginBottom: 8 }}>
          <OlosArt size={110} />
          <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 26, marginTop: 14 }}>{create ? 'Crée ton compte' : 'Content de te revoir'}</Text>
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 14, textAlign: 'center', marginTop: 6 }}>Pour qu'Olos t'accompagne partout et que tes données soient sauvegardées.</Text>
        </Animated.View>
        <Input placeholder="E-mail" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
        <Input placeholder="Mot de passe" autoCapitalize="none" secureTextEntry autoComplete={create ? 'new-password' : 'current-password'} value={pw} onChangeText={setPw} />
        {msg && <T color={msg.bad ? c.bad : c.ok}>{msg.t}</T>}
        <Btn title={busy ? '…' : create ? 'Créer mon compte' : 'Me connecter'} onPress={() => !busy && go()} />
        <Btn ghost title={create ? "J'ai déjà un compte" : 'Créer un compte'} onPress={() => { setCreate(!create); setMsg(null); }} />
      </ScrollView>
    </Animated.View>);
}
