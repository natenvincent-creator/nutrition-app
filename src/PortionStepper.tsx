import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Food } from './types';
import { Chip, T, c } from './ui';
import { GramSlider } from './GramSlider';
import { hTick } from './haptics';
import { describeQty, gramsOf, marksFor, qtyFromGrams, qtyUnit, unitStep, unitsFor } from './lib/portions';

const Round = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable onPress={() => { hTick(); onPress(); }} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.accent, backgroundColor: 'rgba(155,123,255,0.15)' }}>
    <T bold size={22}>{label}</T></Pressable>);

/** Quantité en unités naturelles (tranches, œufs, bols…) avec − / +, unités alternatives et bascule vers les grammes. Partagé par la saisie manuelle et la correction après photo. */
export function PortionStepper({ food, grams, onChange, unitGrams }: { food: Pick<Food, 'id' | 'portions' | 'name' | 'liquid'>; grams: number; onChange: (g: number) => void; unitGrams?: number }) {
  const units = unitsFor(food).map((x, i) => (i === 0 && unitGrams ? { ...x, grams: unitGrams } : x));
  const [ui, setUi] = useState(0);
  const [inG, setInG] = useState(false);
  const un = units[Math.min(ui, units.length - 1)];
  const st = unitStep(un);
  const qty = qtyFromGrams(grams, un);
  const approx = Math.abs(qty * un.grams - grams) > grams * 0.06;
  const set = (q: number) => onChange(gramsOf(Math.max(st, q), un));
  return (
    <View>
      {units.length > 1 && !inG && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
          {units.map((x, i) => <Chip key={x.label} label={x.label} on={i === ui} onPress={() => { setUi(i); onChange(gramsOf(qtyFromGrams(grams, x), x)); }} />)}
        </View>)}
      {!inG ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 6 }}>
          <Round label="−" onPress={() => set(qty - st)} />
          <View style={{ alignItems: 'center' }}>
            <T bold size={20}>{approx ? '≈ ' : ''}{describeQty(qty, un)}</T>
            <T mute size={12}>{Math.round(grams)} {qtyUnit(food)}</T>
          </View>
          <Round label="+" onPress={() => set(qty + st)} />
        </View>
      ) : (<View>
          <View style={{ alignItems: 'center' }}><T bold size={20}>{Math.round(grams)} {qtyUnit(food)}</T></View>
          <GramSlider value={grams} base={grams} onChange={onChange} unit={qtyUnit(food)} marks={marksFor(units, Math.max(...units.map((x) => x.grams), grams) * 1.6)} />
        </View>)}
      <View style={{ flexDirection: 'row' }}><Chip label={inG ? 'Revenir aux portions' : (qtyUnit(food) === 'ml' ? 'Préciser en ml' : 'Préciser en grammes')} onPress={() => setInG(!inG)} /></View>
    </View>);
}
