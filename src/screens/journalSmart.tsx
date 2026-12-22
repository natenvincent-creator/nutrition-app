import React from 'react';
import { Pressable, ScrollView as RNScroll, Text, TextInput, View } from 'react-native';
import { Icon } from './../icons';
import { Habit } from '../lib/habits';
import { c, font } from '../ui';
import { hTap } from '../haptics';

/** Barre unique du Journal : on écrit la phrase, ou on dicte, photographie, scanne. */
export function SmartBar({ value, onChange, onSubmit, onMic, onCamera, onScan }: { value: string; onChange: (v: string) => void; onSubmit: () => void; onMic: () => void; onCamera: () => void; onScan: () => void }) {
  const ib = { width: 40, height: 40, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ borderRadius: 18, backgroundColor: 'rgba(155,123,255,0.09)', borderWidth: 1, borderColor: 'rgba(185,163,255,0.4)', paddingLeft: 14, paddingRight: 4, paddingTop: 8, paddingBottom: 4, marginTop: 6 }}>
      <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 11.5, letterSpacing: 0.3 }}>QU'AS-TU MANGÉ ?</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TextInput value={value} onChangeText={onChange} onSubmitEditing={onSubmit} returnKeyType="search" placeholder="2 œufs, 80 g de pain, un yaourt…" placeholderTextColor="#7E7A92" style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 16, paddingVertical: 8 }} />
        <Pressable accessibilityLabel="Dicter mon repas" onPress={() => { hTap(); onMic(); }} style={ib}><Icon name="mic" size={22} color={c.accentSoft} /></Pressable>
        <Pressable accessibilityLabel="Photographier mon repas" onPress={() => { hTap(); onCamera(); }} style={ib}><Icon name="camera" size={22} color={c.accentSoft} /></Pressable>
        <Pressable accessibilityLabel="Scanner un code-barres" onPress={() => { hTap(); onScan(); }} style={ib}><Icon name="barcode" size={22} color={c.accentSoft} /></Pressable>
      </View>
    </View>);
}

/** Aliments habituels du repas : un appui = ajouté avec ta quantité habituelle. */
export function HabitRow({ habits, onAdd, onMore }: { habits: Habit[]; onAdd: (h: Habit) => void; onMore: (h: Habit) => void }) {
  if (!habits.length) return null;
  return (
    <RNScroll horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: -4 }} contentContainerStyle={{ paddingHorizontal: 4, gap: 8 }} keyboardShouldPersistTaps="handled">
      {habits.map((h) => (
        <Pressable key={h.key} accessibilityLabel={`Ajouter ${h.label} de ${h.name}`} accessibilityHint="Appui long : choisir une autre quantité" onPress={() => onAdd(h)} onLongPress={() => onMore(h)}
          style={({ pressed }) => ({ paddingVertical: 8, paddingHorizontal: 11, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(185,163,255,0.35)', backgroundColor: pressed ? 'rgba(155,123,255,0.4)' : 'rgba(155,123,255,0.1)' })}>
          <Text numberOfLines={1} style={{ color: c.text, fontFamily: font.semi, fontSize: 13.5, maxWidth: 150 }}>{h.name.split(',')[0]}</Text>
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5 }}>{h.label} · {h.kcal} kcal</Text>
        </Pressable>))}
    </RNScroll>);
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

/** Repas habituel détecté : un seul bouton pour le noter. */
export function HabitualCard({ names, kcal, protein, onAdd }: { names: string; kcal: number; protein: number; onAdd: () => void }) {
  return (
    <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(185,163,255,0.45)', backgroundColor: 'rgba(155,123,255,0.07)', padding: 11 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 11, letterSpacing: 0.3 }}>TON REPAS HABITUEL</Text>
        <Text numberOfLines={2} style={{ color: '#D9D3EC', fontFamily: font.regular, fontSize: 13, marginTop: 2 }}>{names} · {kcal} kcal · {protein} g de protéines</Text>
      </View>
      <Pressable accessibilityLabel="Ajouter mon repas habituel" onPress={() => { hTap(); onAdd(); }} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#9B7BFF' }}><Text style={{ color: '#0C0B14', fontFamily: font.semi, fontSize: 13.5 }}>Ajouter</Text></Pressable>
    </View>);
}
