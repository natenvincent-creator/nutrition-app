import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Rect, Stop, Text as SText } from 'react-native-svg';
import { c } from './ui';

/** Courbe de poids : points bruts + courbe de tendance lumineuse. */
export function LineChart({ data, width = 320, height = 160 }: { data: { w: number; t: number }[]; width?: number; height?: number }) {
  if (data.length < 2) return <View style={{ height: 40 }} />;
  const vals = data.flatMap((d) => [d.w, d.t]), lo = Math.min(...vals) - 0.5, hi = Math.max(...vals) + 0.5;
  const X = (i: number) => 8 + (i / (data.length - 1)) * (width - 16), Y = (v: number) => 10 + (1 - (v - lo) / (hi - lo)) * (height - 20);
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${X(i)},${Y(d.t)}`).join(' ');
  return (
    <Svg width={width} height={height}>
      <Defs><LinearGradient id="g" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.accent} stopOpacity="0.35" /><Stop offset="1" stopColor={c.accent} stopOpacity="0" /></LinearGradient></Defs>
      <Path d={`${path} L${X(data.length - 1)},${height} L${X(0)},${height} Z`} fill="url(#g)" />
      <Path d={path} stroke={c.accent} strokeWidth={7} opacity={0.25} fill="none" strokeLinecap="round" />
      <Path d={path} stroke={c.accentSoft} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {data.map((d, i) => <Circle key={i} cx={X(i)} cy={Y(d.w)} r={3} fill="#fff" opacity={0.85} />)}
      <SText x={8} y={12} fill={c.mute} fontSize={10}>{hi.toFixed(1)} kg</SText><SText x={8} y={height - 2} fill={c.mute} fontSize={10}>{lo.toFixed(1)} kg</SText>
    </Svg>);
}
/** Barres (calories/macros par jour) avec ligne d'objectif. */
export function BarChart({ values, labels, target, width = 320, height = 150, color = c.accent }: { values: number[]; labels: string[]; target?: number; width?: number; height?: number; color?: string }) {
  const max = Math.max(target ?? 0, ...values, 1) * 1.1, bw = (width - 16) / values.length;
  return (
    <Svg width={width} height={height}>
      {values.map((v, i) => { const h = (v / max) * (height - 28); return (
        <React.Fragment key={i}>
          <Rect x={8 + i * bw + bw * 0.18} y={height - 18 - h} width={bw * 0.64} height={h} rx={6} fill={color} opacity={0.9} />
          <SText x={8 + i * bw + bw / 2} y={height - 4} fill={c.mute} fontSize={10} textAnchor="middle">{labels[i]}</SText>
        </React.Fragment>); })}
      {target != null && <Line x1={8} x2={width - 8} y1={height - 18 - (target / max) * (height - 28)} y2={height - 18 - (target / max) * (height - 28)} stroke={c.ok} strokeDasharray="4 4" opacity={0.7} />}
    </Svg>);
}
