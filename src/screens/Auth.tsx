import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { KScroll as ScrollView } from '../keyboard';
import { OlosArt } from '../orb/OlosArt';
import { signIn } from '../services/cloud';
import { hTap } from '../haptics';
import { Card, Input, T, c, font } from '../ui';
import { Button } from '../kit';

/** Page de connexion : « Créer un compte » (e-mail, nom d'utilisateur, mot de passe + confirmation) ou « Se connecter » (e-mail ou identifiant + mot de passe). */
export default function Auth() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const [create, setCreate] = useState<boolean>(!!route.params?.create);
  const [f, setF] = useState({ email: '', user: '', pw: '', pw2: '', login: '' });
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const go = async () => {
    if (create && f.pw !== f.pw2) return setMsg({ t: 'Les mots de passe ne correspondent pas.', bad: true });
    setBusy(true); setMsg(null);
    try {
      await signIn(create ? f.email : f.login, f.pw, create, f.user);
      setMsg({ t: create ? 'Compte créé ! Bienvenue.' : 'Connecté !' });
      setTimeout(() => nav.goBack(), 700);
    } catch (e: any) { setMsg({ t: String(e?.message ?? e), bad: true }); } finally { setBusy(false); }
  };
  const tab = (label: string, on: boolean, v: boolean) => (
    <Pressable onPress={() => { hTap(); setCreate(v); setMsg(null); }} style={{ flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: 'center', backgroundColor: on ? 'rgba(155,123,255,0.28)' : 'transparent', borderWidth: 1, borderColor: on ? c.accentSoft : 'transparent' }}>
      <Text style={{ color: on ? '#fff' : c.mute, fontFamily: font.semi, fontSize: 14 }}>{label}</Text>
    </Pressable>);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 14 }}>
      <Animated.View entering={FadeInDown.delay(80)} style={{ alignItems: 'center', marginTop: 4 }}>
        <OlosArt size={96} />
        <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 25, marginTop: 10 }}>{create ? 'Rejoins Holmos' : 'Content de te revoir'}</Text>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13.5, textAlign: 'center', marginTop: 4 }}>Un compte pour retrouver Olos et tes données partout.</Text>
      </Animated.View>
      <View style={{ flexDirection: 'row', gap: 6, padding: 4, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)' }}>{tab('Se connecter', !create, false)}{tab('Créer un compte', create, true)}</View>
      <Animated.View key={String(create)} entering={FadeIn.duration(220)}>
        <Card>
          {create ? (<>
            <Input placeholder="Adresse e-mail" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={f.email} onChangeText={set('email')} />
            <Input placeholder="Nom d'utilisateur" autoCapitalize="none" autoCorrect={false} value={f.user} onChangeText={set('user')} />
            <Input placeholder="Mot de passe (6 caractères min.)" autoCapitalize="none" secureTextEntry value={f.pw} onChangeText={set('pw')} />
            <Input placeholder="Confirmer le mot de passe" autoCapitalize="none" secureTextEntry value={f.pw2} onChangeText={set('pw2')} />
          </>) : (<>
            <Input placeholder="E-mail ou nom d'utilisateur" autoCapitalize="none" autoCorrect={false} value={f.login} onChangeText={set('login')} />
            <Input placeholder="Mot de passe" autoCapitalize="none" secureTextEntry value={f.pw} onChangeText={set('pw')} />
          </>)}
          {msg && <T color={msg.bad ? c.bad : c.ok}>{msg.t}</T>}
          {!create && <Pressable onPress={() => nav.navigate('MotDePasse', { email: /@/.test(f.login) ? f.login.trim() : '' })} hitSlop={8} style={{ alignSelf: 'flex-end', paddingVertical: 4 }}><T size={13} color={c.accentSoft}>Mot de passe oublié ?</T></Pressable>}
          <Button loading={busy} title={create ? 'Créer mon compte' : 'Me connecter'} onPress={go} style={{ marginTop: 8 }} />
        </Card>
      </Animated.View>
      <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, lineHeight: 17, textAlign: 'center' }}>En continuant, tu acceptes les <Text style={{ color: c.accentSoft }} onPress={() => nav.navigate('CompteDoc', { id: 'terms' })}>Conditions d'utilisation</Text> et la <Text style={{ color: c.accentSoft }} onPress={() => nav.navigate('CompteDoc', { id: 'privacy' })}>Politique de confidentialité</Text>.</Text>
    </ScrollView>);
}
