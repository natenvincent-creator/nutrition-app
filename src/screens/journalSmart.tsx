import React from 'react';
import { Pressable, ScrollView as RNScroll, Text, TextInput, View } from 'react-native';
import { Icon } from './../icons';
import { Habit } from '../lib/habits';
import { c, font } from '../ui';
import { hTap } from '../haptics';

/** Barre unique du Journal, toujours sous le pouce, à côté d'Olos : on écrit la phrase, ou on dicte, photographie, scanne. */
export function SmartBar({ value, onChange, onSubmit, onMic, onCamera, onScan, typing }: { value: string; onChange: (v: string) => void; onSubmit: () => void; onMic: () => void; onCamera: () => void; onScan: () => void; typing?: boolean }) {
  const ib = { width: 42, height: 48, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ height: 52, borderRadius: 18, borderBottomLeftRadius: typing ? 18 : 6, backgroundColor: '#15131E', borderWidth: 1, borderColor: 'rgba(185,163,255,0.5)', paddingLeft: 14, paddingRight: 2, flexDirection: 'row', alignItems: 'center' }}>
      <TextInput accessibilityLabel="Qu'as-tu mangé ?" value={value} onChangeText={onChange} onSubmitEditing={onSubmit} returnKeyType="search" placeholder={typing ? '2 œufs, 80 g de pain…' : "Qu'as-tu mangé ?"} placeholderTextColor="#B9B4C8" style={{ flex: 1, minWidth: 0, color: c.text, fontFamily: font.regular, fontSize: 15, paddingVertical: 0, height: 48 }} />
      {value.trim() ? <Pressable accessibilityRole="button" accessibilityLabel="Chercher" onPress={() => { hTap(); onSubmit(); }} style={ib}><Icon name="search" size={21} color={c.accentSoft} /></Pressable> : <>
        <Pressable accessibilityRole="button" accessibilityLabel="Dicter mon repas" onPress={() => { hTap(); onMic(); }} style={ib}><Icon name="mic" size={21} color="#D9CCFF" /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Photographier mon repas" onPress={() => { hTap(); onCamera(); }} style={ib}><Icon name="camera" size={21} color="#D9CCFF" /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Scanner un code-barres" onPress={() => { hTap(); onScan(); }} style={ib}><Icon name="barcode" size={21} color="#D9CCFF" /></Pressable>
      </>}
    </View>);
}

/** Aliments habituels du repas : un appui = ajouté avec ta quantité habituelle. */
export function HabitRow({ habits, onAdd, onMore }: { habits: Habit[]; onAdd: (h: Habit) => void; onMore: (h: Habit) => void }) {
  if (!habits.length) return null;
  return (
    <View style={{ marginTop: 12 }}>
    <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>Souvent à ce repas. Un appui l'ajoute, un appui long change la quantité.</Text>
    <RNScroll overScrollMode="never" horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8, marginHorizontal: -4 }} contentContainerStyle={{ paddingHorizontal: 4, gap: 8 }} keyboardShouldPersistTaps="handled">
      {habits.map((h) => (
        <Pressable key={h.key} accessibilityLabel={`Ajouter ${h.label} de ${h.name}`} accessibilityHint="Appui long : choisir une autre quantité" onPress={() => onAdd(h)} onLongPress={() => onMore(h)}
          style={({ pressed }) => ({ paddingVertical: 8, paddingHorizontal: 11, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(185,163,255,0.35)', backgroundColor: pressed ? 'rgba(155,123,255,0.4)' : 'rgba(155,123,255,0.1)' })}>
          <Text numberOfLines={1} style={{ color: c.text, fontFamily: font.semi, fontSize: 13.5, maxWidth: 150 }}>{h.name.split(',')[0]}</Text>
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5 }}>{h.label}, {h.kcal} kcal</Text>
        </Pressable>))}
    </RNScroll>
    </View>);
}

/** Correction de la dernière quantité ajoutée, quelques secondes. */
export function UndoPill({ label, onMinus, onPlus, onUndo }: { label: string; onMinus: () => void; onPlus: () => void; onUndo: () => void }) {
  const b = { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', marginTop: 10, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#17142A', borderWidth: 1, borderColor: 'rgba(185,163,255,0.35)' }}>
      <Pressable accessibilityLabel="Moins" onPress={onMinus} style={b}><Text style={{ color: c.text, fontSize: 20, lineHeight: 22 }}>−</Text></Pressable>
      <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14.5 }}>{label}</Text>
      <Pressable accessibilityLabel="Plus" onPress={onPlus} style={b}><Text style={{ color: c.text, fontSize: 20, lineHeight: 22 }}>+</Text></Pressable>
      <Pressable hitSlop={8} onPress={onUndo}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13 }}>Annuler</Text></Pressable>
    </View>);
}
