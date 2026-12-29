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
import { OlosArt } from '../orb/OlosArt';
import { useOrbActions } from '../orb/OrbContext';
import { afterLine, overLine, overshootFor, gramsToFit } from '../lib/overshoot';
import { Text, Pressable } from 'react-native';
import { font } from '../ui';
import { FoodThumb, NutriDot } from '../foodThumb';
import { useDay } from '../lib/day';
import { EchangeMalin } from '../Gadgets';
import { smartSwap } from '../lib/swap';
import { allFoods } from '../lib/foodSearch';

/** Saisie rapide : questions de précision (type, taille) puis nombre d'unités ; calories en direct. Params : { specId } ou { food } (+ meal). */
export default function QuickPortion({ route, navigation }: any) {
  const { addMeal, slots } = useStore();
  const { target, eaten } = useDay();
  const { say } = useOrbActions();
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
  const ov = useMemo(() => (m ? overshootFor(eaten, m, target) : null), [m, eaten, target]);
  const lighter = ov && food ? gramsToFit(grams, (food.fat || 0) / 100, ov, 10) : null;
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
  const add = () => { addMeal(entryFor(food, grams, meal, p.date ?? today())); hSuccess(); navigation.navigate('Journal', ov ? { shake: { id: meal, n: Date.now() } } : undefined); if (ov) setTimeout(() => say(afterLine(ov, Math.round(grams)), 'warn'), 700); };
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
          { label: 'Lipides', value: m.fat, target: target.fat, unit: 'g', color: '#8FD9B6', warn: !!ov },
        ]} />
        {ov && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14, padding: 12, borderRadius: 18, borderTopLeftRadius: 6, backgroundColor: 'rgba(24,18,20,0.92)', borderWidth: 1, borderColor: 'rgba(248,113,113,0.35)' }}>
            <View style={{ marginTop: -6 }}><OlosArt size={72} mood="late" /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 }}>{overLine(ov, Math.round(grams))}</Text>
              <Text style={{ color: '#F5A3A3', fontFamily: font.num, fontSize: 12, marginTop: 4 }}>Lipides du jour : {Math.round(ov.after)} sur {Math.round(ov.target)} g</Text>
              {lighter != null && <Pressable onPress={() => setGrams(lighter)} style={{ alignSelf: 'flex-start', marginTop: 8, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(201,184,255,0.5)' }}><Text style={{ color: '#E3DAFF', fontFamily: font.medium, fontSize: 12.5 }}>Réduire à {lighter} g</Text></Pressable>}
            </View>
          </View>)}
      </>)}
      <Btn title="Ajouter au journal" onPress={add} />
    </ScrollView>
  );
}
