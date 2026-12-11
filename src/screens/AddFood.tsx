import React, { useState } from 'react';
import { Alert, ScrollView, Pressable, View } from 'react-native';
import { FOODS } from '../data/foods';
import { fetchByBarcode } from '../services/openFoodFacts';
import { scale, scaleMicros, today } from '../lib/nutrition';
import { useStore } from '../store';
import { Btn, Card, H, Input, T, s } from '../ui';
import { Food, MealType } from '../types';

export default function AddFood() {
  const { addMeal, slots } = useStore();
  const [q, setQ] = useState('');
  const [grams, setGrams] = useState('100');
  const [meal, setMeal] = useState<MealType>(slots[1]?.id ?? 'lunch');
  const [extra, setExtra] = useState<Food[]>([]);
  const list = [...extra, ...FOODS].filter((f) => f.name.toLowerCase().includes(q.toLowerCase()));

  const add = (f: Food, g = Number(grams) || 100) =>
    addMeal({ date: today(), meal, name: f.name, grams: g, foodId: f.id, micros: scaleMicros(f.micros, g), ...scale(f, g) });
  const barcode = async () => { // TODO: remplacer par un scanner expo-camera (CameraView + onBarcodeScanned)
    const f = await fetchByBarcode(q.trim()).catch(() => null);
    if (f) setExtra([f, ...extra]); else Alert.alert('Produit introuvable', 'Saisir le code-barres dans la recherche.');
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
        <Btn title="Chercher par code-barres (Open Food Facts)" onPress={barcode} />
        <Btn title="📷 Photo du plat (bientôt)" onPress={() => Alert.alert('À venir', 'Analyse photo via Claude vision (stub).')} />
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
