import React from 'react';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SText } from 'react-native-svg';
import { c, font } from '../ui';
import { fnum, frDate } from '../lib/suivi';

export type WPoint = { date: string; w: number; t: number };

/**
 * Courbe de poids de la page Poids : la tendance lissée en trait plein sous une nappe de sève,
 * les pesées du jour en points, l'objectif en pointillés. L'échelle suit les dates réelles.
 */
export function WeightCurve({ pts, width, height = 190, target }: { pts: WPoint[]; width: number; height?: number; target?: number }) {
  if (pts.length < 2) return null;
  // l'échelle suit les pesées : un objectif lointain ne doit pas écraser la courbe ; il s'affiche en bord de cadre s'il est hors champ
  const vals = pts.flatMap((p) => [p.w, p.t]);
  const pad = Math.max(0.4, (Math.max(...vals) - Math.min(...vals)) * 0.18), lo = Math.min(...vals) - pad, hi = Math.max(...vals) + pad;
  const inside = target != null && target >= lo && target <= hi;
  const t0 = +new Date(pts[0].date + 'T12:00:00'), t1 = +new Date(pts[pts.length - 1].date + 'T12:00:00'), span = Math.max(1, t1 - t0);
  const L = 12, R = width - 12, T = 14, B = height - 26;
  const X = (d: string) => L + ((+new Date(d + 'T12:00:00') - t0) / span) * (R - L);
  const Y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (B - T);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.date).toFixed(1)},${Y(p.t).toFixed(1)}`).join(' ');
  const area = `${line} L${X(pts[pts.length - 1].date).toFixed(1)},${B} L${X(pts[0].date).toFixed(1)},${B}Z`;
  const last = pts[pts.length - 1], lx = X(last.date), ly = Y(last.t);
  const tag = `Tendance ${fnum(last.t)} kg`;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="wc" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#8E6BFF" stopOpacity={0.42} /><Stop offset="1" stopColor="#8E6BFF" stopOpacity={0} /></LinearGradient>
      </Defs>
      {[0, 1, 2, 3].map((i) => <Line key={i} x1={L} x2={R} y1={T + ((B - T) * i) / 3} y2={T + ((B - T) * i) / 3} stroke="rgba(255,255,255,0.06)" />)}
      {target != null && !inside && <SText x={R} y={target > hi ? T + 2 : B - 4} fill="#F0ECFA" fontFamily={font.regular} fontSize={11.5} textAnchor="end">{`Objectif ${fnum(target)} kg ${target > hi ? '▲' : '▼'}`}</SText>}
      {target != null && inside && <>
        <Line x1={L} x2={R} y1={Y(target)} y2={Y(target)} stroke="#F0ECFA" strokeOpacity={0.7} strokeDasharray="2 5" strokeWidth={1.4} />
        <SText x={R} y={Y(target) - 5} fill="#F0ECFA" fontFamily={font.regular} fontSize={11.5} textAnchor="end">Objectif {fnum(target)} kg</SText>
      </>}
      <Path d={area} fill="url(#wc)" />
      {pts.length <= 70 && pts.slice(0, -1).map((p) => <Circle key={p.date} cx={X(p.date)} cy={Y(p.w)} r={2.4} fill="#CFC4F5" fillOpacity={0.55} />)}
      <Path d={line} stroke="#C3AEFF" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={lx} cy={ly} r={9} fill="#8E6BFF" fillOpacity={0.22} /><Circle cx={lx} cy={ly} r={4.6} fill="#fff" />
      <SText x={Math.min(lx, R)} y={Math.max(12, ly - 16)} fill="#fff" fontFamily={font.semi} fontSize={12.5} textAnchor="end">{tag}</SText>
      <SText x={L} y={height - 7} fill={c.mute} fontFamily={font.regular} fontSize={11}>{frDate(pts[0].date)}</SText>
      <SText x={R} y={height - 7} fill={c.mute} fontFamily={font.regular} fontSize={11} textAnchor="end">{frDate(last.date)}</SText>
    </Svg>);
}
