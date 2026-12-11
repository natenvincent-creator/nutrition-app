import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { useStore } from '../store';
import { bmr, dailyTargets, surplus, tdee } from '../lib/nutrition';
import { Btn, Card, H, Input, T, s } from '../ui';

export default function ProfileScreen() {
  const { profile, setProfile } = useStore();
  const [f, setF] = useState({ age: String(profile.age), weightKg: String(profile.weightKg), heightCm: String(profile.heightCm),
    targetKg: String(profile.targetKg), gain: String(profile.gainKgPerWeek) });
  const save = () => setProfile({ ...profile, age: +f.age, weightKg: +f.weightKg, heightCm: +f.heightCm, targetKg: +f.targetKg, gainKgPerWeek: +f.gain });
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
      <Card><H>Clé API Claude</H><T mute>TODO : saisie + stockage sécurisé (expo-secure-store) pour l'analyse photo.</T></Card>
    </ScrollView>
  );
}
