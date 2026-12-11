import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { T, c } from './ui';

/** Anneau de progression. Au-delà de 100 % l'anneau reste plein. */
export function Ring({ value, target, size, stroke, color, label, sub }: { value: number; target: number; size: number; stroke: number; color: string; label: string; sub?: string }) {
  const r = (size - stroke) / 2, len = 2 * Math.PI * r, pct = target ? Math.min(1, value / target) : 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#23232F" strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${len * pct} ${len}`} />
      </Svg>
      <T>{label}</T>{sub ? <T mute>{sub}</T> : null}
    </View>
  );
}
