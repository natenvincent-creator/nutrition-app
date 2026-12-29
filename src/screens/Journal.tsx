import { useRoute } from '@react-navigation/native';
import { benchScroll } from '../bench';
import { useDiag } from '../perf';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { KScroll as ScrollView, useKeyboardOpen } from '../keyboard';
import { useStore, uid } from '../store';
import { MICROS, dailyTargets, slotForHour, sum, sumMicros, today } from '../lib/nutrition';
import { useDay } from '../lib/day';
import { targetOn } from '../lib/targets';
import { Habit, habitsFor, habitualMeal, qtyLabel, stepFor } from '../lib/habits';
import { MealEntry } from '../types';
import { hSuccess, hTap } from '../haptics';
import { Icon } from '../icons';
import { FoodBadge } from '../foodIcons';
import { Btn, Card, H, Input, T, c, font, s } from '../ui';
import { Button, PageHeader, alert } from '../kit';
import { AccountButton } from '../AccountButton';
import { AddedBar, Vials } from '../home/parts';
import { JarShelf } from '../journal/JarShelf';
import { WeekStrip } from '../journal/WeekStrip';
import { HabitRow, SmartBar, UndoPill } from './journalSmart';
import Cuisine from '../cuisine/Cuisine';
import { DishImage, dishIdOf } from '../cuisine/parts';
import { Seg } from '../hubKit';

const JAR_COLORS = [c.accentSoft, c.amber, c.mint, c.cyan, c.indigo, c.coral];

/** Fond d'action révélé seulement pendant le glissement (transparent au repos, donc la ligne reste sur le verre de la carte). */
function SwipeAction({ progress, side, children }: { progress: SharedValue<number>; side: 'left' | 'right'; children: React.ReactNode }) {
  const st = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0, 0.25, 1], [0, 0.55, 1], Extrapolation.CLAMP) }));
  const tint = side === 'left' ? 'rgba(155,123,255,0.18)' : 'rgba(240,138,108,0.16)';
  return (
    <Animated.View style={[{ justifyContent: 'center', paddingHorizontal: 20, borderRadius: 12, backgroundColor: tint, borderWidth: 1, borderColor: side === 'left' ? 'rgba(201,184,255,0.35)' : 'rgba(240,138,108,0.35)', alignItems: 'center', marginVertical: 2 }, st]}>
      {children}
    </Animated.View>);
}

const shift = (d: string, n: number) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const n0 = (v: number) => Math.round(v).toLocaleString('fr-FR');
const short = (name: string) => name.split(',')[0];

/** Une ligne d'aliment : dessin, quantité parlante, macronutriments arrondis. */
const Food = ({ m, ghost }: { m: MealEntry; ghost?: boolean }) => (
  <View style={[st.food, ghost && { opacity: 0.86 }]}>
    {dishIdOf(m.name) ? <DishImage id={dishIdOf(m.name)!} size={40} /> : <FoodBadge name={m.name} size={36} />}
    <View style={{ flex: 1 }}><Text numberOfLines={1} style={st.foodT}>{short(m.name)}</Text><T mute size={12.5}>{qtyLabel(m)}, P {Math.round(m.protein)}, G {Math.round(m.carbs)}, L {Math.round(m.fat)}</T></View>
    <Text style={st.kcal}>{n0(m.kcal)}<Text style={st.unit}> kcal</Text></Text>
  </View>);

/**
 * Journal : la semaine en haut, un bocal par repas, et sous l'étagère le seul repas touché.
 * Gestes sur un aliment : toucher = changer les grammes, glisser à gauche = supprimer, à droite = dupliquer. Appui long sur le titre du repas : ses options.
 */
function Notes({ navigation, tabs }: { navigation: any; tabs: React.ReactNode }) {
  const diag = useDiag();
  const rp = useRoute<any>().params as { shake?: { id: string; n: number } } | undefined;
  const shakeJar = rp?.shake;
  const scroller = useRef<any>(null);
  useEffect(() => { benchScroll.to = (y) => scroller.current?.scrollTo({ y, animated: true }); return () => { benchScroll.to = undefined; }; }, []);
  const { meals, setMeals, removeMeal, updateMeal, addMeal, slots, addSlot, removeSlot, setSlots, profile, sessions, workouts } = useStore();
  const { target: live } = useDay();
  const typing = useKeyboardOpen(), td = today();
  const [day, setDay] = useState(td), [end, setEnd] = useState(td);
  const nowSlot = slotForHour(slots);
  const [pick, setPick] = useState<string | null>(null);
  const [last, setLast] = useState<{ id: string; slot: string } | null>(null);
  const [added, setAdded] = useState<{ ids: string[]; text: string } | null>(null);
  const [edit, setEdit] = useState<{ id: string; v: string } | null>(null);
  const [rename, setRename] = useState<{ id: string; v: string } | null>(null);
  const [newSlot, setNewSlot] = useState(false), [name, setName] = useState('');
  useEffect(() => { if (!last) return; const t = setTimeout(() => setLast(null), 5000); return () => clearTimeout(t); }, [last]);
  useEffect(() => { if (!added) return; const t = setTimeout(() => setAdded(null), 8000); return () => clearTimeout(t); }, [added]);
  // à minuit, la page suit le nouveau jour si elle montrait l'ancien « aujourd'hui »
  const seen = useRef(td); if (seen.current !== td) { if (day === seen.current) { setDay(td); setEnd(td); } seen.current = td; }

  const list = useMemo(() => meals.filter((m) => m.date === day), [meals, day]);
  const target = useMemo(() => (day === td ? live : targetOn(profile, day, sessions, workouts)), [day, td, live, profile, sessions, workouts]);
  const tot = sum(list), fiber = sumMicros(list.map((m) => m.micros)).fiber ?? 0;
  const slotId = pick && slots.some((x) => x.id === pick) ? pick : day === td ? nowSlot : slots.find((x) => list.some((m) => m.meal === x.id))?.id ?? nowSlot;
  const idx = Math.max(0, slots.findIndex((x) => x.id === slotId)), slot = slots[idx];
  const goDay = (d: string) => { setDay(d); setPick(null); setEdit(null); setAdded(null); };
  
  const strip = useMemo(() => { const by = new Map<string, number>(); meals.forEach((m) => by.set(m.date, (by.get(m.date) ?? 0) + m.kcal)); return Array.from({ length: 7 }, (_, i) => { const d = shift(end, i - 6); return { d, pct: (by.get(d) ?? 0) / (d === td ? live.kcal : targetOn(profile, d, sessions, workouts).kcal) }; }); }, [meals, end, profile, sessions, workouts, live, td]);
  const moveWeek = (n: number) => { const e = shift(end, n) > td ? td : shift(end, n), d = shift(day, n) > td ? td : shift(day, n); setEnd(e); goDay(d); };

  const jars = useMemo(() => slots.map((x, i) => {
    const items = list.filter((m) => m.meal === x.id);
    return { id: x.id, name: x.name, color: JAR_COLORS[i % JAR_COLORS.length], kcal: sum(items).kcal, foods: Array.from(new Set(items.map((m) => m.name))), ghost: items.length ? undefined : (habitualMeal(meals, x.id, day)?.items[0] ?? habitsFor(meals, x.id, 1)[0])?.name };
  }), [slots, list, meals, day]);
  // aliments récents (distincts), à glisser d'un geste dans un bocal
  const recent = useMemo(() => {
    const names = new Set<string>(), out: MealEntry[] = [];
    for (const m of [...meals].reverse().sort((a, b) => b.date.localeCompare(a.date))) { const k = m.name.toLowerCase(); if (!names.has(k)) { names.add(k); out.push(m); } if (out.length >= 3) break; }
    return out;
  }, [meals]);
  // les aliments déjà proposés en un geste dans la carte du repas ne reviennent pas dans « Récents » : une seule porte par aliment
  const habitNames = useMemo(() => new Set(habitsFor(meals, slotId, 5, new Set(list.filter((x) => x.meal === slotId).map((x) => x.name.toLowerCase()))).map((h) => h.name.toLowerCase())), [meals, slotId, list]);
  const chips = useMemo(() => recent.filter((m) => !habitNames.has(m.name.toLowerCase())).map((m) => ({ key: m.id, name: m.name, kcal: m.kcal })), [recent, habitNames]);

  /** Ajoute des aliments au repas et propose d'annuler. */
  const put = (from: MealEntry[], to?: string) => {
    const fresh = from.map(({ id, ...m }) => ({ ...m, id: uid(), date: day, meal: (to ?? m.meal) as any }));
    setMeals((p) => [...p, ...fresh]); hSuccess();
    setAdded({ ids: fresh.map((x) => x.id), text: `${fresh.length > 1 ? `${fresh.length} aliments ajoutés` : short(fresh[0].name)}, ${n0(sum(fresh).kcal)} kcal` });
  };
  const undo = () => { const ids = new Set(added?.ids); setMeals((p) => p.filter((m) => !ids.has(m.id))); setAdded(null); };
  const regram = (m: MealEntry, g: number) => { const k = g / (m.grams || 1); updateMeal(m.id, { grams: g, kcal: Math.round(m.kcal * k), protein: +(m.protein * k).toFixed(1), carbs: +(m.carbs * k).toFixed(1), fat: +(m.fat * k).toFixed(1), ...(m.micros ? { micros: Object.fromEntries(Object.entries(m.micros).map(([n, v]) => [n, (v as number) * k])) } : {}) }); };
  const addHabit = (h: Habit) => { const id = uid(); setMeals((p) => [...p, { ...h.entry, id, date: day, meal: slotId as any }]); setLast({ id, slot: slotId }); hSuccess(); };
  const stepLast = (sign: number) => { const m = meals.find((x) => x.id === last?.id); if (!m) return; hTap(); regram(m, Math.max(stepFor(m), Math.round(m.grams + sign * stepFor(m)))); };
  const move = (d: number) => { const n = [...slots], j = idx + d; if (j < 0 || j >= n.length) return; [n[idx], n[j]] = [n[j], n[idx]]; setSlots(n); hTap(); };
  const options = () => { hTap(); setPick(slot.id); alert(slot.name, undefined, [
    { text: 'Renommer', onPress: () => setRename({ id: slot.id, v: slot.name }) },
    { text: 'Nouveau repas…', onPress: () => setNewSlot(true) },
    ...(idx > 0 ? [{ text: 'Mettre avant', onPress: () => move(-1) }] : []),
    ...(idx < slots.length - 1 ? [{ text: 'Mettre après', onPress: () => move(1) }] : []),
    ...(slots.length > 1 ? [{ text: 'Supprimer ce repas', style: 'destructive' as const, onPress: () => alert(`Supprimer « ${slot.name} » ?`, 'Le créneau disparaît de ta journée. Les aliments déjà notés restent dans ton historique.', [{ text: 'Supprimer', style: 'destructive', onPress: () => { removeSlot(slot.id); setPick(null); } }, { text: 'Annuler', style: 'cancel' }]) }] : []),
    { text: 'Annuler', style: 'cancel' }]); };

  const items = list.filter((m) => m.meal === slotId), mealSum = sum(items);
  const usual = useMemo(() => (items.length ? null : habitualMeal(meals, slotId, day)), [items.length, meals, slotId, day]);
  const yest = shift(day, -1), week = shift(day, -7);
  const of = (d: string, sl?: string) => meals.filter((m) => m.date === d && (!sl || m.meal === sl));
  const wd = new Date(day + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long' });
  const date = new Date(day + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const nav = (to: string, p?: object) => navigation.navigate(to, { meal: slotId, date: day, ...p });
  const macro = (k: string) => () => { if (day === td) navigation.navigate('Journee', { macro: k }); };
  const barH = 52, barB = 8;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" ref={scroller} style={s.screen} contentContainerStyle={{ paddingBottom: barB + barH + 20 }}>
        <PageHeader title="Journal" sub={date.charAt(0).toUpperCase() + date.slice(1)} right={<AccountButton />} />
        {tabs}
        <WeekStrip days={strip} sel={day} today={td} onSel={goDay} onShift={moveWeek} />
        {diag.jars ? <View style={{ height: 480 }} /> : <JarShelf key={day} shake={shakeJar} total={tot.kcal} target={target.kcal} title={day === td ? "aujourd'hui" : 'ce jour-là'} jars={jars} sel={slotId} onSel={setPick} recent={chips} onDrop={(to, key) => { const m = recent.find((x) => x.id === key); if (m) put([m], to); }} />}

        {!list.length && (of(yest).length > 0 || of(week).length > 0) && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {of(yest).length > 0 && <Pressable accessibilityRole="button" onPress={() => put(of(yest))} style={st.copy}><Text style={st.copyT}>Comme hier, {n0(sum(of(yest)).kcal)} kcal</Text></Pressable>}
            {of(week).length > 0 && <Pressable accessibilityRole="button" onPress={() => put(of(week))} style={st.copy}><Text style={st.copyT}>Comme {wd} dernier</Text></Pressable>}
          </View>)}
        {added && <AddedBar text={added.text} onUndo={undo} />}

        {/* Le repas du bocal touché */}
        <Card key={slotId} pad={16} accent={jars[idx]?.color} style={{ borderColor: 'rgba(201,184,255,0.34)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
            {rename?.id === slot.id
              ? <Input style={{ flex: 1 }} value={rename.v} autoFocus onChangeText={(v) => setRename({ id: slot.id, v })} onSubmitEditing={() => { setSlots((p) => p.map((x) => (x.id === slot.id ? { ...x, name: rename.v.trim() || x.name } : x))); setRename(null); }} />
              : <Pressable accessibilityRole="button" accessibilityLabel={`${slot.name}, options du repas`} onPress={options} onLongPress={options} style={{ flex: 1 }}>
                <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 12.5 }}>{items.length ? 'Noté' : usual ? "Comme d'habitude" : 'Rien de noté'}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text numberOfLines={1} style={{ flexShrink: 1, color: c.text, fontFamily: font.display, fontSize: 24, lineHeight: 30 }}>{slot.name}</Text><Icon name="down" size={15} color={c.mute} /></View>
              </Pressable>}
            {items.length || usual ? <Text style={{ color: items.length ? c.text : '#B9B4C8', fontFamily: font.num, fontSize: 32, lineHeight: 36 }}>{n0(items.length ? mealSum.kcal : usual!.kcal)}<Text style={st.unit}> kcal</Text></Text> : null}
          </View>
          {items.length ? <View style={{ marginTop: 10 }}>
            {items.map((m) => (
              <View key={m.id} style={st.line}>
                <ReanimatedSwipeable overshootLeft={false} overshootRight={false}
                  renderRightActions={(p) => <SwipeAction progress={p} side="right"><Icon name="trash" color={c.bad} /></SwipeAction>}
                  renderLeftActions={(p) => <SwipeAction progress={p} side="left"><Icon name="copy" color={c.accentSoft} glow /></SwipeAction>}
                  onSwipeableOpen={(dir) => { if (dir === 'left') { const { id, ...rest } = m; addMeal({ ...rest, date: day }); hSuccess(); } else { hTap(); removeMeal(m.id); } }}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${m.name}, ${n0(m.kcal)} kcal, changer la quantité`} onPress={() => setEdit(edit?.id === m.id ? null : { id: m.id, v: String(Math.round(m.grams)) })}><Food m={m} /></Pressable>
                </ReanimatedSwipeable>
                {edit?.id === m.id && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 8 }}>
                    <Input style={{ flex: 1 }} keyboardType="numeric" accessibilityLabel="Quantité en grammes" value={edit.v} onChangeText={(v) => setEdit({ id: m.id, v })} /><T mute>g</T>
                    <Btn small title="OK" onPress={() => { const g = parseFloat(edit.v.replace(',', '.')); if (g > 0) regram(m, g); setEdit(null); }} />
                    <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer ${m.name}`} hitSlop={8} onPress={() => { hTap(); removeMeal(m.id); setEdit(null); }} style={{ padding: 8 }}><Icon name="trash" size={18} color={c.bad} /></Pressable>
                  </View>)}
              </View>))}
          </View> : usual ? <View style={{ marginTop: 10 }}>{usual.items.map((m) => <View key={m.id} style={st.line}><Food m={m} ghost /></View>)}</View> : null}
          <View>
            {!usual && <HabitRow habits={habitsFor(meals, slotId, 5, new Set(items.map((x) => x.name.toLowerCase())))} onAdd={addHabit} onMore={(h) => nav('Ajouter', { q: short(h.name) })} />}
            {last?.slot === slotId && (() => { const m = meals.find((x) => x.id === last.id); return m ? <UndoPill label={`${qtyLabel(m)} de ${short(m.name).toLowerCase()}`} onMinus={() => stepLast(-1)} onPlus={() => stepLast(1)} onUndo={() => { removeMeal(m.id); setLast(null); }} /> : null; })()}
          </View>
          <View style={{ gap: 4, marginTop: 14 }}>
            {usual ? <Button title={`Ajouter les ${usual.items.length} aliments`} onPress={() => put(usual.items, slotId)} /> : null}
            <Button title={usual ? 'Manger autre chose' : 'Ajouter un aliment'} variant={usual ? 'plain' : items.length ? 'secondary' : 'primary'} onPress={() => nav('Ajouter')} />
            {!items.length && !usual && of(yest, slotId).length > 0 ? <Button title="Reprendre le repas d'hier" variant="plain" onPress={() => put(of(yest, slotId), slotId)} /> : null}
          </View>
        </Card>

        <Vials items={[
          { label: 'Protéines', value: tot.protein, target: target.protein, unit: 'g', color: '#B9A3FF', onPress: macro('protein'), hint: day === td ? 'Voir le détail' : '' },
          { label: 'Glucides', value: tot.carbs, target: target.carbs, unit: 'g', color: '#E9B872', onPress: macro('carbs'), hint: day === td ? 'Voir le détail' : '' },
          { label: 'Lipides', value: tot.fat, target: target.fat, unit: 'g', color: '#F08A6C', onPress: macro('fat'), hint: day === td ? 'Voir le détail' : '' },
          { label: 'Fibres', value: fiber, target: MICROS.fiber.target, unit: 'g', color: '#8FD9B6', onPress: () => { if (day === td) navigation.navigate('Journee'); }, hint: day === td ? 'Voir le détail' : '' },
        ]} />

        {newSlot ? (
          <Card>
            <H>Nouveau repas</H>
            <Input placeholder="Ex. Pré-training, Post-training" value={name} onChangeText={setName} />
            <Btn title="Créer le repas" onPress={() => { if (name.trim()) { addSlot(name.trim()); setName(''); setNewSlot(false); } }} />
            <Pressable accessibilityRole="button" onPress={() => setNewSlot(false)} style={{ alignSelf: 'center', padding: 10 }}><Text style={st.act}>Annuler</Text></Pressable>
          </Card>
        ) : null}
      </ScrollView>

      {/* Toujours sous le pouce ; Olos se tient à gauche, comme s'il posait la question */}
      <LinearGradient pointerEvents="none" colors={['rgba(9,8,12,0)', 'rgba(9,8,12,0.94)']} locations={[0, 0.5]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: barB + barH + 24 }} />
      <View style={{ position: 'absolute', left: typing ? 12 : 88, right: typing ? 68 : 12, bottom: barB }}>
        <BarHost typing={typing} nav={nav} />
      </View>
    </View>
  );
}

/** La barre « Qu'as-tu mangé ? » garde son texte ici : chaque lettre tapée ne redessine plus toute la page (étagère, repas, fioles). */
const BarHost = React.memo(function BarHost({ typing, nav }: { typing: boolean; nav: (to: string, p?: object) => void }) {
  const [bar, setBar] = useState('');
  const submit = () => { const t = bar.trim(); if (t) { nav('Ajouter', { q: t }); setBar(''); } };
  return <SmartBar value={bar} typing={typing} onChange={setBar} onSubmit={submit} onMic={() => nav('Dictée', { mode: 'repas' })} onCamera={() => nav('Photo')} onScan={() => nav('Scan')} />;
});

type View2 = 'journal' | 'cuisine';
/** L'onglet Journal a deux faces : ce qu'on a mangé, et la Cuisine pour préparer la suite. */
export default function Journal({ navigation, route }: any) {
  const ask = route?.params as { view?: View2; at?: number; frigo?: number } | undefined;
  const [view, setView] = useState<View2>(ask?.view ?? 'journal'), at = useRef(ask?.at);
  // une autre page demande une face précise (fin de recette, « Mon frigo », raccourci)
  if (ask?.at && at.current !== ask.at) { at.current = ask.at; if (ask.view && ask.view !== view) setView(ask.view); }
  const tabs = <Seg big value={view} options={[{ v: 'journal' as View2, l: 'Journal' }, { v: 'cuisine' as View2, l: 'Cuisine' }]} onChange={setView} style={{ marginBottom: 14 }} />;
  return view === 'cuisine' ? <Cuisine navigation={navigation} tabs={tabs} frigo={ask?.frigo} /> : <Notes navigation={navigation} tabs={tabs} />;
}

const st = StyleSheet.create({
  line: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
  food: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 54, paddingVertical: 7 },
  foodT: { color: c.text, fontFamily: font.medium, fontSize: 14.5 },
  kcal: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  unit: { color: '#B9B4C8', fontFamily: font.regular, fontSize: 12 },
  copy: { paddingVertical: 11, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  copyT: { color: c.text, fontFamily: font.medium, fontSize: 13 },
  act: { color: '#A7A1B8', fontFamily: font.medium, fontSize: 13 },
});
