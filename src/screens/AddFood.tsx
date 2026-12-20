import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView as RNScroll, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { CIQUAL_ATTRIBUTION } from '../data/ciqual';
import { FOODS } from '../data/foods';
import { loadFoodCache, rememberFoods, searchFoods } from '../lib/foodSearch';
import { entryFor, slotForHour, today } from '../lib/nutrition';
import { gramsOf, unitsFor, describeQty } from '../lib/portions';
import { estimateFood } from '../services/olos';
import { isOfflineError, isOnline } from '../services/net';
import { enqueueEstimate } from '../services/queue';
import { fetchByBarcode, searchOff } from '../services/openFoodFacts';
import { dictationAvailable, parseMeal, startDictation, stopDictation } from '../services/voice';
import { FoodThumb, NutriDot } from '../foodThumb';
import { hSuccess, hTap } from '../haptics';
import { useOrbActions } from '../orb/OrbContext';
import { useStore } from '../store';
import { Btn, Card, Chip, Input, T, c, font, s } from '../ui';
import { SerreBench } from '../serrePages';
import { Food, MealType } from '../types';

type Line = { key: string; food: Food; grams: number };
const defaultGrams = (f: Food) => { const u = unitsFor(f)[0]; return u ? gramsOf(1, u) : 100; };
const kcalOf = (l: Line) => Math.round((l.food.kcal * l.grams) / 100);

/** Ajout d'aliments en 5 à 10 s : fréquents, recherche (photo produit), dictée, et panier « Combo » validé d'un geste. */
export default function AddFood({ route, navigation }: any) {
  const { slots, meals, addMeal } = useStore();
  const { say, absorb } = useOrbActions();
  const [q, setQ] = useState('');
  const [meal, setMeal] = useState<MealType>(route?.params?.meal ?? slotForHour(slots));
  useEffect(() => { if (route?.params?.meal) setMeal(route.params.meal); }, [route?.params?.meal]);
  const [extra, setExtra] = useState<Food[]>([]);
  const [busy, setBusy] = useState(false);
  const [ver, setVer] = useState(0);
  const [basket, setBasket] = useState<Line[]>([]);
  const [rec, setRec] = useState(false);
  useEffect(() => { loadFoodCache().then(() => setVer((v) => v + 1)); return () => stopDictation(); }, []);

  // Aliments fréquents : les plus ajoutés (nom + quantité habituelle).
  const frequent = useMemo(() => {
    const by = new Map<string, { n: number; m: typeof meals[number] }>();
    meals.forEach((m) => { if (m.foodId) { const b = by.get(m.foodId); by.set(m.foodId, { n: (b?.n ?? 0) + 1, m }); } });
    return [...by.values()].sort((a, b) => b.n - a.n).slice(0, 10).map((x) => x.m);
  }, [meals]);

  const list = useMemo(() => {
    if (!q.trim()) return [];
    const loc = searchFoods(q, 40); const ids = new Set(loc.map((f) => f.id));
    return [...loc, ...extra.filter((f) => !ids.has(f.id))];
  }, [q, extra, ver]);

  // Recherche en ligne automatique (Open Food Facts), en parallèle de la base locale.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 3 || /^\d{8,14}$/.test(term)) { setExtra([]); return; }
    const t = setTimeout(async () => {
      setBusy(true);
      try { const r = await searchOff(term, 20); if (r.length) { rememberFoods(r); setExtra(r); } } catch {} finally { setBusy(false); }
    }, 450);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    const term = q.trim();
    if (!/^\d{8,14}$/.test(term)) return;
    fetchByBarcode(term).then((f) => { if (f) { rememberFoods([f]); setExtra([f]); } }).catch(() => {});
  }, [q]);

  const push = (food: Food, grams?: number) => { hTap(); setBasket((b) => [...b, { key: `${food.id}-${Date.now()}-${b.length}`, food, grams: grams ?? defaultGrams(food) }]); };
  const setG = (key: string, d: number) => setBasket((b) => b.map((l) => (l.key === key ? { ...l, grams: Math.max(5, l.grams + d) } : l)));
  const del = (key: string) => setBasket((b) => b.filter((l) => l.key !== key));
  const total = basket.reduce((a, l) => a + kcalOf(l), 0);

  const validate = () => {
    basket.forEach((l) => addMeal(entryFor(l.food, l.grams, meal, today())));
    hSuccess(); absorb(); say(basket.length > 1 ? 'Combo noté.' : `${basket[0].food.name} noté.`, 'ok');
    setBasket([]); navigation.goBack();
  };
  const addFrequent = (m: typeof meals[number]) => { const f = [...FOODS, ...searchFoods(m.name, 1)].find((x) => x.id === m.foodId) ?? searchFoods(m.name, 1)[0]; if (f) push(f, m.grams); };

  // Combo : phrase libre (texte ou voix) découpée en aliments, ajoutée au panier.
  const combo = async (text = q) => {
    if (!text.trim()) return; setBusy(true);
    try {
      const items = await parseMeal(text); const ok = items.filter((i) => i.food);
      if (!ok.length) Alert.alert('Combo', 'Je n\'ai reconnu aucun aliment. Essaie « tartine de pain et tarama ».');
      else { setBasket((b) => [...b, ...ok.map((i, k) => ({ key: `c-${Date.now()}-${k}`, food: i.food as Food, grams: i.grams }))]); setQ(''); hSuccess(); }
    } catch (e: any) { Alert.alert('Combo impossible', e?.message ?? 'Réessaie.'); } finally { setBusy(false); }
  };
  const micRef = useRef(''); 
  const mic = async () => {
    hTap(); if (rec) { stopDictation(); setRec(false); return; }
    const ok = await startDictation((t) => { micRef.current = t; setQ(t); }, () => { setRec(false); if (micRef.current.trim()) combo(micRef.current); });
    if (ok) setRec(true); else Alert.alert('Dictée indisponible', 'Utilise le micro du clavier, puis « Combo ».');
  };
  const askOlos = async () => {
    if (!isOnline()) { await enqueueEstimate(q.trim()); say('Pas de réseau : je l’estimerai au retour et il apparaîtra dans ta recherche.', 'tap'); Alert.alert('Gardé pour plus tard', `« ${q.trim()} » sera estimé par Olos dès que le réseau revient. En attendant, ajoute un aliment proche ou saisis-le à la main.`); return; }
    setBusy(true);
    try { const f = await estimateFood(q.trim()); await rememberFoods([f]); setExtra([f]); push(f); say('Valeurs estimées : vérifie-les.', 'warn'); }
    catch (e: any) { if (isOfflineError(e)) { await enqueueEstimate(q.trim()); Alert.alert('Gardé pour plus tard', 'Le réseau a lâché : Olos estimera cet aliment au retour du réseau.'); } else Alert.alert('Estimation impossible', e?.message ?? 'Réessaie.'); } finally { setBusy(false); }
  };

  const Row = ({ f, i }: { f: Food; i: number }) => (
    <Pressable onPress={() => navigation.navigate('Portion', { food: f, meal })} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 10, marginBottom: 8 }}>
      <FoodThumb food={f} size={60} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><T bold>{f.name}</T><NutriDot grade={f.nutri} /></View>
        <T mute size={12}>{f.source === 'off' ? 'Produit' : f.source === 'ciqual' ? 'Aliment de base' : 'Estimé'} · {f.kcal} kcal/100 g</T>
        <T mute size={12}>P {Math.round(f.protein)} · G {Math.round(f.carbs)} · L {Math.round(f.fat)}</T>
      </View>
      <Pressable onPress={() => push(f)} hitSlop={8} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(155,123,255,0.14)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.55)', alignItems: 'center', justifyContent: 'center' }}><T bold color={c.accentSoft}>+</T></Pressable>
    </Pressable>);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: basket.length ? 260 : 120 }} keyboardShouldPersistTaps="handled">
        <SerreBench band={170} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -26 }}>
          <View style={{ flex: 1 }}><Input placeholder="Un aliment, une marque, un code-barres…" value={q} onChangeText={setQ} returnKeyType="search" /></View>
          {dictationAvailable() && <Pressable onPress={mic} style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: rec ? c.accent : 'rgba(155,123,255,0.16)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.5)' }}><T bold color={rec ? c.ink : c.accentSoft}>{rec ? '■' : 'Mic'}</T></Pressable>}
        </View>
        <RNScroll horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 10 }}>
          {slots.map((m) => <Chip key={m.id} label={m.name} on={meal === m.id} onPress={() => setMeal(m.id)} />)}
        </RNScroll>
        {q.trim().length > 2 && <Btn title="Combo : découper cette phrase en aliments" onPress={() => combo()} ghost small />}
        {busy && <T mute size={12}>Recherche…</T>}

        {!q.trim() && frequent.length > 0 && (<>
          <T mute size={12}>FRÉQUENTS</T>
          <RNScroll horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
            {frequent.map((m) => { const f = searchFoods(m.name, 1)[0]; return (
              <Pressable key={m.id} onPress={() => addFrequent(m)} style={{ width: 92, alignItems: 'center', marginRight: 10 }}>
                <FoodThumb food={f ?? { name: m.name }} size={64} /><T size={11} mute>{m.name.length > 22 ? m.name.slice(0, 21) + '…' : m.name}</T><T size={11}>{m.grams} g</T>
              </Pressable>); })}
          </RNScroll></>)}
        {!q.trim() && <><T mute size={12}>COURANTS</T>{FOODS.slice(0, 12).map((f) => <Row key={f.id} f={f} i={0} />)}</>}
        {list.map((f, i) => <Row key={f.id} f={f} i={i} />)}
        {q.trim().length > 1 && !busy && list.length < 5 && (
          <Card><T>Introuvable ? Scanne le produit ou laisse Olos estimer « {q.trim()} ».</T>
            <Btn title="Scanner un code-barres" onPress={() => navigation.navigate('Scan')} ghost />
            <Btn title="Estimer avec Olos" onPress={askOlos} /></Card>)}
        <View style={{ padding: 16 }}><T mute size={11}>{CIQUAL_ATTRIBUTION} Produits et photos : Open Food Facts (ODbL).</T></View>
      </ScrollView>

      {basket.length > 0 && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,12,13,0.97)', borderTopWidth: 2, borderColor: '#5E5A70', padding: 14, paddingBottom: 24, maxHeight: 330 }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginBottom: 8 }}><View style={{ height: 4, width: `${Math.min(100, (total / 900) * 100)}%`, backgroundColor: c.accentSoft }} /></View>
          <T bold>Panier · {basket.length} aliment{basket.length > 1 ? 's' : ''} · {total} kcal</T>
          <RNScroll style={{ marginVertical: 6 }}>
            {basket.map((l) => (
              <View key={l.key} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
                <FoodThumb food={l.food} size={34} />
                <View style={{ flex: 1, marginLeft: 8 }}><T size={13}>{l.food.name}</T><T mute size={11}>{l.grams} g · {kcalOf(l)} kcal</T></View>
                <Pressable onPress={() => setG(l.key, -(l.grams > 100 ? 10 : 5))} hitSlop={6} style={{ padding: 8 }}><T bold>−</T></Pressable>
                <Pressable onPress={() => setG(l.key, l.grams >= 100 ? 10 : 5)} hitSlop={6} style={{ padding: 8 }}><T bold>+</T></Pressable>
                <Pressable onPress={() => del(l.key)} hitSlop={6} style={{ padding: 8 }}><T mute>✕</T></Pressable>
              </View>))}
          </RNScroll>
          <Btn title={`Ajouter tout au ${slots.find((m) => m.id === meal)?.name?.toLowerCase() ?? 'repas'}`} onPress={validate} />
        </View>)}
    </View>
  );
}
