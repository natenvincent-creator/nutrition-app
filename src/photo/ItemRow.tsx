import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AnalyzedItem } from '../services/vision';
import { FoodBadge } from '../foodIcons';
import { Icon } from '../icons';
import { hTap, hTick } from '../haptics';
import { scale } from '../lib/nutrition';
import { describeQty, gramsOf, qtyFromGrams, unitStep, unitsFor } from '../lib/portions';
import { searchFoods } from '../lib/foodSearch';
import { c, font } from '../ui';
import { Food } from '../types';

const Round = ({ label, label2, onPress }: { label: string; label2: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label2} hitSlop={6} onPress={() => { hTick(); onPress(); }}
    style={({ pressed }) => [st.round, pressed && { backgroundColor: 'rgba(155,123,255,0.4)' }]}>
    <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 22, lineHeight: 26 }}>{label}</Text>
  </Pressable>);

/** Une ligne par aliment de la photo : quantité en unités naturelles avec − / +, sans changer d'écran. Un aliment introuvable propose directement les bons candidats. */
export function ItemRow({ item, highlight, onGrams, onFood, onRemove, onExact }: {
  item: AnalyzedItem; highlight?: boolean; onGrams: (g: number) => void; onFood: (f: Food) => void; onRemove: () => void; onExact: () => void;
}) {
  const f = item.food;
  if (!f) {
    const cands = searchFoods(item.name, 4);
    return (
      <View style={[st.row, st.doubt, { flexDirection: 'column', alignItems: 'stretch', gap: 10 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <FoodBadge name={item.name} size={32} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={st.name}>{item.name}</Text>
            <Text style={st.sub}>Olos hésite. Touche le bon aliment.</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Retirer" hitSlop={10} onPress={() => { hTap(); onRemove(); }}><Icon name="close" size={18} color={c.mute} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {cands.map((x) => (
            <Pressable key={x.id} accessibilityRole="button" onPress={() => { hTap(); onFood(x); }} style={st.cand}>
              <Text numberOfLines={1} style={{ color: c.text, fontFamily: font.medium, fontSize: 13 }}>{x.name}</Text>
            </Pressable>))}
          {!cands.length && <Text style={st.sub}>Aucun résultat : corrige en une phrase ci-dessous.</Text>}
        </View>
      </View>);
  }
  const un = unitsFor(f)[0], step = unitStep(un), qty = qtyFromGrams(item.grams, un);
  const approx = Math.abs(qty * un.grams - item.grams) > item.grams * 0.06;
  const set = (q: number) => onGrams(gramsOf(Math.max(step, q), un));
  const kcal = Math.round(scale(f, item.grams).kcal);
  return (
    <View style={[st.row, highlight && { borderColor: c.accentSoft }]}>
      <FoodBadge name={item.name} size={32} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={st.name}>{item.name}</Text>
        <Text numberOfLines={1} style={st.sub}>{kcal} kcal, {Math.round(item.grams)} g</Text>
      </View>
      <Round label="−" label2="Moins" onPress={() => set(qty - step)} />
      <Pressable accessibilityRole="button" accessibilityLabel="Quantité exacte" onPress={() => { hTap(); onExact(); }} style={{ minWidth: 74, alignItems: 'center' }}>
        <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 13.5 }}>{approx ? '≈ ' : ''}{describeQty(qty, un)}</Text>
      </Pressable>
      <Round label="+" label2="Plus" onPress={() => set(qty + step)} />
    </View>);
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: '#17141F' },
  doubt: { borderColor: 'rgba(233,184,114,0.55)', backgroundColor: '#241C10' },
  name: { color: c.text, fontFamily: font.semi, fontSize: 13.5 },
  sub: { color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 1 },
  round: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.accent, backgroundColor: 'rgba(155,123,255,0.15)' },
  cand: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: 'rgba(9,8,12,0.6)', maxWidth: '100%' },
});
