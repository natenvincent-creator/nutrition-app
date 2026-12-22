import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useStore } from '../store';
import { Card, c, font, s } from '../ui';
import { PageHeader } from '../kit';
import { FoodBadge } from '../foodIcons';
import { PRICES, costFor20g, gramsFor20g } from '../data/proteinPrices';
import { hTap } from '../haptics';

const eur = (v: number) => `${v.toFixed(2).replace('.', ',')} €`;

/** « Protéines pas chères » : le coût de 20 g de protéines selon l'aliment, du moins cher au plus cher. Les prix au kilo se modifient d'un appui. */
export default function ProteinPrices() {
  const { settings, setSettings } = useStore();
  const over = settings.proteinPrices ?? {};
  const rows = useMemo(() => PRICES.map((p) => { const price = over[p.id] ?? p.pricePerKg; return { p, price, cost: costFor20g({ pricePerKg: price, protein100: p.protein100 }), edited: over[p.id] != null }; }).sort((a, b) => a.cost - b.cost), [settings.proteinPrices]);
  const max = Math.max(...rows.map((r) => r.cost));
  const [edit, setEdit] = useState<string | null>(null), [val, setVal] = useState('');
  const save = (id: string) => {
    const v = parseFloat(val.replace(',', '.'));
    if (v > 0 && v < 500) setSettings({ ...settings, proteinPrices: { ...over, [id]: v } });
    setEdit(null);
  };
  const reset = (id: string) => { const { [id]: _x, ...rest } = over; setSettings({ ...settings, proteinPrices: rest }); setEdit(null); };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }} keyboardShouldPersistTaps="handled">
      <PageHeader title="Protéines pas chères" sub="Coût de 20 g de protéines" />
      <Text style={{ color: c.amber, fontFamily: font.semi, fontSize: 12.5, marginHorizontal: 20, marginBottom: 8 }}>Prix moyens indicatifs, pas des prix en direct. Corrige-les avec ceux de ton magasin.</Text>
      <Card pad={14}>
        {rows.map((r, i) => {
          const col = r.cost < 0.4 ? c.mint : r.cost < 0.8 ? c.amber : c.coral;
          return (
            <Animated.View key={r.p.id} entering={FadeInDown.delay(Math.min(i, 10) * 50).duration(280)}>
              <Pressable onPress={() => { hTap(); setEdit(edit === r.p.id ? null : r.p.id); setVal(String(r.price).replace('.', ',')); }} style={{ paddingVertical: 8, borderTopWidth: i ? 0.5 : 0, borderTopColor: 'rgba(255,255,255,0.08)' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <FoodBadge name={r.p.name} size={36} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 14.5 }}>{r.p.name}</Text>
                      <Text style={{ color: col, fontFamily: font.semi, fontSize: 14.5 }}>{eur(r.cost)}</Text>
                    </View>
                    <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden', marginTop: 5 }}><View style={{ width: `${(r.cost / max) * 100}%`, height: 6, borderRadius: 3, backgroundColor: col }} /></View>
                    <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 3 }}>{gramsFor20g(r.p)} g pour 20 g de protéines · {eur(r.price)} le kilo{r.p.note ? ` (${r.p.note})` : ''}{r.edited ? ' · prix modifié' : ''}</Text>
                  </View>
                </View>
                {edit === r.p.id && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                    <TextInput value={val} onChangeText={setVal} keyboardType="decimal-pad" autoFocus style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 15, borderWidth: 1, borderColor: 'rgba(185,163,255,0.4)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }} />
                    <Text style={{ color: c.mute, fontFamily: font.regular }}>€ / kg</Text>
                    <Pressable onPress={() => save(r.p.id)} style={{ paddingVertical: 9, paddingHorizontal: 16, borderRadius: 999, backgroundColor: c.light }}><Text style={{ color: c.ink, fontFamily: font.semi }}>OK</Text></Pressable>
                    {r.edited && <Pressable onPress={() => reset(r.p.id)}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13 }}>Rétablir</Text></Pressable>}
                  </View>)}
              </Pressable>
            </Animated.View>);
        })}
      </Card>
      <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginHorizontal: 20 }}>Ordres de grandeur en grande surface en France. Appuie sur un aliment pour mettre ton prix.</Text>
    </ScrollView>);
}
