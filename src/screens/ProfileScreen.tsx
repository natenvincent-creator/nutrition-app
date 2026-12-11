import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { getApiKey, setApiKey } from '../services/secrets';
import { ScrollView } from 'react-native';
import { useStore } from '../store';
import { bmr, dailyTargets, surplus, tdee } from '../lib/nutrition';
import { Btn, Card, H, Input, T, s } from '../ui';

export default function ProfileScreen() {
  const { profile, setProfile } = useStore();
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
      <Card>
        <H>Clé API Claude</H>
        <T mute>{hasKey ? 'Une clé est enregistrée (trousseau sécurisé de l’appareil).' : 'Colle ta clé pour activer l’analyse photo. Elle reste sur ton téléphone.'}</T>
        <Input placeholder="sk-ant-..." secureTextEntry autoCapitalize="none" autoCorrect={false} value={key} onChangeText={setKey} />
        <Btn title="Enregistrer la clé" onPress={async () => { await setApiKey(key); setKey(''); setHasKey(!!key.trim()); Alert.alert('Clé', key.trim() ? 'Clé enregistrée.' : 'Clé supprimée.'); }} />
      </Card>
    </ScrollView>
  );
}
