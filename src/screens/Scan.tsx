import React, { useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { useCameraPermissions } from 'expo-camera';
import { KScroll as ScrollView } from '../keyboard';
import { LiveCamera } from '../photo/LiveCamera';
import { RoundButton } from '../photo/parts';
import { Aim } from '../scan/Aim';
import { ProductPic } from '../scan/ScoreCloche';
import { useCode } from '../scan/useCode';
import { AddedBar } from '../home/parts';
import { fetchByBarcode } from '../services/openFoodFacts';
import { entryFor, scale, scaleMicros, slotForHour, today } from '../lib/nutrition';
import { portionText, usualGrams } from '../lib/scans';
import { humanError, Button, type } from '../kit';
import { uid, useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { GramSlider } from '../GramSlider';
import { hWarn, hMed, hSuccess } from '../haptics';
import { Card, T, c, font, s } from '../ui';
import { Food } from '../types';

/** Scan depuis le Journal ou la recherche : le produit s'ajoute tout seul au repas, avec ta quantité habituelle. On ajuste ou on annule après. */
export default function Scan({ navigation, route }: any) {
  const [perm, ask] = useCameraPermissions();
  const { meals, setMeals, slots } = useStore();
  const { absorb } = useOrbActions();
  const focused = useIsFocused();
  const meal = route?.params?.meal ?? slotForHour(slots), date = route?.params?.date ?? today();
  const mealName = (slots.find((x) => x.id === meal)?.name ?? 'journal').toLowerCase();
  const [last, setLast] = useState<{ id: string; food: Food; grams: number; base: number; code: string } | null>(null);
  const [count, setCount] = useState(0), [msg, setMsg] = useState(''), [loading, setLoading] = useState(false), [ready, setReady] = useState(false), [torch, setTorch] = useState(false);
  const busy = useRef(false), done = useRef({ code: '', at: 0 });
  const onCode = useCode(async (code) => {
    // le produit encore devant la caméra ne doit pas s'ajouter deux fois
    if (busy.current) return;
    if (done.current.code === code && Date.now() - done.current.at < 6000) { done.current.at = Date.now(); return; }
    busy.current = true; hMed(); setLoading(true); setMsg('');
    try {
      const f = await fetchByBarcode(code);
      if (!f) { hWarn(); setMsg('Produit inconnu. Essaie de le chercher par son nom.'); }
      else {
        const grams = usualGrams(f, meals), id = uid();
        setMeals((p) => [...p, { ...entryFor(f, grams, meal, date), id }]);
        setLast({ id, food: f, grams, base: f.portions?.[0]?.grams ?? grams, code }); setCount((n) => n + 1); hSuccess(); absorb();
      }
    } catch (e) { hWarn(); setMsg(humanError(e).body); }
    done.current = { code, at: Date.now() }; setLoading(false); busy.current = false;
  });
  const regram = (g: number) => {
    if (!last) return;
    setLast({ ...last, grams: g });
    setMeals((p) => p.map((m) => (m.id === last.id ? { ...m, grams: g, ...scale(last.food, g), micros: scaleMicros(last.food.micros, g) } : m)));
  };
  const undo = () => { if (!last) return; setMeals((p) => p.filter((m) => m.id !== last.id)); setCount((n) => Math.max(0, n - 1)); setLast(null); };
  const granted = !!perm?.granted, m = last && scale(last.food, last.grams);
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ height: 268, borderRadius: 24, borderWidth: 1.4, borderColor: 'rgba(217,207,245,0.6)', backgroundColor: '#0B0A10', overflow: 'hidden', marginBottom: 14 }}>
        {granted && <LiveCamera onReady={setReady} onCode={onCode} torch={torch} />}
        {granted ? (<>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Aim w={236} h={126} active={focused && ready} locked={loading} /></View>
          <View style={{ position: 'absolute', right: 12, bottom: 12 }}><RoundButton icon="bolt" label="Lampe" on={torch} onPress={() => setTorch((t) => !t)} /></View>
        </>) : perm ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 30 }}><T bold>Autorise la caméra</T><Button title={perm.canAskAgain ? 'Autoriser' : 'Ouvrir les réglages'} style={{ paddingHorizontal: 26 }} onPress={() => (perm.canAskAgain ? ask() : Linking.openSettings())} /></View> : null}
      </View>
      {last && m ? (
        <Animated.View key={last.id} entering={FadeInDown.duration(260)}>
          <AddedBar text={`Ajouté, repas : ${mealName}`} onUndo={undo} />
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <ProductPic uri={last.food.image} name={last.food.name} size={58} />
              <View style={{ flex: 1 }}><Text numberOfLines={2} style={{ color: c.text, fontFamily: font.semi, fontSize: 15.5 }}>{last.food.name.split(' · ')[0]}</Text><Text style={[type.footnote, { marginTop: 2 }]}>{portionText(last.food, last.grams)}</Text></View>
              <Text style={{ color: c.text, fontFamily: font.num, fontSize: 30 }}>{Math.round(m.kcal)}<Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 12.5 }}> kcal</Text></Text>
            </View>
            <GramSlider key={last.id} value={last.grams} base={last.base} onChange={regram} unit={last.food.liquid ? 'ml' : 'g'} />
            <Button title="Voir sa note" variant="plain" onPress={() => navigation.navigate('Produit', { code: last.code, meal, date })} />
          </Card>
          <Text style={[type.footnote, { textAlign: 'center', marginBottom: 12 }]}>Tu peux scanner le produit suivant.</Text>
          <Button title={count > 1 ? `Terminer, ${count} produits ajoutés` : 'Terminer'} onPress={() => navigation.navigate('Tabs', { screen: 'Journal' })} />
        </Animated.View>
      ) : <Text style={{ color: msg ? c.amber : '#D5D0E2', fontFamily: font.medium, fontSize: 14.5, lineHeight: 21, textAlign: 'center', paddingHorizontal: 20 }}>{loading ? 'Recherche du produit…' : msg || `Vise un code-barres : le produit s'ajoute tout seul (${mealName}).`}</Text>}
      {last && msg ? <Text style={{ color: c.amber, fontFamily: font.medium, fontSize: 14, textAlign: 'center', marginTop: 12 }}>{msg}</Text> : null}
      {msg && !last ? <Button title="Chercher par son nom" variant="secondary" style={{ marginTop: 16 }} onPress={() => navigation.navigate('Ajouter', { meal, date })} /> : null}
    </ScrollView>);
}
