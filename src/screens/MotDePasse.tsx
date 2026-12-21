import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { resetWithCode, sendResetCode } from '../services/cloud';
import { Input, c } from '../ui';
import { Button, space, surface, type } from '../kit';

/** Mot de passe oublié : e-mail -> code à 6 chiffres reçu par e-mail -> nouveau mot de passe. Pas de lien à ouvrir. */
export default function MotDePasse({ navigation, route }: any) {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState<string>(route?.params?.email ?? '');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async (fn: () => Promise<void>) => { setBusy(true); setErr(''); try { await fn(); } catch (e: any) { setErr(String(e?.message ?? e)); } setBusy(false); };
  const send = () => run(async () => { await sendResetCode(email); setStep(2); });
  const confirm = () => run(async () => {
    if (pw !== pw2) throw new Error('Les mots de passe ne correspondent pas.');
    await resetWithCode(email, code, pw);
    navigation.popToTop();
  });
  return (
    <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md }} keyboardShouldPersistTaps="handled">
      <Text style={type.display}>{step === 1 ? 'Réinitialiser le mot de passe' : 'Vérifie tes e-mails'}</Text>
      <Text style={[type.body, { color: c.mute }]}>{step === 1 ? 'Entre l\'adresse de ton compte. Tu recevras un code à 6 chiffres.' : `Un code a été envoyé à ${email.trim()}. Il est valable une heure. Pense à regarder dans les spams.`}</Text>
      <View style={[surface.panel, { padding: space.lg, gap: space.sm }]}>
        {step === 1 ? (
          <Input placeholder="Adresse e-mail" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
        ) : (<>
          <Input placeholder="Code reçu" keyboardType="number-pad" maxLength={8} autoComplete="one-time-code" value={code} onChangeText={setCode} />
          <Input placeholder="Nouveau mot de passe (6 caractères min.)" autoCapitalize="none" secureTextEntry value={pw} onChangeText={setPw} />
          <Input placeholder="Confirmer le mot de passe" autoCapitalize="none" secureTextEntry value={pw2} onChangeText={setPw2} />
        </>)}
        {!!err && <Text style={[type.footnote, { color: c.bad, fontSize: 14 }]}>{err}</Text>}
        <Button loading={busy} title={step === 1 ? 'Recevoir un code' : 'Changer le mot de passe'} onPress={step === 1 ? send : confirm} style={{ marginTop: space.xs }} />
        {step === 2 && <Button variant="plain" title="Renvoyer un code" onPress={send} />}
      </View>
    </ScrollView>);
}
