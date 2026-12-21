import { FoodBadge } from '../foodIcons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useStore } from '../store';
import { sum, today } from '../lib/nutrition';
import { hSuccess, hTap } from '../haptics';
import { Icon } from '../icons';
import { Btn, Card, H, Input, PressScale, T, c, font, s } from '../ui';
import { SerreJournal } from '../serrePages';
const JAR_COLORS = [c.accentSoft, c.amber, c.mint, c.cyan, c.indigo, c.coral];
import { useDay } from '../lib/day';
import { MealEntry } from '../types';
import { FluxRail } from '../flux';
import { EmptyState, PageHeader, alert } from '../kit';
import { AccountButton } from '../AccountButton';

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

/** Journal par repas personnalisables. Gestes : glisser à gauche = supprimer, à droite = dupliquer, appui long = modifier les grammes. */
export default function Journal({ navigation }: any) {
  const { meals, removeMeal, updateMeal, addMeal, slots, addSlot, removeSlot, setSlots } = useStore();
  const [name, setName] = useState('');
  const [day, setDay] = useState(today());
  const [edit, setEdit] = useState<{ id: string; v: string } | null>(null);
  const [rename, setRename] = useState<{ id: string; v: string } | null>(null);
  const { target } = useDay();
  const list = meals.filter((m) => m.date === day);
  const dup = (m: MealEntry) => { const { id, ...rest } = m; addMeal({ ...rest, date: day }); hSuccess(); };
  const copyYesterday = (slotId: string) => meals.filter((m) => m.date === shift(day, -1) && m.meal === slotId).forEach((m) => { const { id, ...rest } = m; addMeal({ ...rest, date: day }); });
  const hasYesterday = (slotId: string) => meals.some((m) => m.date === shift(day, -1) && m.meal === slotId);
  const regram = (m: MealEntry, g: number) => { const k = g / (m.grams || 1); updateMeal(m.id, { grams: g, kcal: Math.round(m.kcal * k), protein: +(m.protein * k).toFixed(1), carbs: +(m.carbs * k).toFixed(1), fat: +(m.fat * k).toFixed(1) }); };
  const tot = sum(list);
  // aliments récents (distincts), à glisser d'un geste dans un bocal
  const recent = useMemo(() => {
    const seen = new Set<string>(); const out: MealEntry[] = [];
    for (const m of [...meals].reverse().sort((a, b) => b.date.localeCompare(a.date))) { const k = m.name.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(m); } if (out.length >= 4) break; }
    return out;
  }, [meals]);
  const dropRecent = (slotId: string, key: string) => { const m = recent.find((x) => x.id === key); if (!m) return; const { id, ...rest } = m; addMeal({ ...rest, date: day, meal: slotId as any }); };
  const move = (i: number, d: number) => { const n = [...slots]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setSlots(n); hTap(); };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }}>
      <PageHeader title="Journal" sub={`${Math.round(tot.kcal).toLocaleString('fr-FR')} kcal sur ${Math.round(target.kcal).toLocaleString('fr-FR')}`} right={<AccountButton />} />
      <View style={[s.row, { marginBottom: 2, marginTop: 4 }]}>
        <PressScale onPress={() => setDay(shift(day, -1))} style={st.navBtn}><View style={{ transform: [{ rotate: '180deg' }] }}><Icon name="chevron" size={16} color={c.text} /></View></PressScale>
        <Text style={{ color: c.text, fontFamily: font.display, fontSize: 21 }}>{day === today() ? "Aujourd'hui" : (() => { const t = new Date(day + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); })()}</Text>
        <PressScale onPress={() => day < today() && setDay(shift(day, 1))} style={[st.navBtn, day >= today() && { opacity: 0.3 }] as any}><Icon name="chevron" size={16} color={c.text} /></PressScale>
      </View>
      <SerreJournal key={day} recent={recent.map((m) => ({ key: m.id, name: m.name, kcal: m.kcal }))} onDrop={dropRecent} total={tot.kcal} target={target.kcal} onJar={(id) => navigation.navigate('Ajouter', { meal: id, date: day })} jars={slots.map((x, i) => ({ id: x.id, name: x.name, color: JAR_COLORS[i % JAR_COLORS.length], kcal: sum(list.filter((m) => m.meal === x.id)).kcal }))} />
      {!list.length && <EmptyState icon="book" title={day === today() ? 'Aucun repas aujourd’hui' : 'Aucun repas ce jour-là'} body="Ajoute un repas pour suivre tes calories et tes macros." action="Ajouter un repas" onAction={() => navigation.navigate('Photo')} />}
      <FluxRail>
      {slots.map((slot, i) => {
        const items = list.filter((m) => m.meal === slot.id);
        const ss = sum(items);
        return (
          <Card key={slot.id}>
            <View style={s.row}>
              {rename?.id === slot.id
                ? <Input style={{ flex: 1 }} value={rename.v} autoFocus onChangeText={(v) => setRename({ id: slot.id, v })} onSubmitEditing={() => { setSlots((p) => p.map((x) => (x.id === slot.id ? { ...x, name: rename.v || x.name } : x))); setRename(null); }} />
                : <Pressable accessibilityHint="Appui long : options du repas" onLongPress={() => { hTap(); alert(slot.name, undefined, [
                    { text: 'Renommer', onPress: () => setRename({ id: slot.id, v: slot.name }) },
                    ...(i > 0 ? [{ text: 'Monter', onPress: () => move(i, -1) }] : []),
                    ...(i < slots.length - 1 ? [{ text: 'Descendre', onPress: () => move(i, 1) }] : []),
                    { text: 'Supprimer ce repas', style: 'destructive' as const, onPress: () => alert(`Supprimer « ${slot.name} » ?`, 'Le créneau disparaît de ta journée. Les aliments déjà notés restent dans ton historique.', [{ text: 'Supprimer', style: 'destructive', onPress: () => removeSlot(slot.id) }, { text: 'Annuler', style: 'cancel' }]) },
                    { text: 'Annuler', style: 'cancel' }]); }}><H>{slot.name}</H></Pressable>}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ color: c.text, fontFamily: font.num, fontSize: 22 }}>{Math.round(ss.kcal)}<Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5 }}> kcal</Text></Text>
                <PressScale scale={0.9} onPress={() => navigation.navigate('Ajouter', { meal: slot.id, date: day })} style={st.add}><Icon name="plus" size={16} color={c.accentSoft} /></PressScale>
              </View>
            </View>
            {items.map((m, idx) => (
              <ReanimatedSwipeable key={m.id} overshootLeft={false} overshootRight={false}
                renderRightActions={(p) => <SwipeAction progress={p} side="right"><Icon name="trash" color={c.bad} /></SwipeAction>}
                renderLeftActions={(p) => <SwipeAction progress={p} side="left"><Icon name="copy" color={c.accentSoft} glow /></SwipeAction>}
                onSwipeableOpen={(dir) => { if (dir === 'left') { dup(m); } else { hTap(); removeMeal(m.id); } }}>
                <Pressable onLongPress={() => setEdit({ id: m.id, v: String(m.grams) })} style={[s.row, { borderTopWidth: idx ? 1 : 0, borderTopColor: 'rgba(255,255,255,0.07)', paddingVertical: 8 }]}>
                  <View style={{ marginRight: 10 }}><FoodBadge name={m.name} size={34} /></View><View style={{ flex: 1 }}><T>{m.name}</T><T mute size={12}>{m.grams} g · P{m.protein} G{m.carbs} L{m.fat}</T></View><Text style={{ color: c.text, fontFamily: font.num, fontSize: 17 }}>{m.kcal}<Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11 }}> kcal</Text></Text>
                </Pressable>
              </ReanimatedSwipeable>))}
            {edit && items.some((m) => m.id === edit.id) && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Input style={{ flex: 1 }} keyboardType="numeric" value={edit.v} onChangeText={(v) => setEdit({ id: edit.id, v })} />
                <Btn small title="OK" onPress={() => { const m = items.find((x) => x.id === edit.id); if (m && +edit.v > 0) regram(m, +edit.v); setEdit(null); }} />
              </View>)}
            {!items.length && hasYesterday(slot.id) && (
              <Pressable hitSlop={8} onPress={() => { hTap(); copyYesterday(slot.id); }} style={{ marginTop: 6 }}><Text style={st.act}>Reprendre le repas d'hier</Text></Pressable>)}
          </Card>);
      })}
      </FluxRail>
      <Card>
        <H>Nouveau repas</H>
        <Input placeholder="Ex. Pré-training, Post-training" value={name} onChangeText={setName} />
        <Btn title="Créer le créneau" onPress={() => { if (name.trim()) { addSlot(name.trim()); setName(''); } }} />
        <T mute>Glisser un aliment : à droite pour le dupliquer, à gauche pour le supprimer. Appui long sur un aliment : modifier les grammes. Appui long sur un repas : renommer, déplacer ou supprimer.</T>
      </Card>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  navBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.03)' },
  add: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(201,184,255,0.4)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(201,184,255,0.08)' },
  act: { color: '#A7A1B8', fontFamily: font.medium, fontSize: 12.5 },
});
