import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { FoodBadge } from './foodIcons';
import { Food } from './types';

/** Photo du produit (Open Food Facts) quand elle existe, sinon l'illustration Olos (trait fin LED) de sa catégorie. */
export function FoodThumb({ food, size = 52 }: { food: Pick<Food, 'name' | 'image'>; size?: number }) {
  const [bad, setBad] = useState(false);
  if (!food.image || bad) return <FoodBadge name={food.name} size={size} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: '#fff', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
      <Image source={{ uri: food.image }} style={{ width: '100%', height: '100%' }} resizeMode="contain" onError={() => setBad(true)} />
    </View>
  );
}
const NS: Record<string, string> = { A: '#1F9D55', B: '#7CB342', C: '#F2B705', D: '#F57C00', E: '#E53935' };
export const NutriDot = ({ grade }: { grade?: string }) => grade ? (
  <View style={{ width: 18, height: 18, borderRadius: 5, backgroundColor: NS[grade] ?? '#777', alignItems: 'center', justifyContent: 'center', marginLeft: 6 }}>
    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{grade}</Text>
  </View>) : null;
