import { FoodBadge } from '../foodIcons';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useStore } from '../store';
import { sum, today } from '../lib/nutrition';
import { hSuccess, hTap } from '../haptics';
import { Icon } from '../icons';
import { Btn, Card, Chip, H, Input, T, c, s } from '../ui';
import { MealEntry } from '../types';
import { FluxRail } from '../flux';

/** Fond d'action révélé seulement pendant le glissement (transparent au repos, donc la ligne reste sur le verre de la carte). */
function SwipeAction({ progress, side, children }: { progress: SharedValue<number>; side: 'left' | 'right'; children: React.ReactNode }) {
  const st = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0, 0.25, 1], [0, 0.55, 1], Extrapolation.CLAMP) }));
  const tint = side === 'left' ? 'rgba(139,92,246,0.18)' : 'rgba(239,68,68,0.16)';
  return (
    <Animated.View style={[{ justifyContent: 'center', paddingHorizontal: 20, borderRadius: 12, backgroundColor: tint, borderWidth: 1, borderColor: side === 'left' ? 'rgba(167,139,250,0.35)' : 'rgba(239,68,68,0.35)', alignItems: 'center', marginVertical: 2 }, st]}>
      {children}
    </Animated.View>);
}

const shift = (d: string, n: number) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

/** Journal par repas personnalisables. Gestes : glisser à gauche = supprimer, à droite = dupliquer, appui long = modifier les grammes. */
export default function Journal({ navigation }: any) {
  const { meals, removeMeal, updateMeal, addMeal, slots, addSlot, removeSlot, setSlots } = useStore();
  const [name, setName] = useState('');
  const [day, setDay] = useState(today());
  const [edit, setEdit] = useState<{ id: string; v: string } | null>(null);
  const [rename, setRename] = useState<{ id: string; v: string } | null>(null);
  const list = meals.filter((m) => m.date === day);
  const dup = (m: MealEntry) => { const { id, ...rest } = m; addMeal({ ...rest, date: today() }); hSuccess(); };
  const copyYesterday = (slotId: string) => meals.filter((m) => m.date === shift(day, -1) && m.meal === slotId).forEach((m) => { const { id, ...rest } = m; addMeal({ ...rest, date: day }); });
  const regram = (m: MealEntry, g: number) => { const k = g / (m.grams || 1); updateMeal(m.id, { grams: g, kcal: Math.round(m.kcal * k), protein: +(m.protein * k).toFixed(1), carbs: +(m.carbs * k).toFixed(1), fat: +(m.fat * k).toFixed(1) }); };
  const tot = sum(list);
  const move = (i: number, d: number) => { const n = [...slots]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setSlots(n); hTap(); };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={[s.row, { marginBottom: 8 }]}>
        <Pressable onPress={() => setDay(shift(day, -1))}><T color={c.accentSoft}>‹ Veille</T></Pressable>
        <T bold>{day === today() ? "Aujourd'hui" : new Date(day + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} · {Math.round(tot.kcal)} kcal</T>
        <Pressable onPress={() => day < today() && setDay(shift(day, 1))}><T color={c.accentSoft}>Suite ›</T></Pressable>
      </View>
      <FluxRail>
      {slots.map((slot, i) => {
        const items = list.filter((m) => m.meal === slot.id);
        const st = sum(items);
        return (
          <Card key={slot.id}>
            <View style={s.row}>
              {rename?.id === slot.id
                ? <Input style={{ flex: 1 }} value={rename.v} autoFocus onChangeText={(v) => setRename({ id: slot.id, v })} onSubmitEditing={() => { setSlots((p) => p.map((x) => (x.id === slot.id ? { ...x, name: rename.v || x.name } : x))); setRename(null); }} />
                : <Pressable onLongPress={() => setRename({ id: slot.id, v: slot.name })}><H>{slot.name}</H></Pressable>}
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <T mute>{Math.round(st.kcal)} kcal  </T>
                <Pressable onPress={() => navigation.navigate('Ajouter', { meal: slot.id })} hitSlop={10}><Icon name="plus" size={22} color={c.accentSoft} glow /></Pressable>
              </View>
            </View>
            {items.map((m, idx) => (
              <ReanimatedSwipeable key={m.id} overshootLeft={false} overshootRight={false}
                renderRightActions={(p) => <SwipeAction progress={p} side="right"><Icon name="trash" color={c.bad} /></SwipeAction>}
                renderLeftActions={(p) => <SwipeAction progress={p} side="left"><Icon name="copy" color={c.accentSoft} glow /></SwipeAction>}
                onSwipeableOpen={(dir) => { if (dir === 'left') { dup(m); } else { hTap(); removeMeal(m.id); } }}>
                <Pressable onLongPress={() => setEdit({ id: m.id, v: String(m.grams) })} style={[s.row, { borderTopWidth: idx ? 1 : 0, borderTopColor: 'rgba(255,255,255,0.07)', paddingVertical: 8 }]}>
                  <View style={{ marginRight: 10 }}><FoodBadge name={m.name} size={34} /></View><View style={{ flex: 1 }}><T>{m.name}</T><T mute size={12}>{m.grams} g · P{m.protein} G{m.carbs} L{m.fat}</T></View><T bold>{m.kcal} kcal</T>
                </Pressable>
              </ReanimatedSwipeable>))}
            {edit && items.some((m) => m.id === edit.id) && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Input style={{ flex: 1 }} keyboardType="numeric" value={edit.v} onChangeText={(v) => setEdit({ id: edit.id, v })} />
                <Btn small title="OK" onPress={() => { const m = items.find((x) => x.id === edit.id); if (m && +edit.v > 0) regram(m, +edit.v); setEdit(null); }} />
              </View>)}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', marginTop: 6 }}>
              <Chip label="Dupliquer la veille" onPress={() => copyYesterday(slot.id)} />
              <Chip label="↑" onPress={() => move(i, -1)} /><Chip label="↓" onPress={() => move(i, 1)} />
              <Chip label="Supprimer le repas" onPress={() => removeSlot(slot.id)} />
            </View>
          </Card>);
      })}
      </FluxRail>
      <Card>
        <H>Nouveau repas</H>
        <Input placeholder="Ex. Pré-training, Post-training" value={name} onChangeText={setName} />
        <Btn title="Créer le créneau" onPress={() => { if (name.trim()) { addSlot(name.trim()); setName(''); } }} />
        <T mute>Glisser une ligne : à droite = dupliquer, à gauche = supprimer. Appui long : modifier les grammes (ou renommer un repas).</T>
      </Card>
    </ScrollView>
  );
}
