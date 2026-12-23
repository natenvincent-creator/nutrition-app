import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

/** Grande cloche de verre sur socle d'acier, éclairée d'une seule couleur. Dessin fixe ; le contenu se pose dedans (base à `BASE` du haut). */
export const DOME_BASE = 0.93;
const Glass = memo(function Glass({ w, h, col }: { w: number; h: number; col: string }) {
  const x = w * 0.055, X = w - x, y = h * DOME_BASE, r = (X - x) / 2, top = 6;
  const d = `M${x} ${y} V${top + r * 0.95} C${x} ${top + r * 0.38} ${x + r * 0.42} ${top} ${w / 2} ${top} C${X - r * 0.42} ${top} ${X} ${top + r * 0.38} ${X} ${top + r * 0.95} V${y}Z`;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <RadialGradient id="dw" cx="50%" cy="55%" rx="58%" ry="52%"><Stop offset="0" stopColor={col} stopOpacity={0.34} /><Stop offset="0.6" stopColor={col} stopOpacity={0.1} /><Stop offset="1" stopColor={col} stopOpacity={0} /></RadialGradient>
        <LinearGradient id="dg" x1="0" x2="1" y1="0" y2="0"><Stop offset="0" stopColor="#E9DFFF" stopOpacity={0.05} /><Stop offset="0.8" stopColor="#E9DFFF" stopOpacity={0.02} /><Stop offset="1" stopColor="#E9DFFF" stopOpacity={0.12} /></LinearGradient>
        <LinearGradient id="de" x1="0" x2="1" y1="1" y2="0"><Stop offset="0" stopColor="#E9DFFF" stopOpacity={0.25} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.8} /></LinearGradient>
        <LinearGradient id="ds" x1="0" x2="1" y1="0" y2="0"><Stop offset="0" stopColor="#38344A" /><Stop offset="0.5" stopColor="#D9CFF2" /><Stop offset="1" stopColor="#4A4560" /></LinearGradient>
      </Defs>
      <Rect width={w} height={h} fill="url(#dw)" />
      <Path d={d} fill="url(#dg)" stroke="url(#de)" strokeWidth={1.2} />
      <Path d={`M${X - 14} ${top + r * 1.05} V${y - 50}`} stroke="#fff" strokeOpacity={0.16} strokeWidth={5} strokeLinecap="round" />
      <Ellipse cx={w / 2} cy={y - 2} rx={w * 0.4} ry={7} fill="#000" opacity={0.35} />
      <Rect x={w * 0.025} y={y} width={w * 0.95} height={12} rx={6} fill="url(#ds)" /><Rect x={w * 0.045} y={y} width={w * 0.91} height={1.2} rx={0.6} fill="#fff" opacity={0.5} />
    </Svg>);
});

export function Dome({ w, h, col, children }: { w: number; h: number; col: string; children?: React.ReactNode }) {
  return <View style={{ width: w, height: h, marginBottom: 14 }}><View pointerEvents="none" style={StyleSheet.absoluteFill}><Glass w={w} h={h} col={col} /></View>{children}</View>;
}
