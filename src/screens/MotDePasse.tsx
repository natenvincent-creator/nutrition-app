import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { resetWithCode, sendResetCode } from '../services/cloud';
import { linkAccount } from '../account/linkAccount';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Door } from '../account/Door';
import { Field } from '../account/Field';
import { c } from '../ui';
import { Button, type } from '../kit';

/** Mot de passe oublié : e-mail -> code à 6 chiffres reçu par e-mail -> nouveau mot de passe. Pas de lien à ouvrir. */
export default function MotDePasse({ navigation, route }: any) {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState<string>(route?.params?.email ?? '');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const bottom = useSafeAreaInsets().bottom;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async (fn: () => Promise<void>) => { setBusy(true); setErr(''); try { await fn(); } catch (e: any) { setErr(String(e?.message ?? e)); } setBusy(false); };
  const send = () => run(async () => { await sendResetCode(email); setStep(2); });
  const confirm = () => run(async () => {
    await resetWithCode(email, code, pw); linkAccount();
    navigation.popToTop();
  });
  const open = step === 1 ? (/@/.test(email) ? 0.3 : 0.12) : 0.45 + (code.length >= 6 ? 0.2 : 0) + (pw.length >= 6 ? 0.2 : 0);
  return (
    <ScrollView overScrollMode="never" contentContainerStyle={{ paddingBottom: bottom + 20 }} showsVerticalScrollIndicator={false}>
      <Door open={open} />
      <View style={{ paddingHorizontal: 20 }}>
        <Text style={[type.display, { marginTop: 14 }]}>{step === 1 ? 'Nouveau mot de passe' : 'Vérifie tes e-mails'}</Text>
        <Text style={[type.body, { color: c.mute, marginTop: 6, marginBottom: 18 }]}>{step === 1 ? 'Entre l\'adresse de ton compte. Tu recevras un code à 6 chiffres.' : `Un code a été envoyé à ${email.trim()}. Il est valable une heure. Pense à regarder dans les spams.`}</Text>
        {step === 1 ? (
          <Field label="Adresse e-mail" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
        ) : (<>
          <Field key="code" label="Code reçu" keyboardType="number-pad" maxLength={8} autoComplete="one-time-code" value={code} onChangeText={setCode} />
          <Field key="pw" secret label="Nouveau mot de passe, 6 caractères minimum" autoComplete="new-password" value={pw} onChangeText={setPw} />
        </>)}
        {!!err && <Text style={[type.footnote, { color: c.bad, fontSize: 14 }]}>{err}</Text>}
        <Button loading={busy} title={step === 1 ? 'Recevoir un code' : 'Changer le mot de passe'} onPress={step === 1 ? send : confirm} style={{ marginTop: 8 }} />
        {step === 2 && <Button variant="plain" title="Renvoyer un code" onPress={send} />}
      </View>
    </ScrollView>);
}
