import { Button, EmptyState, alert } from '../kit';
import { Icon } from '../icons';
import { IconBtn, Stepper } from '../sport/kit';
import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { FOODS } from '../data/foods';
import { CHAIN_FOODS } from '../data/chains';
import { allFoods, searchFoods } from '../lib/foodSearch';
import { entryFor, matchFood, scale, slotForHour, sum, today } from '../lib/nutrition';
import { uid, useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { hSuccess, hTap } from '../haptics';
import { Btn, Card, Chip, H, Input, T, c, s } from '../ui';
import { Food, Recipe } from '../types';

const ALL = { find: (id: string) => allFoods().find((f) => f.id === id), search: (q: string) => searchFoods(q, 5) };
const find = (id: string): Food | undefined => ALL.find(id);

const ask = (name: string, go: () => void) => alert(`Supprimer « ${name} » ?`, 'Les repas déjà notés restent dans ton journal.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: go }]);

/** Recettes (ingrédients + portions) et repas favoris : ajout au journal en 1 touche. */
export default function Recettes() {
  const { recipes, setRecipes, favorites, setFavorites, addMeal, slots, meals } = useStore();
  const { say, absorb } = useOrbActions();
  const [name, setName] = useState(''), [servings, setServings] = useState(2), [q, setQ] = useState('');
  const [ings, setIngs] = useState<Recipe['ingredients']>([]);
  const hits = q.length > 1 ? ALL.search(q) : [];
  const per = (r: Recipe) => sum(r.ingredients.map((i) => { const f = find(i.foodId); return f ? scale(f, i.grams) : { kcal: 0, protein: 0, carbs: 0, fat: 0 }; }));
  const addRecipe = (r: Recipe, portions = 1) => {
    const meal = slotForHour(slots);
    r.ingredients.forEach((i) => { const f = find(i.foodId); if (f) addMeal(entryFor(f, Math.round((i.grams / r.servings) * portions), meal)); });
    hSuccess(); absorb(); say(`${r.name} ajoutée.`, 'ok');
  };
  const save = () => { if (!name.trim() || !ings.length) return; setRecipes((p) => [...p, { id: uid(), name: name.trim(), servings, ingredients: ings }]); setName(''); setIngs([]); setServings(2); hSuccess(); say('Recette enregistrée.', 'ok'); };
  const favFromToday = () => {
    const items = meals.filter((m) => m.date === today()).map((m) => ({ foodId: m.foodId, name: m.name, grams: m.grams }));
    if (!items.length) { say("Rien de noté aujourd'hui pour l'instant.", 'ok'); return; }
    hSuccess(); say('Journée enregistrée dans tes favoris.', 'ok');
    setFavorites((p) => [...p, { id: uid(), name: `Repas du ${new Date().toLocaleDateString('fr-FR')}`, items }]);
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
              <IconBtn name="trash" size={34} onPress={() => ask(r.name, () => setRecipes((x) => x.filter((y) => y.id !== r.id)))} />
            </View>
          </View>); })}
      </Card>
      <Card><H>Favoris</H>
        {favorites.map((f) => (
          <View key={f.id} style={s.row}><T>{f.name}</T>
            <View style={{ flexDirection: 'row' }}><Chip label="Ajouter" onPress={() => addFav(f.id)} /><IconBtn name="trash" size={34} onPress={() => ask(f.name, () => setFavorites((p) => p.filter((y) => y.id !== f.id)))} /></View></View>))}
        <Btn ghost title="Enregistrer les repas du jour en favori" onPress={favFromToday} />
      </Card>
      <Card><H>Nouvelle recette</H>
        <Input placeholder="Nom (ex. Bowl poulet riz)" value={name} onChangeText={setName} />
        <Input placeholder="Ajouter un ingrédient" value={q} onChangeText={setQ} />
        {hits.map((f) => (<Pressable key={f.id} accessibilityRole="button" style={[s.row, { minHeight: 44 }]} onPress={() => { hTap(); setIngs((p) => [...p, { foodId: f.id, name: f.name, grams: 100 }]); setQ(''); }}><T>{f.name}</T><Icon name="plus" size={18} color={c.accentSoft} /></Pressable>))}
        {ings.map((i, k) => (
          <View key={`${i.foodId}${k}`} style={{ marginTop: 10 }}>
            <View style={s.row}><View style={{ flex: 1 }}><T>{i.name}</T></View><IconBtn name="trash" size={34} onPress={() => setIngs((p) => p.filter((_, j) => j !== k))} /></View>
            <View style={{ flexDirection: 'row' }}><Stepper value={i.grams} step={i.grams < 50 ? 5 : 10} min={5} max={3000} format={(v) => `${v} g`} onChange={(v) => setIngs((p) => p.map((x, j) => (j === k ? { ...x, grams: v } : x)))} /></View>
          </View>))}
        {ings.length ? <View style={{ flexDirection: 'row', marginVertical: 14 }}><Stepper label="Nombre de portions" value={servings} min={1} max={20} onChange={setServings} /></View> : null}
        {ings.length ? <T bold>{Math.round(per({ ingredients: ings } as Recipe).kcal / servings)} kcal et {Math.round(per({ ingredients: ings } as Recipe).protein / servings)} g de protéines par portion</T> : null}
        <Button title="Enregistrer la recette" disabled={!name.trim() || !ings.length} onPress={save} style={{ marginTop: 12 }} />
      </Card>
    </ScrollView>
  );
}
