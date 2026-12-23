import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { KScroll as ScrollView } from '../keyboard';
import { OlosArt } from '../orb/OlosArt';
import { googleEnabled, hasGoogle, signIn, signInWithGoogle } from '../services/cloud';
import Svg, { Path } from 'react-native-svg';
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
  // Bouton Google seulement si l'APK l'embarque ET si Google est activé dans Supabase : jamais de bouton qui échoue.
  const [gOn, setGOn] = useState(false);
  useEffect(() => { if (hasGoogle()) googleEnabled().then(setGOn); }, []);
  const google = async () => {
    hTap(); setBusy(true); setMsg(null);
    try { if (await signInWithGoogle()) { setMsg({ t: 'Connecté !' }); setTimeout(() => nav.goBack(), 700); } }
    catch (e: any) { setMsg({ t: String(e?.message ?? e), bad: true }); } finally { setBusy(false); }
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
      {gOn && (<>
        <Pressable onPress={google} disabled={busy} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 50, borderRadius: 14, backgroundColor: '#fff', opacity: busy ? 0.6 : pressed ? 0.85 : 1 })}>
          <GoogleG />
          <Text style={{ color: '#1f1f1f', fontFamily: font.semi, fontSize: 15 }}>Continuer avec Google</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.1)' }} /><T mute size={12}>ou avec ton e-mail</T><View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.1)' }} /></View>
      </>)}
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

/** Logo « G » officiel de Google (couleurs imposées par sa charte). */
function GoogleG() {
  return (<Svg width={18} height={18} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </Svg>);
}
