import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { FOODS } from '../data/foods';
import { CHAIN_FOODS } from '../data/chains';
import { ciqualFoods } from '../data/ciqual';
import { fetchByBarcode, searchOff } from '../services/openFoodFacts';
import { slotForHour } from '../lib/nutrition';
import { useStore } from '../store';
import { Btn, Card, Chip, H, Input, T, s } from '../ui';
import { quickFor } from '../lib/portions';
import { Food, MealType } from '../types';

export default function AddFood({ route, navigation }: any) {
  const { slots } = useStore();
  const [q, setQ] = useState('');
  const [meal, setMeal] = useState<MealType>(route?.params?.meal ?? slotForHour(slots));
  React.useEffect(() => { if (route?.params?.meal) setMeal(route.params.meal); }, [route?.params?.meal]);
  const [extra, setExtra] = useState<Food[]>([]);
  const list = [...extra, ...FOODS, ...CHAIN_FOODS, ...(q.length > 1 ? ciqualFoods() : [])].filter((f) => f.name.toLowerCase().includes(q.toLowerCase())).slice(0, 60);

  const open = (f: Food) => navigation.navigate('Portion', { food: f, meal });
  const quick = quickFor(q);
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {slots.map((m) => (
            <Pressable key={m.id} onPress={() => setMeal(m.id)} style={{ padding: 8 }}><T mute={meal !== m.id}>{m.name}</T></Pressable>))}
        </View>
        <Btn title="Chercher en ligne (Open Food Facts)" onPress={online} ghost />
        <Btn title="Scanner un code-barres" onPress={() => navigation.navigate('Scan')} ghost />
      </Card>
      {quick.length > 0 && (
        <Card>
          <H>Saisie rapide</H>
          <T mute size={12}>Quantités en unités du quotidien (tranches, œufs, bols…), valeurs moyennes.</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
            {quick.map((x) => <Chip key={x.id} label={x.name} onPress={() => navigation.navigate('Portion', { specId: x.id, meal })} />)}
          </View>
        </Card>)}
      {list.map((f) => (
        <Pressable key={f.id} onPress={() => open(f)} style={[s.card, s.row]}>
          <View><T>{f.name}</T><T mute>/100 g · P{f.protein} G{f.carbs} L{f.fat}</T></View><T>{f.kcal} kcal</T>
        </Pressable>))}
    </ScrollView>
  );
}
