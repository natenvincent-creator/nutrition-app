import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView as RNScroll, TextInput, View } from 'react-native';
import { KeyboardLift } from '../keyboard';
import { CIQUAL_ATTRIBUTION } from '../data/ciqual';
import { loadFoodCache, rememberFoods, searchFoods } from '../lib/foodSearch';
import { entryFor, slotForHour, today } from '../lib/nutrition';
import { gramsOf, unitsFor } from '../lib/portions';
import { estimateFood } from '../services/olos';
import { fetchByBarcode, searchOff } from '../services/openFoodFacts';
import { dictationAvailable, parseMeal, startDictation, stopDictation } from '../services/voice';
import { FoodThumb, NutriDot } from '../foodThumb';
import { hSuccess, hTap } from '../haptics';
import { useOrb } from '../orb/OrbContext';
import { useStore } from '../store';
import { SerreBench } from '../serrePages';
import { T, c, font } from '../ui';
import { Food } from '../types';

type Line = { key: string; food: Food; grams: number; alts: Food[] };
type Msg = { id: string; me?: string; lines?: Line[]; slot?: string; done?: boolean; note?: string };
let seq = 0; const nid = () => `m${Date.now()}-${seq++}`;
const kcalOf = (l: Line) => Math.round((l.food.kcal * l.grams) / 100);
const defaultGrams = (f: Food) => { const u = unitsFor(f)[0]; return u ? gramsOf(u.dq ?? 1, u) : 100; };

/** « 2 œufs », « 200 g de riz », « skyr » -> aliment + grammes, sans IA (gratuit et instantané). null si un segment n'est pas reconnu. */
function parseLocal(text: string): Line[] | null {
  const segs = text.split(/,|;|\+|\bet\b|\bavec\b|\bplus\b/i).map((x) => x.trim()).filter(Boolean);
  if (!segs.length) return null;
  const out: Line[] = [];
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
    out.push({ key: `${nid()}-${i}`, food, grams: Math.round(grams), alts: hits.slice(1) });
  }
  return out;
}

/** Ajout par conversation : une seule barre ; Olos propose des cartes à photo, tu ajustes d'un geste et tu valides. */
export default function AddFood({ route, navigation }: any) {
  const { slots, meals, addMeal } = useStore();
  const { say, absorb } = useOrb();
  const [text, setText] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState(false);
  const [open, setOpen] = useState<string | null>(null); // ligne dont les alternatives sont ouvertes
  const scroll = useRef<any>(null);
  const micText = useRef('');
  const defSlot = route?.params?.meal ?? slotForHour(slots);
  useEffect(() => { loadFoodCache(); return () => stopDictation(); }, []);
  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80); }, [msgs.length]);

  const frequent = useMemo(() => {
    const by = new Map<string, { n: number; name: string; grams: number; id: string }>();
    meals.forEach((m) => { if (m.foodId) { const b = by.get(m.foodId); by.set(m.foodId, { n: (b?.n ?? 0) + 1, name: m.name, grams: m.grams, id: m.foodId }); } });
    return [...by.values()].sort((a, b) => b.n - a.n).slice(0, 8);
  }, [meals]);

  const olos = (m: Omit<Msg, 'id'>) => setMsgs((p) => [...p, { id: nid(), ...m }]);
  const patchLine = (mid: string, key: string, fn: (l: Line) => Line) => setMsgs((p) => p.map((m) => (m.id === mid ? { ...m, lines: m.lines?.map((l) => (l.key === key ? fn(l) : l)) } : m)));

  const send = async (raw: string) => {
    const t = raw.trim(); if (!t) return;
    setText(''); setMsgs((p) => [...p, { id: nid(), me: t }]); setBusy(true);
    try {
      if (/^\d{8,14}$/.test(t)) {
        const f = await fetchByBarcode(t).catch(() => null);
        if (f) { rememberFoods([f]); olos({ lines: [{ key: nid(), food: f, grams: defaultGrams(f), alts: [] }], slot: defSlot }); } else olos({ note: 'Code-barres introuvable. Tu peux me décrire le produit.' });
        return;
      }
      let lines = parseLocal(t);
      if (!lines) { // phrase complexe : Olos la découpe (IA)
        const items = (await parseMeal(t)).filter((i) => i.food);
        lines = items.map((i, k) => ({ key: `${nid()}-${k}`, food: i.food as Food, grams: i.grams, alts: [] }));
      }
      if (!lines.length) { // dernier recours : produits Open Food Facts
        const r = await searchOff(t, 8).catch(() => []);
        if (r.length) { rememberFoods(r); lines = [{ key: nid(), food: r[0], grams: defaultGrams(r[0]), alts: r.slice(1) }]; }
      }
      if (lines.length) {
        olos({ lines, slot: defSlot });
        if (lines.length === 1) searchOff(t, 8).then((r) => { if (r.length) { rememberFoods(r); setMsgs((p) => p.map((m) => (m.lines?.[0]?.key === lines![0].key ? { ...m, lines: [{ ...m.lines![0], alts: [...m.lines![0].alts, ...r.filter((x) => x.id !== m.lines![0].food.id)].slice(0, 12) }] } : m))); } }).catch(() => {});
      } else olos({ note: `Je n'ai rien trouvé pour « ${t} ». Je peux l'estimer.`, lines: undefined });
    } catch (e: any) { olos({ note: e?.message ?? 'Réessaie dans un instant.' }); } finally { setBusy(false); }
  };
  const estimate = async (t: string) => {
    setBusy(true);
    try { const f = await estimateFood(t); await rememberFoods([f]); olos({ lines: [{ key: nid(), food: f, grams: defaultGrams(f), alts: [] }], slot: defSlot, note: 'Valeurs estimées : vérifie-les.' }); }
    catch (e: any) { Alert.alert('Estimation impossible', e?.message ?? 'Réessaie.'); } finally { setBusy(false); }
  };
  const mic = async () => {
    hTap(); if (rec) { stopDictation(); setRec(false); return; }
    const ok = await startDictation((t) => { micText.current = t; setText(t); }, () => { setRec(false); if (micText.current.trim()) send(micText.current); micText.current = ''; });
    if (ok) setRec(true); else Alert.alert('Dictée indisponible', 'Utilise le micro du clavier.');
  };
  const quick = (f: { id: string; name: string; grams: number }) => {
    const food = searchFoods(f.name, 1)[0]; if (!food) return; hTap();
    setMsgs((p) => [...p, { id: nid(), me: f.name }, { id: nid(), lines: [{ key: nid(), food, grams: f.grams, alts: [] }], slot: defSlot }]);
  };
  const commit = (m: Msg) => {
    m.lines?.forEach((l) => addMeal(entryFor(l.food, l.grams, m.slot ?? defSlot, today())));
    hSuccess(); absorb(); say((m.lines?.length ?? 0) > 1 ? 'Combo noté.' : `${m.lines?.[0].food.name} noté.`, 'ok');
    setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, done: true } : x)));
  };
  const cycleSlot = (m: Msg) => { const i = slots.findIndex((s) => s.id === m.slot); setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, slot: slots[(i + 1) % slots.length].id } : x))); };
  const step = (g: number, d: number) => Math.max(5, g + d * (g >= 100 ? 10 : 5));

  const Btn2 = ({ l, onPress }: { l: string; onPress: () => void }) => <Pressable onPress={onPress} hitSlop={6} style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)', alignItems: 'center', justifyContent: 'center' }}><T bold color={c.accentSoft}>{l}</T></Pressable>;

  return (
    <KeyboardLift>
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <RNScroll ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 110 }} keyboardShouldPersistTaps="handled">
        <SerreBench band={150} />
        <View style={{ alignSelf: 'flex-start', maxWidth: '86%', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 18, borderTopLeftRadius: 4, padding: 12, marginBottom: 10 }}>
          <T>Qu'as-tu mangé ? Écris-le, dicte-le ou scanne un produit.</T>
          <T mute size={12}>Ex. « 2 œufs, tartine tarama » · « 200 g de riz » · « skyr danone »</T>
        </View>
        {!msgs.length && frequent.length > 0 && (
          <RNScroll horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {frequent.map((f) => { const food = searchFoods(f.name, 1)[0]; return (
              <Pressable key={f.id} onPress={() => quick(f)} style={{ width: 84, alignItems: 'center', marginRight: 8 }}>
                <FoodThumb food={food ?? { name: f.name }} size={60} /><T size={11} mute>{f.name.length > 18 ? f.name.slice(0, 17) + '…' : f.name}</T><T size={11}>{f.grams} g</T>
              </Pressable>); })}
          </RNScroll>)}
        {msgs.map((m) => m.me ? (
          <View key={m.id} style={{ alignSelf: 'flex-end', maxWidth: '82%', backgroundColor: 'rgba(155,123,255,0.22)', borderRadius: 18, borderTopRightRadius: 4, padding: 12, marginBottom: 10 }}><T>{m.me}</T></View>
        ) : (
          <View key={m.id} style={{ alignSelf: 'stretch', backgroundColor: c.card, borderWidth: 1, borderColor: m.done ? 'rgba(143,217,182,0.5)' : c.border, borderRadius: 18, borderTopLeftRadius: 4, padding: 12, marginBottom: 10 }}>
            {!!m.note && <T mute size={12}>{m.note}</T>}
            {m.lines?.map((l) => (
              <View key={l.key}>
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
                  <Pressable onPress={() => !m.done && navigation.navigate('Portion', { food: l.food, meal: m.slot })}><FoodThumb food={l.food} size={58} /></Pressable>
                  <Pressable disabled={m.done} onPress={() => setOpen(open === l.key ? null : l.key)} style={{ flex: 1, marginLeft: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}><T bold>{l.food.name}</T><NutriDot grade={l.food.nutri} /></View>
                    <T mute size={12}>{l.grams} g · {kcalOf(l)} kcal · P {Math.round(l.food.protein * l.grams / 100)} G {Math.round(l.food.carbs * l.grams / 100)} L {Math.round(l.food.fat * l.grams / 100)}</T>
                    {!m.done && l.alts.length > 0 && <T size={11} color={c.accentSoft}>{open === l.key ? 'Masquer les autres choix' : 'Autre produit ?'}</T>}
                  </Pressable>
                  {!m.done && <View style={{ flexDirection: 'row', gap: 6 }}><Btn2 l="−" onPress={() => patchLine(m.id, l.key, (x) => ({ ...x, grams: step(x.grams, -1) }))} /><Btn2 l="+" onPress={() => patchLine(m.id, l.key, (x) => ({ ...x, grams: step(x.grams, 1) }))} /></View>}
                </View>
                {open === l.key && !m.done && (
                  <RNScroll horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
                    {l.alts.slice(0, 12).map((a) => (
                      <Pressable key={a.id} onPress={() => { patchLine(m.id, l.key, (x) => ({ ...x, food: a, grams: x.food.id === a.id ? x.grams : defaultGrams(a) })); setOpen(null); }} style={{ width: 86, alignItems: 'center', marginRight: 8 }}>
                        <FoodThumb food={a} size={54} /><T size={10} mute>{a.name.length > 28 ? a.name.slice(0, 27) + '…' : a.name}</T><T size={10}>{a.kcal} kcal/100 g</T>
                      </Pressable>))}
                  </RNScroll>)}
              </View>))}
            {!!m.lines?.length && (m.done ? <T size={12} color={c.ok}>Ajouté ✓</T> : (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                <Pressable onPress={() => cycleSlot(m)} style={{ paddingVertical: 8, paddingRight: 12 }}><T mute size={12}>{slots.find((s) => s.id === m.slot)?.name} ▾</T></Pressable>
                <Pressable onPress={() => commit(m)} style={{ flex: 1, height: 46, borderRadius: 14, backgroundColor: c.light, alignItems: 'center', justifyContent: 'center' }}>
                  <T bold color={c.ink}>Ajouter · {m.lines.reduce((a, l) => a + kcalOf(l), 0)} kcal</T>
                </Pressable>
              </View>))}
            {!m.lines && m.note?.includes('estimer') && <Pressable onPress={() => estimate(msgs.find((x) => x.me && msgs.indexOf(x) === msgs.indexOf(m) - 1)?.me ?? '')} style={{ marginTop: 8 }}><T color={c.accentSoft} bold>Estimer avec Olos</T></Pressable>}
          </View>))}
        {busy && <T mute size={12}>Olos cherche…</T>}
        <View style={{ padding: 12 }}><T mute size={11}>{CIQUAL_ATTRIBUTION} Produits et photos : Open Food Facts (ODbL).</T></View>
      </RNScroll>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, paddingBottom: 18, backgroundColor: 'rgba(9,8,12,0.97)', borderTopWidth: 1, borderColor: c.border }}>
          <Pressable onPress={() => navigation.navigate('Scan')} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(155,123,255,0.14)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)' }}><T size={11} color={c.accentSoft} bold>Scan</T></Pressable>
          <TextInput value={text} onChangeText={setText} onSubmitEditing={() => send(text)} returnKeyType="send" placeholder="Décris ton repas…" placeholderTextColor={c.mute} style={{ flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, color: c.text, fontFamily: font.regular, fontSize: 15, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: c.border }} />
          {text.trim() ? <Pressable onPress={() => send(text)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.light, alignItems: 'center', justifyContent: 'center' }}><T bold color={c.ink}>↑</T></Pressable>
            : dictationAvailable() ? <Pressable onPress={mic} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: rec ? c.accent : 'rgba(155,123,255,0.14)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)', alignItems: 'center', justifyContent: 'center' }}><T size={11} bold color={rec ? c.ink : c.accentSoft}>{rec ? '■' : 'Mic'}</T></Pressable> : null}
        </View>
    </View>
    </KeyboardLift>
  );
}
