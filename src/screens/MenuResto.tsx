import { PAGE_END } from '../lib/pageEnd';
import { kindOf } from '../lib/goal';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import * as ImagePicker from 'expo-image-picker';
import { useStore } from '../store';
import { dailyTargets, sum, today } from '../lib/nutrition';
import { adviseMenu, MenuAdvice } from '../services/olos';
import { T, c, font, s } from '../ui';
import { Still } from '../still';
import { Button, alert } from '../kit';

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
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }}>
      <View style={{ marginHorizontal: -16, marginBottom: 18 }}><Still kind="card" /></View>
      {!adv && <>
        <Text accessibilityRole="header" style={{ color: c.text, fontFamily: font.display, fontSize: 25, lineHeight: 32 }}>Que prendre au restaurant ?</Text>
        <T mute>Photographie la carte : Olos choisit les plats qui collent à ce qu'il te reste aujourd'hui.</T>
        <View style={{ flexDirection: 'row', gap: 28, marginTop: 16, marginBottom: 18 }}>
          {[[Math.max(0, Math.round(left.kcal)).toLocaleString('fr-FR'), 'kcal restantes'], [`${Math.max(0, Math.round(left.protein))} g`, 'de protéines']].map(([v, l]) => <View key={l}><Text style={{ color: c.text, fontFamily: font.num, fontSize: 34 }}>{v}</Text><T mute size={13}>{l}</T></View>)}
        </View>
      </>}
      {adv?.picks.map((p, i) => (
        <View key={i} style={{ paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,0.08)', gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><Text style={{ flex: 1, color: c.text, fontFamily: font.display, fontSize: 19 }}>{p.dish}</Text><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{Math.round(p.kcal)} kcal</Text></View>
          <T>{p.why}</T><T mute size={13}>Protéines {Math.round(p.protein)} g, glucides {Math.round(p.carbs)} g, lipides {Math.round(p.fat)} g</T>
        </View>))}
      {adv?.tip ? <T mute size={13}>{adv.tip}</T> : null}
      {adv && <View style={{ marginTop: 8, marginBottom: 14 }}><T mute size={12}>Estimations à partir de la carte, sans les grammages réels. Note ensuite le plat en dictée ou en photo.</T></View>}
      <View style={{ gap: 8 }}>
        <Button icon="camera" loading={busy} title={busy ? 'Olos lit la carte' : adv ? 'Une autre carte' : 'Photographier la carte'} onPress={shoot} />
        <Button variant="plain" title="Choisir dans la galerie" onPress={async () => run(await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6 }))} />
      </View>
      {err ? <T color={c.bad}>{err}</T> : null}
    </ScrollView>
  );
}
