import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore } from '../store';
import { PortionStepper } from '../PortionStepper';
import { Btn, Card, Chip, H, T, c, s } from '../ui';
import { entryFor, scale, slotForHour } from '../lib/nutrition';
import { QUICK, foodById, gramsOf, specFor, unitsFor } from '../lib/portions';
import { hSuccess } from '../haptics';
import { Food } from '../types';

/** Saisie rapide : questions de précision (type, taille) puis nombre d'unités ; calories en direct. Params : { specId } ou { food } (+ meal). */
export default function QuickPortion({ route, navigation }: any) {
  const { addMeal, slots } = useStore();
  const p = route?.params ?? {};
  const spec = p.specId ? QUICK.find((x) => x.id === p.specId) : p.food ? specFor(p.food.id) : undefined;
  const [answers, setAnswers] = useState<number[]>(() => (spec?.questions ?? []).map((q) => q.defaultIndex ?? 0));
  const picked = (spec?.questions ?? []).map((q, i) => q.options[answers[i]]);
  const foodId = [...picked].reverse().find((o) => o?.foodId)?.foodId ?? spec?.foodId;
  const food: Food | undefined = spec ? foodById(foodId!) : p.food;
  const unitGrams = [...picked].reverse().find((o) => o?.unitGrams)?.unitGrams;
  const [grams, setGrams] = useState<number>(() => {
    if (!food) return 100;
    const u0 = unitsFor(food)[0];
    return gramsOf(spec?.defaultQty ?? u0.dq ?? 1, { ...u0, grams: unitGrams ?? u0.grams });
  });
  const meal = p.meal ?? slotForHour(slots);
  const m = useMemo(() => (food ? scale(food, grams) : null), [food, grams]);
  if (!food) return <View style={s.screen}><T mute>Aliment introuvable.</T></View>;
  // Quand une réponse change l'aliment ou la taille, on recalcule la quantité en gardant le même nombre d'unités.
  const answer = (qi: number, oi: number) => {
    const next = answers.map((a, i) => (i === qi ? oi : a));
    const opts = (spec?.questions ?? []).map((q, i) => q.options[next[i]]);
    const nf = foodById([...opts].reverse().find((o) => o?.foodId)?.foodId ?? spec!.foodId) ?? food;
    const ng = [...opts].reverse().find((o) => o?.unitGrams)?.unitGrams;
    const oldU = unitsFor(food)[0], newU = unitsFor(nf)[0];
    const qty = grams / (unitGrams ?? oldU.grams);
    setAnswers(next); setGrams(Math.round(qty * (ng ?? newU.grams)));
  };
  const add = () => { addMeal(entryFor(food, grams, meal)); hSuccess(); navigation.navigate('Journal'); };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 140 }}>
      <Card>
        <H>{spec?.name ?? food.name}</H>
        {spec?.questions?.map((q, qi) => (
          <View key={q.id} style={{ marginTop: 6 }}>
            <T mute>{q.title}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
              {q.options.map((o, oi) => <Chip key={o.label} label={o.label} on={answers[qi] === oi} onPress={() => answer(qi, oi)} />)}
            </View>
          </View>))}
      </Card>
      <Card glow>
        <T mute>Combien ?</T>
        <PortionStepper key={food.id} food={food} grams={grams} onChange={setGrams} unitGrams={unitGrams} />
      </Card>
      {m && <Card><T bold size={18}>{Math.round(m.kcal)} kcal</T><T mute>P {Math.round(m.protein)} g · G {Math.round(m.carbs)} g · L {Math.round(m.fat)} g</T><T mute size={12}>{food.name} · valeurs moyennes</T></Card>}
      <Btn title="Ajouter au journal" onPress={add} />
    </ScrollView>
  );
}
