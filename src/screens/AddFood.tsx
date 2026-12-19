import { FoodBadge } from '../foodIcons';
import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { FOODS } from '../data/foods';
import { CIQUAL_ATTRIBUTION } from '../data/ciqual';
import { loadFoodCache, rememberFoods, searchFoods } from '../lib/foodSearch';
import { estimateFood } from '../services/olos';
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
  const [busy, setBusy] = useState(false);
  const [ver, setVer] = useState(0);
  React.useEffect(() => { loadFoodCache().then(() => setVer((v) => v + 1)); }, []);
  const list = React.useMemo(() => { const loc = searchFoods(q, 60); const ids = new Set(loc.map((f) => f.id)); return q.trim() ? [...loc, ...extra.filter((f) => !ids.has(f.id))] : [...extra, ...FOODS]; }, [q, extra, ver]);
  // Recherche en ligne automatique (Open Food Facts) quand la base locale a peu de résultats ; les trouvailles sont gardées sur le téléphone.
  React.useEffect(() => {
    const term = q.trim();
    if (term.length < 3 || /^\d{8,14}$/.test(term) || searchFoods(term, 8).length >= 8) return;
    const t = setTimeout(async () => {
      setBusy(true);
      try { const r = await searchOff(term, 15); if (r.length) { rememberFoods(r); setExtra(r); } } catch {} finally { setBusy(false); }
    }, 700);
    return () => clearTimeout(t);
  }, [q]);
  const askOlos = async () => {
    setBusy(true);
    try { const f = await estimateFood(q.trim()); await rememberFoods([f]); setExtra([f]); Alert.alert('Estimation d\'Olos', `${f.name}\n${f.kcal} kcal / 100 g (P${f.protein} G${f.carbs} L${f.fat}). Valeurs estimées : vérifie-les avant d'ajouter.`); }
    catch (e: any) { Alert.alert('Estimation impossible', e?.message ?? 'Réessaie.'); } finally { setBusy(false); }
  };

  const open = (f: Food) => navigation.navigate('Portion', { food: f, meal });
  const quick = quickFor(q);
  const online = async () => { // recherche Open Food Facts (texte ou code-barres saisi)
    const term = q.trim(); if (!term) return;
    const r = /^\d{8,14}$/.test(term) ? [await fetchByBarcode(term).catch(() => null)].filter(Boolean) as Food[] : await searchOff(term, 8).catch(() => []);
    if (r.length) { rememberFoods(r); setExtra([...r, ...extra]); } else Alert.alert('Introuvable', 'Aucun produit trouvé sur Open Food Facts.');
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
        {busy && <T mute size={12}>Recherche en cours…</T>}
        <Btn title="Chercher en ligne (Open Food Facts)" onPress={online} ghost />
        <Btn title="Scanner un code-barres" onPress={() => navigation.navigate('Scan', { meal })} ghost />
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
          <FoodBadge name={f.name} size={38} /><View style={{ flex: 1, marginLeft: 12 }}><T>{f.name}</T><T mute>/100 g · P{f.protein} G{f.carbs} L{f.fat}</T></View><T>{f.kcal} kcal</T>
        </Pressable>))}
      {q.trim().length > 1 && !busy && list.length < 5 && (
        <Card><T>Pas trouvé ? Olos peut estimer les valeurs de « {q.trim()} ».</T><Btn title="Estimer avec Olos" onPress={askOlos} /></Card>)}
      <View style={{ padding: 16 }}><T mute size={11}>{CIQUAL_ATTRIBUTION} Produits : Open Food Facts (ODbL).</T></View>
    </ScrollView>
  );
}
