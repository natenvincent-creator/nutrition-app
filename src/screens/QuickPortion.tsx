import { PAGE_END } from '../lib/pageEnd';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore } from '../store';
import { PortionStepper } from '../PortionStepper';
import { Btn, Card, Chip, H, T, c, s } from '../ui';
import { entryFor, scale, slotForHour, today } from '../lib/nutrition';
import { QUICK, foodById, gramsOf, specFor, unitsFor } from '../lib/portions';
import { hSuccess } from '../haptics';
import { Food } from '../types';
import { SerreSpecimen } from '../serrePages';
import { VialRack } from '../serreHome';
import { FoodThumb, NutriDot } from '../foodThumb';
import { useDay } from '../lib/day';
import { EchangeMalin } from '../Gadgets';
import { smartSwap } from '../lib/swap';
import { allFoods } from '../lib/foodSearch';

/** Saisie rapide : questions de précision (type, taille) puis nombre d'unités ; calories en direct. Params : { specId } ou { food } (+ meal). */
export default function QuickPortion({ route, navigation }: any) {
  const { addMeal, slots } = useStore();
  const { target } = useDay();
  const p = route?.params ?? {};
  const spec = p.specId ? QUICK.find((x) => x.id === p.specId) : p.food ? specFor(p.food.id) : undefined;
  const [answers, setAnswers] = useState<number[]>(() => (spec?.questions ?? []).map((q) => q.defaultIndex ?? 0));
  const picked = (spec?.questions ?? []).map((q, i) => q.options[answers[i]]);
  const foodId = [...picked].reverse().find((o) => o?.foodId)?.foodId ?? spec?.foodId;
  const [over, setOver] = useState<Food | null>(null);
  const food: Food | undefined = over ?? (spec ? foodById(foodId!) : p.food);
  const unitGrams = [...picked].reverse().find((o) => o?.unitGrams)?.unitGrams;
  const [grams, setGrams] = useState<number>(() => {
    if (!food) return 100;
    const u0 = unitsFor(food)[0];
    return gramsOf(spec?.defaultQty ?? u0.dq ?? 1, { ...u0, grams: unitGrams ?? u0.grams });
  });
  const meal = p.meal ?? slotForHour(slots);
  const swap = useMemo(() => (food && !over ? smartSwap(food, grams, allFoods()) : null), [food?.id, !!over]);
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
  const add = () => { addMeal(entryFor(food, grams, meal, p.date ?? today())); hSuccess(); navigation.navigate('Journal'); };
  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }}>
      <SerreSpecimen label={spec?.name ?? food.name} sub={`${food.source === 'off' ? 'Produit' : 'Aliment de base'}, valeurs pour 100 g : ${food.kcal} kcal`}>
        <FoodThumb food={food} size={104} />
      </SerreSpecimen>
      {food.nutri && <View style={{ alignItems: 'center', marginBottom: 8 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><T mute size={12}>Nutri-Score</T><NutriDot grade={food.nutri} /></View></View>}
      {!!spec?.questions?.length && (
        <Card>
          {spec.questions.map((q, qi) => (
            <View key={q.id} style={{ marginTop: qi ? 8 : 0 }}>
              <T mute>{q.title}</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
                {q.options.map((o, oi) => <Chip key={o.label} label={o.label} on={answers[qi] === oi} onPress={() => answer(qi, oi)} />)}
              </View>
            </View>))}
        </Card>)}
      <Card glow>
        <T mute>Quantité</T>
        <PortionStepper key={food.id} food={food} grams={grams} onChange={setGrams} unitGrams={unitGrams} />
      </Card>
      {swap && <EchangeMalin key={swap.food.id} swap={swap} onReplace={() => { setOver(swap.food); setGrams(swap.grams); }} />}
      {m && (<>
        <View style={{ alignItems: 'center', marginVertical: 6 }}>
          <T bold size={26}>{Math.round(m.kcal)} kcal</T><T mute size={12}>{grams} g, part de ta journée : {Math.round((m.kcal / Math.max(1, target.kcal)) * 100)} %</T>
        </View>
        <VialRack items={[
          { label: 'Protéines', value: m.protein, target: target.protein, unit: 'g', color: '#B9A3FF' },
          { label: 'Glucides', value: m.carbs, target: target.carbs, unit: 'g', color: '#E9B872' },
          { label: 'Lipides', value: m.fat, target: target.fat, unit: 'g', color: '#8FD9B6' },
        ]} />
      </>)}
      <Btn title="Ajouter au journal" onPress={add} />
    </ScrollView>
  );
}
