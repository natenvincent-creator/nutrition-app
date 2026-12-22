import { EmptyState } from '../kit';
import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { FOODS } from '../data/foods';
import { CHAIN_FOODS } from '../data/chains';
import { allFoods, searchFoods } from '../lib/foodSearch';
import { entryFor, matchFood, scale, slotForHour, sum, today } from '../lib/nutrition';
import { uid, useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { hSuccess } from '../haptics';
import { Btn, Card, Chip, H, Input, T, c, s } from '../ui';
import { Food, Recipe } from '../types';

const ALL = { find: (id: string) => allFoods().find((f) => f.id === id), search: (q: string) => searchFoods(q, 5) };
const find = (id: string): Food | undefined => ALL.find(id);

/** Recettes (ingrédients + portions) et repas favoris : ajout au journal en 1 touche. */
export default function Recettes() {
  const { recipes, setRecipes, favorites, setFavorites, addMeal, slots, meals } = useStore();
  const { say, absorb } = useOrbActions();
  const [name, setName] = useState(''), [servings, setServings] = useState('2'), [q, setQ] = useState(''), [g, setG] = useState('100');
  const [ings, setIngs] = useState<Recipe['ingredients']>([]);
  const hits = q.length > 1 ? ALL.search(q) : [];
  const per = (r: Recipe) => sum(r.ingredients.map((i) => { const f = find(i.foodId); return f ? scale(f, i.grams) : { kcal: 0, protein: 0, carbs: 0, fat: 0 }; }));
  const addRecipe = (r: Recipe, portions = 1) => {
    const meal = slotForHour(slots);
    r.ingredients.forEach((i) => { const f = find(i.foodId); if (f) addMeal(entryFor(f, Math.round((i.grams / r.servings) * portions), meal)); });
    hSuccess(); absorb(); say(`${r.name} ajoutée.`, 'ok');
  };
  const save = () => { if (!name.trim() || !ings.length) return; setRecipes((p) => [...p, { id: uid(), name: name.trim(), servings: Math.max(1, +servings || 1), ingredients: ings }]); setName(''); setIngs([]); };
  const favFromToday = () => {
    const items = meals.filter((m) => m.date === today()).map((m) => ({ foodId: m.foodId, name: m.name, grams: m.grams }));
    if (items.length) setFavorites((p) => [...p, { id: uid(), name: `Repas du ${new Date().toLocaleDateString('fr-FR')}`, items }]);
  };
  const addFav = (id: string) => {
    const fv = favorites.find((x) => x.id === id); if (!fv) return;
    fv.items.forEach((i) => { const f = i.foodId ? find(i.foodId) : matchFood(i.name, allFoods()); if (f) addMeal(entryFor(f, i.grams, slotForHour(slots))); });
    hSuccess(); absorb(); say('Favori ajouté.', 'ok');
  };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 140 }}>
      <Card><H>Mes recettes</H>
        {!recipes.length && <EmptyState icon="book2" title="Aucune recette" body="Enregistre un plat que tu cuisines souvent : il s'ajoutera en un toucher, portion comprise. Crée la première ci-dessous." style={{ marginTop: 8 }} />}
        {recipes.map((r) => { const p = per(r); return (
          <View key={r.id} style={{ marginVertical: 6 }}>
            <View style={s.row}><T bold>{r.name}</T><T mute>{Math.round(p.kcal / r.servings)} kcal / portion</T></View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              <Chip label="+ 1 portion" onPress={() => addRecipe(r, 1)} /><Chip label="+ 2 portions" onPress={() => addRecipe(r, 2)} />
              <Chip label="Supprimer" onPress={() => setRecipes((x) => x.filter((y) => y.id !== r.id))} />
            </View>
          </View>); })}
      </Card>
      <Card><H>Favoris</H>
        {favorites.map((f) => (
          <View key={f.id} style={s.row}><T>{f.name}</T>
            <View style={{ flexDirection: 'row' }}><Chip label="Ajouter" onPress={() => addFav(f.id)} /><Chip label="x" onPress={() => setFavorites((p) => p.filter((y) => y.id !== f.id))} /></View></View>))}
        <Btn ghost title="Enregistrer les repas du jour en favori" onPress={favFromToday} />
      </Card>
      <Card><H>Nouvelle recette</H>
        <Input placeholder="Nom (ex. Bowl poulet riz)" value={name} onChangeText={setName} />
        <Input placeholder="Nombre de portions" keyboardType="numeric" value={servings} onChangeText={setServings} />
        <Input placeholder="Chercher un ingrédient" value={q} onChangeText={setQ} />
        <Input placeholder="Quantité (g)" keyboardType="numeric" value={g} onChangeText={setG} />
        {hits.map((f) => (<Pressable key={f.id} style={s.row} onPress={() => { setIngs((p) => [...p, { foodId: f.id, name: f.name, grams: +g || 100 }]); setQ(''); }}><T>{f.name}</T><T color={c.accentSoft}>+ {g} g</T></Pressable>))}
        {ings.map((i, k) => (<View key={k} style={s.row}><T mute>{i.name} · {i.grams} g</T></View>))}
        <Btn title="Enregistrer la recette" onPress={save} />
      </Card>
    </ScrollView>
  );
}
