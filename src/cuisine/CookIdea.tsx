import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { dish, picks } from '../lib/cuisine';
import { Icon } from '../icons';
import { PressScale, c, font } from '../ui';
import { DishImage, n0 } from './parts';
import { useCook } from './session';
import { useCuisine } from './useCuisine';

/** Sur l'accueil, à l'heure du repas : la recette conseillée, ou celle qui est en cours. */
export function CookIdea({ navigation, slotId, inline }: { navigation: any; slotId?: string; inline?: boolean }) {
  const q = useCuisine(slotId), going = useCook(), cd = going && dish(going.dish);
  const top = useMemo(() => picks(q.ctx(q.kind), q.kind)[0], [q]);
  const d = cd ?? top?.d; if (!d) return null;
  return (
    <PressScale scale={0.98} onPress={() => (cd ? navigation.navigate('Cuisiner') : navigation.navigate('Recette', { id: d.id, meal: q.slot }))} style={inline ? { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.09)' } : { flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: 20, borderWidth: 1, borderColor: cd ? 'rgba(233,184,114,0.45)' : 'rgba(255,255,255,0.09)', backgroundColor: 'rgba(21,19,27,0.94)', paddingVertical: 10, paddingLeft: 10, paddingRight: 14, marginBottom: 14 }}>
      <DishImage id={d.id} size={inline ? 44 : 66} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: cd ? c.amber : c.accentSoft, fontFamily: font.semi, fontSize: 12.5 }}>{cd ? 'Recette en cours' : 'À cuisiner maintenant'}</Text>
        <Text numberOfLines={2} style={{ color: c.text, fontFamily: font.semi, fontSize: 15, lineHeight: 20, marginTop: 1 }}>{d.name}</Text>
        <Text style={{ color: '#A7A1B8', fontFamily: font.regular, fontSize: 12.5, marginTop: 1 }}>{cd ? 'Reprendre où tu en étais' : `${d.min} min, ${n0(top!.p.kcal)} kcal, ${Math.round(top!.p.protein)} g de protéines`}</Text>
      </View>
      <Icon name="chevron" size={18} color={c.mute} />
    </PressScale>);
}
