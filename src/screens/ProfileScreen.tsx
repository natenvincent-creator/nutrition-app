import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { checkForUpdate, useUpdateState, updateSummary, STATE_LABEL } from '../updates';
import * as Updates from 'expo-updates';
import { getApiKey, setApiKey } from '../services/secrets';
import { CIQUAL_ATTRIBUTION } from '../data/ciqual';
import { hasConfig, isSignedIn, saveConfig, signIn, signOut, syncNow } from '../services/cloud';
import { ScrollView } from 'react-native';
import { useStore } from '../store';
import { bmr, dailyTargets, surplus, tdee } from '../lib/nutrition';
import { HealthCard } from '../services/useHealthSync';
import { HAS_BACKEND } from '../config';
import { Btn, Card, H, Input, T, s } from '../ui';

export default function ProfileScreen() {
  const { profile, setProfile, settings, setSettings } = useStore();
  const upd = useUpdateState();
  const [cl, setCl] = useState({ url: '', anon: '', email: '', pw: '' });
  const [cloud, setCloud] = useState('Non configuré');
  useEffect(() => { (async () => setCloud((await isSignedIn()) ? 'Connecté' : (await hasConfig()) ? 'Configuré, non connecté' : 'Non configuré'))(); }, []);
  const run = async (fn: () => Promise<string | void>) => { try { const m = await fn(); if (m) Alert.alert('Cloud', m); setCloud((await isSignedIn()) ? 'Connecté' : 'Configuré, non connecté'); } catch (e: any) { Alert.alert('Cloud', e.message); } };
  const [f, setF] = useState({ age: String(profile.age), weightKg: String(profile.weightKg), heightCm: String(profile.heightCm),
    targetKg: String(profile.targetKg), gain: String(profile.gainKgPerWeek) });
  const save = () => setProfile({ ...profile, age: +f.age, weightKg: +f.weightKg, heightCm: +f.heightCm, targetKg: +f.targetKg, gainKgPerWeek: +f.gain });
  const [key, setKey] = useState('');
  const [hasKey, setHasKey] = useState(false);
  useEffect(() => { getApiKey().then((k) => setHasKey(!!k)); }, []);
  const t = dailyTargets(profile);
  const fields: [keyof typeof f, string][] = [['age', 'Âge'], ['weightKg', 'Poids (kg)'], ['heightCm', 'Taille (cm)'], ['targetKg', 'Objectif (kg)'], ['gain', 'Prise visée (kg/semaine)']];
  return (
    <ScrollView style={s.screen}>
      <HealthCard />
      <Card>
        <H>Profil</H>
        {fields.map(([k, label]) => (<React.Fragment key={k}><T mute>{label}</T>
          <Input keyboardType="numeric" value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} /></React.Fragment>))}
        <Btn title="Enregistrer" onPress={save} />
      </Card>
      <Card>
        <H>Objectifs calculés</H>
        <T>Métabolisme de base : {Math.round(bmr(profile))} kcal</T>
        <T>Dépense totale (TDEE) : {Math.round(tdee(profile))} kcal</T>
        <T>Surplus : +{surplus(profile)} kcal/j</T>
        <T>Cible : {t.kcal} kcal · P{t.protein} G{t.carbs} L{t.fat}</T>
      </Card>
      {!HAS_BACKEND && <Card>
        <H>Clé API Claude</H>
        <T mute>{hasKey ? 'Une clé est enregistrée (trousseau sécurisé de l’appareil).' : 'Colle ta clé pour activer l’analyse photo. Elle reste sur ton téléphone.'}</T>
        <Input placeholder="sk-ant-..." secureTextEntry autoCapitalize="none" autoCorrect={false} value={key} onChangeText={setKey} />
        <Btn title="Enregistrer la clé" onPress={async () => { await setApiKey(key); setKey(''); setHasKey(!!key.trim()); Alert.alert('Clé', key.trim() ? 'Clé enregistrée.' : 'Clé supprimée.'); }} />
      </Card>}
      <Card>
        <H>{HAS_BACKEND ? 'Compte et sauvegarde' : 'Sauvegarde cloud (Supabase)'}</H>
        <T mute>{HAS_BACKEND ? `État : ${cloud}. Ton compte donne accès à Olos et sauvegarde tes données.` : `État : ${cloud}. Optionnel : crée un projet Supabase, exécute docs/supabase.sql, puis colle l'URL et la clé « anon ».`}</T>
        {!HAS_BACKEND && <>
        <Input placeholder="URL du projet" autoCapitalize="none" value={cl.url} onChangeText={(v) => setCl({ ...cl, url: v })} />
        <Input placeholder="Clé anon" autoCapitalize="none" secureTextEntry value={cl.anon} onChangeText={(v) => setCl({ ...cl, anon: v })} />
        <Btn ghost title="Enregistrer la configuration" onPress={() => run(async () => { await saveConfig(cl.url, cl.anon); return 'Configuration enregistrée.'; })} />
        </>}
        <Input placeholder="E-mail" autoCapitalize="none" keyboardType="email-address" value={cl.email} onChangeText={(v) => setCl({ ...cl, email: v })} />
        <Input placeholder="Mot de passe" secureTextEntry value={cl.pw} onChangeText={(v) => setCl({ ...cl, pw: v })} />
        <Btn title="Se connecter" onPress={() => run(async () => { await signIn(cl.email, cl.pw); })} />
        <Btn ghost title="Créer le compte" onPress={() => run(async () => { await signIn(cl.email, cl.pw, true); return 'Compte créé (confirme ton e-mail si demandé).'; })} />
        <Btn title="Synchroniser maintenant" onPress={() => run(async () => `${await syncNow()} jeu(x) de données récupéré(s).`)} />
        <Btn ghost small title="Se déconnecter" onPress={() => run(signOut)} />
        <Btn ghost title={settings.cloudBackup ? 'Sauvegarde auto : activée' : 'Sauvegarde auto : désactivée'} onPress={() => setSettings({ ...settings, cloudBackup: !settings.cloudBackup })} />
      </Card>
      <Card>
        <H>À propos</H>
        <T mute>Holmos · Olos, ton coach.</T>
        <T mute size={11}>{updateSummary()}</T>
        {!!(STATE_LABEL[upd.state] || upd.detail) && <T mute size={11}>{STATE_LABEL[upd.state]} {upd.detail}</T>}
        <Btn ghost small title={upd.state === 'ready' ? 'Redémarrer pour appliquer' : 'Vérifier les mises à jour'} onPress={() => (upd.state === 'ready' ? Updates.reloadAsync() : checkForUpdate())} />
        <T mute size={12}>{CIQUAL_ATTRIBUTION} (licence ouverte Etalab 2.0).</T>
        <T mute size={12}>Données produits : Open Food Facts (openfoodfacts.org), base collaborative sous licence ODbL ; contenus sous licence DbCL.</T>
        <T mute size={12}>Valeurs MET : Compendium of Physical Activities. Les valeurs des chaînes de restauration sont approximatives.</T>
      </Card>
    </ScrollView>
  );
}
