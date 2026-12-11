import React, { useState } from 'react';
import { Alert, ScrollView, Pressable, View } from 'react-native';
import { FOODS } from '../data/foods';
import { CHAIN_FOODS } from '../data/chains';
import { ciqualFoods } from '../data/ciqual';
import { fetchByBarcode, searchOff } from '../services/openFoodFacts';
import { scale, scaleMicros, slotForHour, today } from '../lib/nutrition';
import { useStore } from '../store';
import { Btn, Card, H, Input, T, s } from '../ui';
import { Food, MealType } from '../types';

export default function AddFood({ route, navigation }: any) {
  const { addMeal, slots } = useStore();
  const [q, setQ] = useState('');
  const [grams, setGrams] = useState('100');
  const [meal, setMeal] = useState<MealType>(route?.params?.meal ?? slotForHour(slots));
  React.useEffect(() => { if (route?.params?.meal) setMeal(route.params.meal); }, [route?.params?.meal]);
  const [extra, setExtra] = useState<Food[]>([]);
  const list = [...extra, ...FOODS, ...CHAIN_FOODS, ...(q.length > 1 ? ciqualFoods() : [])].filter((f) => f.name.toLowerCase().includes(q.toLowerCase())).slice(0, 60);

  const add = (f: Food, g = Number(grams) || 100) =>
    addMeal({ date: today(), meal, name: f.name, grams: g, foodId: f.id, micros: scaleMicros(f.micros, g), ...scale(f, g) });
  const online = async () => { // recherche Open Food Facts (texte ou code-barres saisi)
    const term = q.trim(); if (!term) return;
    const r = /^\d{8,14}$/.test(term) ? [await fetchByBarcode(term).catch(() => null)].filter(Boolean) as Food[] : await searchOff(term, 8).catch(() => []);
    if (r.length) setExtra([...r, ...extra]); else Alert.alert('Introuvable', 'Aucun produit trouvé sur Open Food Facts.');
  };
  return (
    <ScrollView style={s.screen}>
      <Card>
        <H>Ajouter un aliment</H>
        <Input placeholder="Rechercher / code-barres" value={q} onChangeText={setQ} />
        <Input placeholder="Quantité (g)" keyboardType="numeric" value={grams} onChangeText={setGrams} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {slots.map((m) => (
            <Pressable key={m.id} onPress={() => setMeal(m.id)} style={{ padding: 8 }}><T mute={meal !== m.id}>{m.name}</T></Pressable>))}
        </View>
        <Btn title="Chercher en ligne (Open Food Facts)" onPress={online} ghost />
        <Btn title="Scanner un code-barres" onPress={() => navigation.navigate('Scan')} ghost />
      </Card>
      {list.map((f) => (
        <View key={f.id} style={s.card}>
          <Pressable onPress={() => add(f)} style={s.row}>
            <View><T>{f.name}</T><T mute>/100 g · P{f.protein} G{f.carbs} L{f.fat}</T></View><T>{f.kcal} kcal</T>
          </Pressable>
          {/* Saisie rapide par portions : 1 touche pour ajouter, grammes via le champ ci-dessus */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {(f.portions ?? [{ label: '100 g', grams: 100 }]).map((p) => (
              <Pressable key={p.label} onPress={() => add(f, p.grams)} style={{ padding: 8 }}><T>＋ {p.label}</T></Pressable>))}
          </View>
        </View>))}
    </ScrollView>
  );
}
