import { kindOf } from '../lib/goal';
import React, { useState } from 'react';
import {View} from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import * as ImagePicker from 'expo-image-picker';
import { useStore } from '../store';
import { dailyTargets, sum, today } from '../lib/nutrition';
import { adviseMenu, MenuAdvice } from '../services/olos';
import { Btn, Card, H, T, c, s } from '../ui';
import { alert } from '../kit';

/** Photo de la carte : Olos propose les plats qui collent le mieux à ce qu'il reste à manger aujourd'hui. */
export default function MenuResto() {
  const { profile, meals, workouts, sessions } = useStore();
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const [adv, setAdv] = useState<MenuAdvice | null>(null);
  const burned = workouts.filter((w) => w.date === today()).reduce((a, w) => a + w.kcal, 0) + sessions.filter((x) => x.date === today()).reduce((a, x) => a + x.kcal, 0);
  const t = dailyTargets(profile, burned), e = sum(meals.filter((m) => m.date === today()));
  const left = { kcal: t.kcal - e.kcal, protein: t.protein - e.protein, carbs: t.carbs - e.carbs, fat: t.fat - e.fat };
  const run = async (r: ImagePicker.ImagePickerResult) => {
    if (r.canceled || !r.assets[0].base64) return;
    setBusy(true); setErr(''); setAdv(null);
    try { setAdv(await adviseMenu(r.assets[0].base64, left, kindOf(profile))); } catch (x: any) { setErr(x.message); }
    setBusy(false);
  };
  const shoot = async () => {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return alert('Caméra', "Autorise l'accès à la caméra dans les réglages.");
    run(await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 }));
  };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }}>
      <Card glow>
        <H>Que prendre au restaurant ?</H>
        <T mute>Il te reste environ {Math.max(0, Math.round(left.kcal))} kcal et {Math.max(0, Math.round(left.protein))} g de protéines aujourd'hui. Photographie la carte.</T>
        <Btn title={busy ? 'Olos lit la carte...' : 'Photographier la carte'} onPress={shoot} />
        <Btn ghost title="Choisir dans la galerie" onPress={async () => run(await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6 }))} />
        {err ? <T color={c.bad}>{err}</T> : null}
      </Card>
      {adv?.picks.map((p, i) => (
        <Card key={i}>
          <H>{i + 1}. {p.dish}</H><T>{p.why}</T>
          <View style={s.row}><T mute>≈ {Math.round(p.kcal)} kcal</T><T mute>P{Math.round(p.protein)} G{Math.round(p.carbs)} L{Math.round(p.fat)}</T></View>
        </Card>))}
      {adv?.tip ? <T mute size={12}>{adv.tip}</T> : null}
      {adv && <T mute size={11}>Estimations à partir de la carte, sans les grammages réels. Ajoute ensuite le plat en dictée ou en photo pour un suivi précis.</T>}
    </ScrollView>
  );
}
