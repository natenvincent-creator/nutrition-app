import { linkAccount } from '../account/linkAccount';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KScroll as ScrollView } from '../keyboard';
import { Door } from '../account/Door';
import { Field } from '../account/Field';
import { googleEnabled, hasGoogle, signIn, signInWithGoogle } from '../services/cloud';
import Svg, { Path } from 'react-native-svg';
import { hTap } from '../haptics';
import { T, c, font } from '../ui';
import { Button, type } from '../kit';

/** Page de connexion : « Créer un compte » (e-mail, nom d'utilisateur, mot de passe) ou « Se connecter » (e-mail ou identifiant + mot de passe). La porte de la serre s'ouvre à mesure que les champs se remplissent. */
export default function Auth() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const [create, setCreate] = useState<boolean>(!!route.params?.create);
  const [f, setF] = useState({ email: '', user: '', pw: '', login: '' });
  const bottom = useSafeAreaInsets().bottom;
  const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const go = async () => {
    setBusy(true); setMsg(null);
    try {
      await signIn(create ? f.email : f.login, f.pw, create, f.user);
      setMsg({ t: create ? 'Compte créé ! Bienvenue.' : 'Connecté !' }); setDone(true); linkAccount();
      setTimeout(() => nav.goBack(), 1000);
    } catch (e: any) { setMsg({ t: String(e?.message ?? e), bad: true }); } finally { setBusy(false); }
  };
  // Bouton Google seulement si l'APK l'embarque ET si Google est activé dans Supabase : jamais de bouton qui échoue.
  const [gOn, setGOn] = useState(false);
  useEffect(() => { if (hasGoogle()) googleEnabled().then(setGOn); }, []);
  const google = async () => {
    hTap(); setBusy(true); setMsg(null);
    try { if (await signInWithGoogle()) { setMsg({ t: 'Connecté !' }); setDone(true); linkAccount(); setTimeout(() => nav.goBack(), 1000); } }
    catch (e: any) { setMsg({ t: String(e?.message ?? e), bad: true }); } finally { setBusy(false); }
  };
  // La porte suit les champs remplis ; elle s'ouvre en grand une fois connecté.
  const filled = create ? [/@/.test(f.email), f.user.trim().length > 2, f.pw.length >= 6] : [f.login.trim().length > 2, f.pw.length >= 6];
  const open = done ? 1 : 0.12 + 0.68 * (filled.filter(Boolean).length / filled.length);
  const swap = () => { hTap(); setCreate(!create); setMsg(null); };
  const line = <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.1)' }} />;
  return (
    <ScrollView overScrollMode="never" contentContainerStyle={{ paddingBottom: bottom + 20 }} showsVerticalScrollIndicator={false}>
      <Door open={open} />
      <View style={{ paddingHorizontal: 20 }}>
        <Text style={[type.display, { marginTop: 14, marginBottom: 14 }]}>{create ? 'Crée ton compte' : 'Content de te revoir'}</Text>
        {create ? (<>
          <Field key="email" label="Adresse e-mail" keyboardType="email-address" autoComplete="email" value={f.email} onChangeText={set('email')} />
          <Field key="user" label="Nom d'utilisateur (facultatif)" autoComplete="username-new" value={f.user} onChangeText={set('user')} />
          <Field key="new" secret label="Mot de passe, 6 caractères minimum" autoComplete="new-password" value={f.pw} onChangeText={set('pw')} />
        </>) : (<>
          <Field key="login" label="E-mail ou nom d'utilisateur" autoComplete="username" value={f.login} onChangeText={set('login')} />
          <Field key="pw" secret label="Mot de passe" autoComplete="current-password" value={f.pw} onChangeText={set('pw')} onSubmitEditing={go} />
          <Pressable accessibilityRole="button" onPress={() => nav.navigate('MotDePasse', { email: /@/.test(f.login) ? f.login.trim() : '' })} hitSlop={8} style={{ alignSelf: 'flex-end', paddingBottom: 10 }}><T size={14} color={c.accentSoft}>Mot de passe oublié ?</T></Pressable>
        </>)}
        {msg && <T color={msg.bad ? c.bad : c.ok}>{msg.t}</T>}
        <Button loading={busy} title={create ? 'Créer mon compte' : 'Me connecter'} onPress={go} style={{ marginTop: 8 }} />
        {gOn && (<>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 12 }}>{line}<T mute size={13}>ou</T>{line}</View>
          <Pressable accessibilityRole="button" onPress={google} disabled={busy} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 50, borderRadius: 14, backgroundColor: '#fff', opacity: busy ? 0.6 : pressed ? 0.85 : 1 })}>
            <GoogleG />
            <Text style={{ color: '#1f1f1f', fontFamily: font.semi, fontSize: 15 }}>Continuer avec Google</Text>
          </Pressable>
        </>)}
        <Pressable accessibilityRole="button" onPress={swap} style={{ alignItems: 'center', justifyContent: 'center', minHeight: 48, marginTop: 4 }}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14.5 }}>{create ? "J'ai déjà un compte" : 'Créer un compte'}</Text></Pressable>
        <Text style={[type.footnote, { textAlign: 'center' }]}>En continuant, tu acceptes les <Text style={{ color: c.accentSoft }} onPress={() => nav.navigate('CompteDoc', { id: 'terms' })}>Conditions d'utilisation</Text> et la <Text style={{ color: c.accentSoft }} onPress={() => nav.navigate('CompteDoc', { id: 'privacy' })}>Politique de confidentialité</Text>.</Text>
      </View>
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
