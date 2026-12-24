import React from 'react';
import Svg, { Defs, LinearGradient, Rect, Stop, Text as SText } from 'react-native-svg';
import { c, font } from '../ui';

/** Volume soulevé par séance : une colonne par séance depuis zéro, la plus récente allumée. */
export function VolumeBars({ pts, width, height = 156 }: { pts: { label: string; v: number }[]; width: number; height?: number }) {
  const max = Math.max(1, ...pts.map((p) => p.v)), step = width / pts.length, w = Math.min(26, step * 0.62), B = height - 24, T = 26, last = pts.length - 1;
  const x = (i: number) => step * i + (step - w) / 2, h = (v: number) => Math.max(3, (v / max) * (B - T));
  return (
    <Svg width={width} height={height} accessibilityLabel={`Dernière séance : ${pts[last].v} kilos soulevés`}>
      <Defs>
        <LinearGradient id="vb" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#7E76A6" /><Stop offset="1" stopColor="#2E2A42" /></LinearGradient>
        <LinearGradient id="vl" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#EFE8FF" /><Stop offset="0.3" stopColor="#A98CFF" /><Stop offset="1" stopColor="#5B3BC4" /></LinearGradient>
      </Defs>
      {pts.map((p, i) => <Rect key={i} x={x(i)} y={B - h(p.v)} width={w} height={h(p.v)} rx={4} fill={i === last ? 'url(#vl)' : 'url(#vb)'} />)}
      <Rect x={0} y={B} width={width} height={2} rx={1} fill="#8B90A1" />
      <SText x={Math.min(width, x(last) + w)} y={B - h(pts[last].v) - 8} fill="#fff" fontFamily={font.semi} fontSize={13} textAnchor="end">{pts[last].v.toLocaleString('fr-FR')} kg</SText>
      <SText x={0} y={height - 5} fill={c.mute} fontFamily={font.regular} fontSize={11.5}>{pts[0].label}</SText><SText x={width} y={height - 5} fill={c.mute} fontFamily={font.regular} fontSize={11.5} textAnchor="end">{pts[last].label}</SText>
    </Svg>);
}
