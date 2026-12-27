import { PAGE_END } from '../lib/pageEnd';
import { Button, SectionTitle, alert } from '../kit';
import { Still } from '../still';
import { Icon } from '../icons';
import { IconBtn, Stepper } from '../sport/kit';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { FOODS } from '../data/foods';
import { CHAIN_FOODS } from '../data/chains';
import { allFoods, searchFoods } from '../lib/foodSearch';
import { entryFor, matchFood, scale, slotForHour, sum, today } from '../lib/nutrition';
import { uid, useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { hSuccess, hTap } from '../haptics';
import { Input, T, c, font, s } from '../ui';
import { Food, Recipe } from '../types';

const ALL = { find: (id: string) => allFoods().find((f) => f.id === id), search: (q: string) => searchFoods(q, 5) };
const find = (id: string): Food | undefined => ALL.find(id);

const ask = (name: string, go: () => void) => alert(`Supprimer « ${name} » ?`, 'Les repas déjà notés restent dans ton journal.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: go }]);

/** Recettes (ingrédients + portions) et repas favoris : ajout au journal en 1 touche. */
export default function Recettes() {
  const { recipes, setRecipes, favorites, setFavorites, addMeal, slots, meals } = useStore();
  const { say, absorb } = useOrbActions();
  const [name, setName] = useState(''), [servings, setServings] = useState(2), [make, setMake] = useState(false), [q, setQ] = useState('');
  const [ings, setIngs] = useState<Recipe['ingredients']>([]);
  const hits = q.length > 1 ? ALL.search(q) : [];
  const per = (r: Recipe) => sum(r.ingredients.map((i) => { const f = find(i.foodId); return f ? scale(f, i.grams) : { kcal: 0, protein: 0, carbs: 0, fat: 0 }; }));
  const addRecipe = (r: Recipe, portions = 1) => {
    const meal = slotForHour(slots);
    r.ingredients.forEach((i) => { const f = find(i.foodId); if (f) addMeal(entryFor(f, Math.round((i.grams / r.servings) * portions), meal)); });
    hSuccess(); absorb(); say(`${r.name} ajoutée.`, 'ok');
  };
  const save = () => { if (!name.trim() || !ings.length) return; setRecipes((p) => [...p, { id: uid(), name: name.trim(), servings, ingredients: ings }]); setName(''); setIngs([]); setServings(2); setMake(false); hSuccess(); say('Recette enregistrée.', 'ok'); };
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
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }} keyboardShouldPersistTaps="handled">
      <View style={{ marginHorizontal: -16, marginBottom: 18 }}><Still kind="book" /></View>
      {!recipes.length && !favorites.length && !make ? <>
        <Text accessibilityRole="header" style={st.h}>Tes plats, en un geste</Text>
        <T mute>Enregistre ce que tu cuisines souvent. La prochaine fois, une portion se note d'un seul appui.</T>
      </> : null}
      {recipes.length ? <SectionTitle title="Mes recettes" /> : null}
      {recipes.map((r) => { const p = per(r); return (
        <View key={r.id} style={st.row}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer ${r.name}`} hitSlop={8} onPress={() => ask(r.name, () => setRecipes((x) => x.filter((y) => y.id !== r.id)))}><Icon name="trash" size={18} color={c.mute} /></Pressable>
          <View style={{ flex: 1 }}><Text style={st.n}>{r.name}</Text><T mute size={13}>{Math.round(p.kcal / r.servings)} kcal et {Math.round(p.protein / r.servings)} g de protéines par portion</T></View>
          <Button variant="secondary" title="Ajouter" onPress={() => alert(r.name, 'Combien de portions as-tu mangées ?', [{ text: 'Une portion', onPress: () => addRecipe(r, 1) }, { text: 'Deux portions', onPress: () => addRecipe(r, 2) }, { text: 'Annuler', style: 'cancel' }])} />
        </View>); })}
      {favorites.length ? <SectionTitle title="Journées favorites" /> : null}
      {favorites.map((f) => (
        <View key={f.id} style={st.row}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer ${f.name}`} hitSlop={8} onPress={() => ask(f.name, () => setFavorites((p) => p.filter((y) => y.id !== f.id)))}><Icon name="trash" size={18} color={c.mute} /></Pressable>
          <View style={{ flex: 1 }}><Text style={st.n}>{f.name}</Text><T mute size={13}>{f.items.length} aliment{f.items.length > 1 ? 's' : ''}</T></View>
          <Button variant="secondary" title="Ajouter" onPress={() => addFav(f.id)} />
        </View>))}
      {make ? <>
        <SectionTitle title="Nouvelle recette" />
        <Input placeholder="Nom du plat" value={name} onChangeText={setName} />
        {ings.map((i, k) => (
          <View key={`${i.foodId}${k}`} style={{ marginTop: 14 }}>
            <View style={s.row}><View style={{ flex: 1 }}><Text style={st.n}>{i.name}</Text></View><IconBtn name="trash" size={34} label={`Retirer ${i.name}`} onPress={() => setIngs((p) => p.filter((_, j) => j !== k))} /></View>
            <View style={{ flexDirection: 'row' }}><Stepper value={i.grams} step={i.grams < 50 ? 5 : 10} min={5} max={3000} format={(v) => `${v} g`} onChange={(v) => setIngs((p) => p.map((x, j) => (j === k ? { ...x, grams: v } : x)))} /></View>
          </View>))}
        <View style={{ marginTop: 14 }}><Input placeholder={ings.length ? 'Ajouter un autre ingrédient' : 'Premier ingrédient'} value={q} onChangeText={setQ} /></View>
        {hits.map((f) => (<Pressable key={f.id} accessibilityRole="button" style={[s.row, { minHeight: 48 }]} onPress={() => { hTap(); setIngs((p) => [...p, { foodId: f.id, name: f.name, grams: 100 }]); setQ(''); }}><View style={{ flex: 1 }}><T>{f.name}</T></View><Icon name="plus" size={18} color={c.accentSoft} /></Pressable>))}
        {ings.length ? <View style={{ flexDirection: 'row', marginVertical: 14 }}><Stepper label="Nombre de portions" value={servings} min={1} max={20} onChange={setServings} /></View> : null}
        {ings.length ? <T bold>{Math.round(per({ ingredients: ings } as Recipe).kcal / servings)} kcal et {Math.round(per({ ingredients: ings } as Recipe).protein / servings)} g de protéines par portion</T> : null}
        <Button title="Enregistrer la recette" disabled={!name.trim() || !ings.length} onPress={save} style={{ marginTop: 14 }} />
        <Button variant="plain" title="Annuler" onPress={() => { setMake(false); setName(''); setIngs([]); setQ(''); }} />
      </> : <View style={{ gap: 8, marginTop: 20 }}>
        <Button icon="plus" title="Nouvelle recette" onPress={() => setMake(true)} />
        <Button variant="plain" title="Garder ma journée d'aujourd'hui" onPress={favFromToday} />
      </View>}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  h: { color: c.text, fontFamily: font.display, fontSize: 25, lineHeight: 32 },
  n: { color: c.text, fontFamily: font.semi, fontSize: 15.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
});
