import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { fetchByBarcode } from '../services/openFoodFacts';
import { entryFor, scale, slotForHour, today } from '../lib/nutrition';
import { useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { GramSlider } from '../GramSlider';
import { hSuccess, hMed } from '../haptics';
import { Btn, Card, H, T, c, s } from '../ui';
import { Food } from '../types';

/** Scan code-barres (Open Food Facts) : détection instantanée, portion rapide, ajout en 1 touche. */
export default function Scan({ navigation, route }: any) {
  const [perm, ask] = useCameraPermissions();
  const { addMeal, slots } = useStore();
  const { say, absorb } = useOrbActions();
  const [food, setFood] = useState<Food | null>(null);
  const [grams, setGrams] = useState(100);
  const [msg, setMsg] = useState('');
  const busy = useRef(false);
  const onCode = async (code: string) => {
    if (busy.current) return; busy.current = true; hMed(); setMsg('Recherche...');
    try {
      const f = await fetchByBarcode(code);
      if (f) { setFood(f); setGrams(f.portions?.[0]?.grams ?? 100); setMsg(''); } else { setMsg(`Produit ${code} introuvable.`); setTimeout(() => (busy.current = false), 1500); }
    } catch { setMsg('Réseau indisponible.'); setTimeout(() => (busy.current = false), 1500); }
  };
  const add = () => { if (!food) return; addMeal(entryFor(food, grams, route?.params?.meal ?? slotForHour(slots), route?.params?.date ?? today())); hSuccess(); absorb(); say('Produit absorbé.', 'ok'); setFood(null); busy.current = false; navigation.navigate(route?.params?.meal ? 'Journal' : 'Accueil'); };
  if (!perm) return <View style={s.screen} />;
  if (!perm.granted) return <View style={s.screen}><Card><H>Caméra</H><T mute>Autorise la caméra pour scanner.</T><Btn title="Autoriser" onPress={ask} /></Card></View>;
  const m = food && scale(food, grams);
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 140 }}>
      {!food && <View style={{ height: 320, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: c.accent }}>
        <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} onBarcodeScanned={(r) => onCode(r.data)} />
      </View>}
      {!food && <T mute>{msg || 'Place le code-barres dans le cadre.'}</T>}
      {food && m && (
        <Card glow>
          <H>{food.name}</H>
          <T mute>{food.kcal} kcal /100 g · P{food.protein} G{food.carbs} L{food.fat}</T>
          <View style={{ height: 8 }} />
          <T bold>{grams} g → {m.kcal} kcal · P{m.protein} G{m.carbs} L{m.fat}</T>
          <GramSlider value={grams} base={food.portions?.[0]?.grams ?? 100} onChange={setGrams} />
          <Btn title="Ajouter au journal" onPress={add} />
          <Btn title="Scanner un autre produit" ghost onPress={() => { setFood(null); busy.current = false; }} />
        </Card>)}
    </ScrollView>
  );
}
