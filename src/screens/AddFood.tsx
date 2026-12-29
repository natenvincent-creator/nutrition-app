import { PAGE_END } from '../lib/pageEnd';
import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {Keyboard, Pressable, ScrollView as RNScroll, Text, View} from 'react-native';
import { KScroll as ScrollView, useKeyboardOpen } from '../keyboard';
import { CIQUAL_ATTRIBUTION } from '../data/ciqual';
import { FOODS } from '../data/foods';
import { allFoods, isDryDrink, loadFoodCache, matchesQuery, rememberFoods, searchFoods, splitCommon } from '../lib/foodSearch';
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
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { SerreBench } from '../serrePages';
import { Icon } from '../icons';
import { FoodBadge } from '../foodIcons';
import { PLATS, platFor } from '../data/plats';
import { describePlat, fromTemplate, PlatResult } from '../services/plat';
import { loadPlats, MonPlat, savePlat } from '../lib/mesPlats';
import { resolveFood } from '../services/vision';
import { takePlat } from '../lib/platHandoff';
import { Food, MealType } from '../types';
import { alert, SkeletonRows } from '../kit';

type Line = { key: string; food: Food; grams: number; unit?: { label: string; plural: string; grams: number } };
const defaultGrams = (f: Food) => { const u = unitsFor(f)[0]; return u ? gramsOf(u.dq ?? 1, u) : 100; };
const kcalOf = (l: Line) => Math.round((l.food.kcal * l.grams) / 100);

/** « 2 œufs », « 200 g de riz », « skyr » -> aliment + grammes, sans IA (gratuit et instantané). null si un segment n'est pas reconnu. */
type PL = { key: string; food: Food; grams: number; alts: Food[] };
function parseLocal(text: string): PL[] | null {
  const segs = text.split(/,|;|\+|\bet\b|\bavec\b|\bplus\b/i).map((x) => x.trim()).filter(Boolean);
  if (!segs.length) return null;
  const out: PL[] = [];
  for (const [i, seg] of segs.entries()) {
    const m = seg.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)?\s*(?:de |d'|du |des )?(.*)$/i);
    const name = (m ? m[3] : seg).trim() || seg;
    const hits = searchFoods(name, 6);
    if (!hits.length) return null;
    const food = hits[0];
    let grams = defaultGrams(food);
    if (m) {
      const n = parseFloat(m[1].replace(',', '.')), unit = (m[2] ?? '').toLowerCase();
      if (unit === 'g' || unit === 'ml') grams = n; else if (unit === 'kg' || unit === 'l') grams = n * 1000; else if (unit === 'cl') grams = n * 10;
      else { const u = unitsFor(food)[0]; grams = u ? Math.round(n * u.grams) : n * 100; }
    }
    out.push({ key: `p${Date.now()}-${i}`, food, grams: Math.round(grams), alts: hits.slice(1) });
  }
  return out;
}


/** Ajout d'aliments en 5 à 10 s : fréquents, recherche (photo produit), dictée, et panier « Combo » validé d'un geste. */
/** La coupelle de verre sous la lampe d'Olos : chaque aliment ajouté y tombe en goutte de lumière, le niveau de sève monte avec les calories. */
function Dish({ basket, total, drop }: { basket: { key: string; food: Food }[]; total: number; drop: number }) {
  const fall = useSharedValue(1);
  useEffect(() => { if (drop > 0) { fall.value = 0; fall.value = withSequence(withTiming(1, { duration: 380, easing: Easing.in(Easing.quad) })); } }, [drop]);
  const dropSt = useAnimatedStyle(() => ({ opacity: fall.value >= 1 ? 0 : 1, transform: [{ translateY: -80 + 80 * fall.value }, { scale: 1 - 0.4 * fall.value }] }));
  const sap = Math.min(1, total / 900);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 4, alignItems: 'center' }}>
      <Animated.View style={[{ position: 'absolute', bottom: 44, width: 10, height: 14, borderRadius: 6, backgroundColor: '#E6DCFF', shadowColor: '#9B7BFF', shadowOpacity: 1, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } }, dropSt]} />
      <View style={{ width: 230, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: 'rgba(214,208,232,0.55)', backgroundColor: 'rgba(10,12,13,0.82)', overflow: 'hidden', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
        <View style={{ position: 'absolute', left: 0, bottom: 0, height: 4, width: `${Math.max(4, sap * 100)}%`, backgroundColor: c.accentSoft, opacity: 0.85 }} />
        <View style={{ flexDirection: 'row', flex: 1 }}>
          {basket.slice(-4).map((b, i) => <View key={b.key} style={{ marginLeft: i ? -10 : 0 }}><FoodThumb food={b.food} size={28} /></View>)}
        </View>
        <Text style={{ color: c.text, fontFamily: font.numMedium, fontSize: 18 }}>{total}<Text style={{ fontSize: 11, color: c.mute }}> kcal</Text></Text>
      </View>
    </View>);
}

/** Ligne de résultat : ne se redessine que si l'aliment ou la densité change (pas à chaque lettre tapée). */
const FoodRow = React.memo(function FoodRow({ f, compact, onOpen, onAdd }: { f: Food; compact: boolean; onOpen: (f: Food) => void; onAdd: (f: Food) => void }) {
  return (
    <Pressable onPress={() => onOpen(f)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: compact ? 7 : 10, marginBottom: compact ? 6 : 8 }}>
      <FoodThumb food={f} size={compact ? 46 : 60} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><T bold>{f.name}</T><NutriDot grade={f.nutri} /></View>
        <T mute size={12}>{f.source === 'off' ? 'Produit' : f.source === 'ciqual' ? 'Aliment de base' : 'Estimé'}, {f.kcal} kcal/100 g</T>
        <T mute size={12}>Protéines {Math.round(f.protein)} g · Glucides {Math.round(f.carbs)} g · Lipides {Math.round(f.fat)} g</T>
      </View>
      <Pressable onPress={() => onAdd(f)} hitSlop={8} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(155,123,255,0.14)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.55)', alignItems: 'center', justifyContent: 'center' }}><T bold color={c.accentSoft}>+</T></Pressable>
    </Pressable>
  );
});

export default function AddFood({ route, navigation }: any) {
  const { slots, meals, addMeal } = useStore();
  const { say, absorb } = useOrbActions();
  const [q, setQ] = useState<string>(route?.params?.q ?? '');
  const [meal, setMeal] = useState<MealType>(route?.params?.meal ?? slotForHour(slots));
  useEffect(() => { if (route?.params?.meal) setMeal(route.params.meal); }, [route?.params?.meal]);
  const [extra, setExtra] = useState<Food[]>([]);
  const [busy, setBusy] = useState(false);
  const [man, setMan] = useState<null | { k: string; p: string; g: string; l: string }>(null);
  const [ver, setVer] = useState(0);
  const [basket, setBasket] = useState<Line[]>([]);
  const [rec, setRec] = useState(false);
  const [drop, setDrop] = useState(0);
  const [mine, setMine] = useState<MonPlat[]>([]);
  const [extras, setExtras] = useState<{ name: string; grams: number }[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveName, setSaveName] = useState('');
  useEffect(() => { loadPlats().then(setMine); }, []);
  useEffect(() => { loadFoodCache().then(() => setVer((v) => v + 1)); return () => stopDictation(); }, []);

  // Aliments fréquents : les plus ajoutés (nom + quantité habituelle).
  const frequent = useMemo(() => {
    const by = new Map<string, { n: number; m: typeof meals[number] }>();
    const atSlot = meals.filter((m) => m.meal === meal); const src = atSlot.length >= 3 ? atSlot : meals;
    src.forEach((m) => { if (m.foodId && !(isDryDrink(m.name) && m.grams >= 30)) { const b = by.get(m.foodId); by.set(m.foodId, { n: (b?.n ?? 0) + 1, m }); } });
    return [...by.values()].sort((a, b) => b.n - a.n).slice(0, 10).map((x) => x.m);
  }, [meals, meal]);

  // la liste suit la frappe sans la freiner : React la recalcule quand le clavier lui laisse le temps
  const dq = useDeferredValue(q);
  const kbOpen = useKeyboardOpen();
  // Dès qu'on tape ou que le clavier est là, les résultats passent avant la décoration : champ collé en haut, liste juste dessous.
  const compact = !!q.trim() || kbOpen;
  // Retrouve l'aliment d'une ligne du journal par son identifiant (y compris produits en ligne gardés sur le téléphone),
  // sinon le reconstruit depuis la ligne elle-même : un fréquent ne doit jamais rester muet.
  const foodOfMeal = (m: typeof meals[number]): Food | undefined => {
    const byId = m.foodId ? allFoods().find((x) => x.id === m.foodId) ?? FOODS.find((x) => x.id === m.foodId) : undefined;
    if (byId) return byId;
    if (!m.grams) return searchFoods(m.name, 1)[0];
    const k = 100 / m.grams;
    return { id: m.foodId ?? `j-${m.name}`, name: m.name, per100g: true, source: 'manual', kcal: Math.round(m.kcal * k), protein: +(m.protein * k).toFixed(1), carbs: +(m.carbs * k).toFixed(1), fat: +(m.fat * k).toFixed(1), micros: m.micros } as Food;
  };
  const frequentFoods = useMemo(() => frequent.map((m) => foodOfMeal(m)), [frequent, ver]);
  // tes aliments déjà notés qui correspondent à la frappe : proposés en premier, même si la recherche ne les remonte pas
  const habitual = useMemo(() => {
    if (!dq.trim()) return [] as Food[];
    const seen = new Set<string>(); const out: Food[] = [];
    for (const m of meals) { if (!m.foodId || seen.has(m.foodId) || !matchesQuery(dq, m.name)) continue; seen.add(m.foodId); const f = foodOfMeal(m); if (f) out.push(f); }
    return out;
  }, [dq, meals, ver]);
  const phrase = useMemo(() => { const t = q.trim(); if (t.length < 5 || !/,|\bet\b|\+|\bavec\b/i.test(t)) return null; const r = parseLocal(t); return r && r.length > 1 ? r : null; }, [q, ver]);
  const list = useMemo(() => {
    if (!dq.trim()) return [];
    const loc = searchFoods(dq, 200); const ids = new Set(loc.map((f) => f.id));
    const mine = habitual.filter((f) => !ids.has(f.id)); mine.forEach((f) => ids.add(f.id));
    return [...mine, ...loc, ...extra.filter((f) => !ids.has(f.id))];
  }, [dq, extra, ver, habitual]);
  // Peu de lignes d'abord : tes habitudes et les aliments du quotidien, le reste sur demande.
  const history = useMemo(() => { const h = new Map<string, number>(); meals.forEach((m) => { if (m.foodId) h.set(m.foodId, (h.get(m.foodId) ?? 0) + 1); }); return h; }, [meals]);
  const { top, rest } = useMemo(() => splitCommon(dq, list, history), [dq, list, history]);
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [q]);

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

  const push = (food: Food, grams?: number) => { hTap(); setQ(''); setDrop((d) => d + 1); setBasket((b) => [...b, { key: `${food.id}-${Date.now()}-${b.length}`, food, grams: grams ?? defaultGrams(food) }]); };
  const setG = (key: string, d: number) => setBasket((b) => b.map((l) => (l.key === key ? { ...l, grams: l.unit ? Math.max(l.unit.grams, l.grams + Math.sign(d) * l.unit.grams) : Math.max(5, l.grams + d) } : l)));
  const tot = basket.reduce((a, l) => ({ p: a.p + l.food.protein * l.grams / 100, g: a.g + l.food.carbs * l.grams / 100, l: a.l + l.food.fat * l.grams / 100 }), { p: 0, g: 0, l: 0 });
  const addLines = (res: PlatResult) => {
    hSuccess(); setDrop((d) => d + 1);
    setBasket((b) => [...b, ...res.lines.map((l, k) => ({ key: `pl${Date.now()}-${k}`, food: l.food, grams: l.grams, unit: l.unit }))]);
    setExtras(res.extras);
  };
  const runPlat = async (text: string) => {
    const t = text.trim(); if (!t) return; setBusy(true);
    try {
      const tpl = platFor(t);
      const res = tpl && !/\d/.test(t) && t.split(/\s+/).length <= 4 ? fromTemplate(tpl) : await describePlat(t);
      if (!res.lines.length) alert('Plat', 'Je n\'ai reconnu aucun aliment. Décris-le autrement.'); else { addLines(res); }
    } catch (e: any) { alert('Impossible', e?.message ?? 'Réessaie.'); } finally { setBusy(false); }
  };
  const addExtra = async (name: string) => { const f = await resolveFood(name); setExtras((x) => x.filter((e) => e.name !== name)); if (f) push(f, defaultGrams(f)); };
  const savePlatNow = async () => { setMine(await savePlat(saveName, basket.map((l) => ({ food: l.food, grams: l.grams, unit: l.unit })))); setSaving(false); setSaveName(''); hSuccess(); say('Plat enregistré dans Mes plats.', 'ok'); };
  // retour de la page « Décrire ton repas » : les aliments reconnus arrivent dans le panier
  const addRef = useRef(addLines); addRef.current = addLines;
  useEffect(() => navigation.addListener('focus', () => { const h = takePlat(); if (h) addRef.current(h); }), [navigation]);
  const del = (key: string) => setBasket((b) => b.filter((l) => l.key !== key));
  const total = basket.reduce((a, l) => a + kcalOf(l), 0);

  const validate = () => {
    basket.forEach((l) => addMeal(entryFor(l.food, l.grams, meal, route?.params?.date ?? today())));
    hSuccess(); absorb(); say(basket.length > 1 ? 'Combo noté.' : `${basket[0].food.name} noté.`, 'ok');
    setBasket([]); navigation.goBack();
  };
  const addFrequent = (m: typeof meals[number]) => { const f = foodOfMeal(m); if (f) push(f, m.grams); else say('Aliment introuvable, cherche-le dans la barre.', 'warn'); };

  // Combo : phrase libre (texte ou voix) découpée en aliments, ajoutée au panier.
  const combo = async (text = q) => {
    if (!text.trim()) return; setBusy(true);
    try {
      const items = await parseMeal(text); const ok = items.filter((i) => i.food);
      if (!ok.length) alert('Combo', 'Je n\'ai reconnu aucun aliment. Essaie « tartine de pain et tarama ».');
      else { setBasket((b) => [...b, ...ok.map((i, k) => ({ key: `c-${Date.now()}-${k}`, food: i.food as Food, grams: i.grams }))]); setQ(''); hSuccess(); }
    } catch (e: any) { alert('Combo impossible', e?.message ?? 'Réessaie.'); } finally { setBusy(false); }
  };
  /** Saisie à la main d'un aliment introuvable (valeurs pour 100 g, lues sur l'emballage) : jamais d'impasse. */
  const saveManual = async () => {
    const num = (v: string) => Math.max(0, parseFloat(v.replace(',', '.')) || 0);
    if (!man || !q.trim() || num(man.k) <= 0) { alert('Il manque les calories', 'Indique au moins les kcal pour 100 g (ils sont écrits sur l’emballage).'); return; }
    const f: Food = { id: `man-${Date.now()}`, name: q.trim(), per100g: true, source: 'manual', kcal: Math.round(num(man.k)), protein: num(man.p), carbs: num(man.g), fat: num(man.l) };
    await rememberFoods([f]); setExtra([f]); setMan(null); push(f);
  };
  const sc = useRef<any>(null);
  const micRef = useRef(''); 
  const mic = async () => {
    hTap(); if (rec) { stopDictation(); setRec(false); return; }
    Keyboard.dismiss(); // la dictée n'a pas besoin du clavier : il se battait avec le micro pour le focus
    const ok = await startDictation((t) => { micRef.current = t; setQ(t); }, () => { setRec(false); const t = micRef.current; micRef.current = ''; if (!t.trim()) return; combo(t); }, { keepOn: true });
    if (ok) setRec(true); else alert('Dictée indisponible', 'Utilise le micro du clavier, puis « Combo ».');
  };
  const askOlos = async () => {
    if (!isOnline()) { await enqueueEstimate(q.trim()); say('Pas de réseau : je l’estimerai au retour et il apparaîtra dans ta recherche.', 'tap'); alert('Gardé pour plus tard', `« ${q.trim()} » sera estimé par Olos dès que le réseau revient. En attendant, ajoute un aliment proche ou saisis-le à la main.`); return; }
    setBusy(true);
    try { const f = await estimateFood(q.trim()); await rememberFoods([f]); setExtra([f]); push(f); say('Valeurs estimées : vérifie-les.', 'warn'); }
    catch (e: any) { if (isOfflineError(e)) { await enqueueEstimate(q.trim()); alert('Gardé pour plus tard', 'Le réseau a lâché : Olos estimera cet aliment au retour du réseau.'); } else alert('Estimation impossible', e?.message ?? 'Réessaie.'); } finally { setBusy(false); }
  };

  // en mode compact (clavier ouvert ou frappe en cours) les lignes sont plus serrées : on voit plus de résultats d'un coup
  const openRef = useRef<(f: Food) => void>(() => {}), addRef2 = useRef<(f: Food) => void>(() => {});
  openRef.current = (f) => (basket.length ? push(f) : navigation.navigate('Portion', { food: f, meal, date: route?.params?.date }));
  addRef2.current = (f) => push(f);
  const onOpen = useCallback((f: Food) => openRef.current(f), []), onAdd = useCallback((f: Food) => addRef2.current(f), []);
  const row = (f: Food) => <FoodRow key={f.id} f={f} compact={compact} onOpen={onOpen} onAdd={onAdd} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView overScrollMode="never" ref={sc} style={s.screen} contentContainerStyle={{ paddingBottom: basket.length ? (kbOpen ? 96 : 260) : PAGE_END }} keyboardShouldPersistTaps="handled" stickyHeaderIndices={[1]}>
        <View>{!compact && <SerreBench band={236}><Dish basket={basket} total={total} drop={drop} /></SerreBench>}</View>
        {/* champ de recherche et repas : collés en haut pendant tout le défilement (fond opaque) */}
        <View style={{ backgroundColor: c.bg, marginHorizontal: -16, paddingHorizontal: 16, paddingTop: 4, paddingBottom: compact ? 4 : 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}><Input placeholder="Aliment ou marque" value={q} onChangeText={setQ} returnKeyType="search" /></View>
            <Pressable onPress={() => navigation.navigate('Scan', { meal, date: route?.params?.date })} accessibilityLabel="Scanner un code-barres" style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(201,184,255,0.55)', backgroundColor: 'rgba(255,255,255,0.04)' }}><Icon name="barcode" size={24} color={c.accentSoft} /></Pressable>
            {dictationAvailable() && <Pressable onPress={mic} accessibilityLabel="Dicter" style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: rec ? c.bad : c.accent }}><Icon name={rec ? 'close' : 'mic'} size={24} color={c.ink} /></Pressable>}
          </View>
          <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 3, marginTop: 8, marginBottom: compact ? 4 : 10 }}>
            {slots.map((m) => (
              <Pressable key={m.id} onPress={() => setMeal(m.id)} style={{ flex: 1, paddingVertical: compact ? 6 : 8, borderRadius: 9, alignItems: 'center', backgroundColor: meal === m.id ? 'rgba(155,123,255,0.28)' : 'transparent' }}>
                <T size={12} bold={meal === m.id} color={meal === m.id ? c.text : c.mute}>{m.name}</T>
              </Pressable>))}
          </View>
        </View>
        {!compact && (<>
        <Pressable onPress={() => navigation.navigate('DecrirePlat', { meal, date: route?.params?.date })} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 52, borderRadius: 16, backgroundColor: c.light, marginBottom: 10 }}>
          <Icon name="edit" size={22} color={c.ink} /><T bold color={c.ink}>Décrire un plat entier</T>
        </Pressable>
        <RNScroll overScrollMode="never" horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          {mine.map((m) => (
            <Pressable key={m.id} onPress={() => addLines({ lines: m.lines, extras: [] })} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 40, borderRadius: 12, marginRight: 8, borderWidth: 1.5, borderColor: c.accentSoft, backgroundColor: 'rgba(155,123,255,0.12)' }}><Icon name="heart" size={16} color={c.accentSoft} /><T size={13} bold>{m.name}</T></Pressable>))}
          {PLATS.map((pl) => (
            <Pressable key={pl.id} onPress={() => runPlat(pl.name)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 12, paddingLeft: 4, height: 40, borderRadius: 12, marginRight: 8, backgroundColor: 'rgba(255,255,255,0.05)' }}><FoodBadge name={pl.name} size={32} /><T size={13}>{pl.name}</T></Pressable>))}
        </RNScroll>
        </>)}
        {extras.length > 0 && (
          <View style={{ marginBottom: 8 }}><T mute size={12}>Souvent oubliés :</T>
            <RNScroll overScrollMode="never" horizontal showsHorizontalScrollIndicator={false}>{extras.map((e) => <Chip key={e.name} label={`+ ${e.name}`} onPress={() => addExtra(e.name)} />)}</RNScroll></View>)}
        {phrase && <Pressable onPress={() => { phrase.forEach((l) => push(l.food, l.grams)); }} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(155,123,255,0.14)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.5)', borderRadius: 16, padding: 10, marginBottom: 8 }}>
          <View style={{ flex: 1 }}><T bold>Combo : {phrase.length} aliments</T><T mute size={12}>{phrase.map((l) => `${l.food.name.split(' ')[0]} ${l.grams} g`).join(' + ')}</T></View><T bold color={c.accentSoft}>Tout ajouter</T></Pressable>}
        {!phrase && q.trim().length > 6 && /,|\bet\b|\+|\bavec\b/i.test(q) && <Btn title="Combo : laisser Olos découper la phrase" onPress={() => combo()} ghost small />}
        {busy && <SkeletonRows n={3} />}

        {!q.trim() && frequent.length > 0 && (<>
          <T mute size={12}>Tes habitudes</T>
          <RNScroll overScrollMode="never" horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
            {frequent.map((m, k) => { const f = frequentFoods[k]; return (
              <Pressable key={m.id} onPress={() => addFrequent(m)} style={{ width: 92, alignItems: 'center', marginRight: 10 }}>
                <FoodThumb food={f ?? { name: m.name }} size={64} /><T size={11} mute>{m.name.length > 22 ? m.name.slice(0, 21) + '…' : m.name}</T><T size={11}>{m.grams} g</T>
              </Pressable>); })}
          </RNScroll></>)}
        {!q.trim() && <><T mute size={12}>Aliments courants</T>{FOODS.slice(0, 12).map((f) => row(f))}</>}
        {top.map((f, i) => row(f))}
        {rest.length > 0 && (all
          ? rest.slice(0, 60).map((f, i) => row(f))
          : <Pressable accessibilityRole="button" onPress={() => { hTap(); setAll(true); }} style={{ height: 46, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: '#5E5A70', alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
              <T color={c.accentSoft}>{rest.length === 1 ? 'Voir 1 autre résultat' : `Voir les ${Math.min(rest.length, 60)} autres résultats`}</T>
            </Pressable>)}
        {list.length > 0 && (
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Scan', { meal, date: route?.params?.date })} style={{ paddingVertical: 12 }}>
            <T mute size={12}>Un produit de marque précis ? Scanne son code-barres.</T>
          </Pressable>)}
        {q.trim().length > 1 && !busy && list.length < 5 && (
          <Card><T>Introuvable ? Scanne le produit ou laisse Olos estimer « {q.trim()} ».</T>
            <Btn title="Scanner un code-barres" onPress={() => navigation.navigate('Scan', { meal, date: route?.params?.date })} ghost />
            <Btn title="Estimer avec Olos" onPress={askOlos} />
            {man ? (<View style={{ gap: 8, marginTop: 6 }}>
              <T mute size={12}>Valeurs pour 100 g, comme sur l'emballage :</T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {([['k', 'kcal'], ['p', 'Protéines g'], ['g', 'Glucides g'], ['l', 'Lipides g']] as const).map(([key, lb]) => (
                  <View key={key} style={{ flex: 1 }}><T mute size={11}>{lb}</T><Input keyboardType="decimal-pad" value={man[key]} onChangeText={(v) => setMan({ ...man, [key]: v })} placeholder="0" /></View>))}
              </View>
              <Btn title="Ajouter à mon repas" onPress={saveManual} /></View>)
              : <Btn title="Saisir les valeurs moi-même" onPress={() => setMan({ k: '', p: '', g: '', l: '' })} ghost />}</Card>)}
        <View style={{ padding: 16 }}><T mute size={11}>{CIQUAL_ATTRIBUTION} Produits et photos : Open Food Facts (ODbL).</T></View>
      </ScrollView>

      {basket.length > 0 && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,12,13,0.97)', borderTopWidth: 2, borderColor: '#5E5A70', padding: 14, paddingBottom: kbOpen ? 10 : 24, maxHeight: 330 }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginBottom: 8 }}><View style={{ height: 4, width: `${Math.min(100, (total / 900) * 100)}%`, backgroundColor: c.accentSoft }} /></View>
          {kbOpen ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}><T bold>{total} kcal, {basket.length} aliment{basket.length > 1 ? 's' : ''}</T></View>
              <Pressable onPress={validate} style={{ paddingHorizontal: 16, height: 40, borderRadius: 12, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><T bold color={c.ink}>Ajouter</T></Pressable>
            </View>
          ) : (<>
          <T bold>{total} kcal, {basket.length} aliment{basket.length > 1 ? 's' : ''}</T>
          <T mute size={12}>P {Math.round(tot.p)} g, G {Math.round(tot.g)} g, L {Math.round(tot.l)} g</T>
          <RNScroll overScrollMode="never" style={{ marginVertical: 6 }}>
            {basket.map((l) => (
              <View key={l.key} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
                <FoodThumb food={l.food} size={34} />
                <View style={{ flex: 1, marginLeft: 8 }}><T size={13}>{l.food.name}</T><T mute size={11}>{l.unit ? `${Math.round(l.grams / l.unit.grams)} ${Math.round(l.grams / l.unit.grams) > 1 ? l.unit.plural : l.unit.label}, ` : ''}{l.grams} g, {kcalOf(l)} kcal</T></View>
                <Pressable onPress={() => setG(l.key, -(l.grams > 100 ? 10 : 5))} hitSlop={6} style={{ padding: 8 }}><T bold>−</T></Pressable>
                <Pressable onPress={() => setG(l.key, l.grams >= 100 ? 10 : 5)} hitSlop={6} style={{ padding: 8 }}><T bold>+</T></Pressable>
                <Pressable onPress={() => del(l.key)} hitSlop={6} style={{ padding: 8 }}><T mute>✕</T></Pressable>
              </View>))}
          </RNScroll>
          {saving ? (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 6 }}>
              <View style={{ flex: 1 }}><Input value={saveName} onChangeText={setSaveName} placeholder="Nom du plat (ex. Ma raclette)" /></View>
              <Pressable onPress={savePlatNow} style={{ padding: 10 }}><T bold color={c.accentSoft}>OK</T></Pressable>
            </View>
          ) : basket.length > 1 && <Pressable onPress={() => setSaving(true)} style={{ paddingVertical: 4 }}><T size={12} color={c.accentSoft}>★ Enregistrer comme « Mon plat »</T></Pressable>}
          <Btn title={`Ajouter tout au ${slots.find((m) => m.id === meal)?.name?.toLowerCase() ?? 'repas'}`} onPress={validate} />
          </>)}
        </View>)}
    </View>
  );
}
