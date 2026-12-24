import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SText } from 'react-native-svg';
import { Card, PressScale, c, font } from '../ui';

/** Dessins des grosses tuiles des accueils Sport et Progrès : traits fins, une seule lueur qui respire quelques secondes. */
export const ART_H = 92;
type P = { color: string };

const W = 160;
/** Trait lumineux : un large halo discret sous un trait fin. */
const Glow = ({ d, color, w = 1.6, o = 1, dash }: { d: string; color: string; w?: number; o?: number; dash?: string }) => (
  <G>
    <Path d={d} stroke={color} strokeWidth={w * 4.5} strokeOpacity={0.1 * o} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <Path d={d} stroke={color} strokeWidth={w} strokeOpacity={o} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} />
  </G>);
const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
};

export function Creer({ color }: P) {
  return (
    <Svg width="100%" height={ART_H} viewBox={`0 0 ${W} 92`}>
      <Glow d="M52 12h44a6 6 0 016 6v56a6 6 0 01-6 6H58a6 6 0 01-6-6z" color={color} o={0.85} />
      {[0, 1, 2].map((i) => (<G key={i}>
        <Circle cx={63} cy={30 + i * 16} r={3.2} stroke={color} strokeWidth={1.2} fill="none" strokeOpacity={0.9} />
        <Line x1={72} y1={30 + i * 16} x2={i === 2 ? 84 : 92} y2={30 + i * 16} stroke="#F2F0F7" strokeWidth={1.4} strokeOpacity={0.5 - i * 0.1} strokeLinecap="round" />
      </G>))}
      <Circle cx={110} cy={68} r={15} fill="#150F22" stroke={c.light} strokeWidth={1.4} />
      <Glow d="M110 61v14M103 68h14" color={c.light} w={1.8} />
    </Svg>);
}
export function MesSeances({ color }: P) {
  return (
    <Svg width="100%" height={ART_H} viewBox={`0 0 ${W} 92`}>
      <G rotation={-13} origin="80, 86"><Rect x={52} y={14} width={50} height={64} rx={7} stroke={color} strokeOpacity={0.35} strokeWidth={1.2} fill="#14111f" /></G>
      <G rotation={11} origin="80, 86"><Rect x={58} y={12} width={50} height={64} rx={7} stroke={color} strokeOpacity={0.55} strokeWidth={1.2} fill="#16132a" /></G>
      <Rect x={55} y={10} width={50} height={66} rx={7} stroke={color} strokeWidth={1.4} fill="#1b1733" />
      <Glow d="M66 43h28M70 36v14M90 36v14M66 38v10M94 38v10" color={c.light} w={1.8} />
      <Line x1={66} y1={62} x2={94} y2={62} stroke={color} strokeWidth={1.3} strokeOpacity={0.6} strokeLinecap="round" />
      <Line x1={66} y1={68} x2={82} y2={68} stroke="#F2F0F7" strokeWidth={1.3} strokeOpacity={0.3} strokeLinecap="round" />
    </Svg>);
}
export function Recup({ color, pct }: P & { pct: number }) {
  const a1 = 135 + 270 * Math.max(0.04, Math.min(1, pct));
  return (
    <Svg width="100%" height={ART_H} viewBox={`0 0 ${W} 92`}>
      <Path d={arc(80, 48, 34, 135, 405)} stroke="#ffffff" strokeOpacity={0.09} strokeWidth={5} fill="none" strokeLinecap="round" />
      <Glow d={arc(80, 48, 34, 135, a1)} color={color} w={4} />
      <Glow d="M80 34c9 11 13 17 13 23a13 13 0 01-26 0c0-6 4-12 13-23z" color={c.light} w={1.5} o={0.9} />
      <Path d="M72 58c3 3 13 3 16 0" stroke={color} strokeWidth={1.2} strokeOpacity={0.7} fill="none" strokeLinecap="round" />
    </Svg>);
}
export function Semaine({ color, days }: P & { days: { done: boolean; plan: boolean; today: boolean; letter: string }[] }) {
  return (
    <Svg width="100%" height={ART_H} viewBox={`0 0 ${W} 92`}>
      <Line x1={20} y1={46} x2={140} y2={46} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1} />
      {days.map((d, i) => { const x = 20 + i * 20; return (
        <G key={i}>
          {d.done ? <Circle cx={x} cy={46} r={12} fill={color} fillOpacity={0.14} /> : null}
          <Circle cx={x} cy={46} r={d.done ? 7.5 : 6} fill={d.done ? color : '#14111f'} stroke={d.done ? '#F3CE93' : d.today ? c.accentSoft : '#ffffff'} strokeOpacity={d.done || d.today ? 1 : 0.22} strokeWidth={d.today ? 1.6 : 1.1} strokeDasharray={!d.done && d.plan ? '2.2 2.2' : undefined} />
        </G>); })}
      {days.map((d, i) => <SText key={'l' + i} x={20 + i * 20} y={72} fontSize={9} fill={d.today ? c.accentSoft : '#948FA6'} textAnchor="middle" fontFamily={font.regular}>{d.letter}</SText>)}
      <Glow d="M20 30Q80 6 140 30" color={color} w={1.2} o={0.35} />
    </Svg>);
}
export function Chiffres({ color, score }: P & { score: number | null }) {
  const a1 = 135 + 270 * ((score ?? 0) / 100);
  return (
    <Svg width="100%" height={ART_H} viewBox={`0 0 ${W} 92`}>
      <Path d={arc(80, 48, 34, 135, 405)} stroke="#ffffff" strokeOpacity={0.09} strokeWidth={5} fill="none" strokeLinecap="round" />
      {score != null ? <Glow d={arc(80, 48, 34, 135, a1)} color={color} w={4} /> : null}
      {[0, 1, 2].map((i) => <Line key={i} x1={66 + i * 14} y1={64} x2={66 + i * 14} y2={64 - [8, 16, 11][i]} stroke={c.light} strokeWidth={2.2} strokeLinecap="round" strokeOpacity={0.8} />)}
    </Svg>);
}
export function Poids({ color, pts, target }: P & { pts: number[]; target: number }) {
  const v = pts.length >= 2 ? pts : [target, target];
  const lo = Math.min(...v, target), hi = Math.max(...v, target), sp = Math.max(0.5, hi - lo);
  const y = (n: number) => 76 - ((n - lo) / sp) * 56, x = (i: number) => 18 + (i / (v.length - 1)) * 124;
  const d = v.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join('');
  return (
    <Svg width="100%" height={ART_H} viewBox={`0 0 ${W} 92`}>
      <Line x1={14} y1={y(target)} x2={146} y2={y(target)} stroke={c.accentSoft} strokeOpacity={0.45} strokeWidth={1} strokeDasharray="3 3" />
      <Path d={`${d}L${x(v.length - 1)} 84L18 84z`} fill={color} fillOpacity={0.09} />
      <Glow d={d} color={color} w={1.8} />
      <Circle cx={x(v.length - 1)} cy={y(v[v.length - 1])} r={3.6} fill={c.light} />
    </Svg>);
}
export function Corps({ color }: P) {
  return (
    <Svg width="100%" height={ART_H} viewBox={`0 0 ${W} 92`}>
      <Glow d="M62 82V44c0-8 6-12 14-14 2 3 6 5 4 5s2-2 4-5c8 2 14 6 14 14v38" color={color} o={0.75} />
      <Path d="M56 56c16 6 32 6 48 0" stroke={c.light} strokeWidth={1.4} fill="none" strokeLinecap="round" strokeDasharray="1.5 3" />
      <Glow d="M50 56h6M104 56h6" color={c.light} w={1.6} />
      <Circle cx={80} cy={17} r={7.5} stroke={color} strokeWidth={1.3} fill="none" strokeOpacity={0.8} />
    </Svg>);
}
export function Nutrition({ color }: P) {
  return (
    <Svg width="100%" height={ART_H} viewBox={`0 0 ${W} 92`}>
      <Circle cx={80} cy={48} r={32} stroke={color} strokeOpacity={0.5} strokeWidth={1.2} fill="#14111f" />
      <Circle cx={80} cy={48} r={22} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1} fill="none" />
      <Glow d={arc(80, 48, 27, -100, 20)} color={c.coral} w={3} />
      <Glow d={arc(80, 48, 27, 30, 130)} color={c.amber} w={3} />
      <Glow d={arc(80, 48, 27, 140, 250)} color={c.mint} w={3} />
      <Line x1={30} y1={24} x2={30} y2={72} stroke="#F2F0F7" strokeOpacity={0.3} strokeWidth={1.3} strokeLinecap="round" />
      <Line x1={130} y1={24} x2={130} y2={72} stroke="#F2F0F7" strokeOpacity={0.3} strokeWidth={1.3} strokeLinecap="round" />
    </Svg>);
}
export function Sommeil({ color }: P) {
  return (
    <Svg width="100%" height={ART_H} viewBox={`0 0 ${W} 92`}>
      <Glow d="M88 22a26 26 0 1020 34 21 21 0 01-20-34z" color={color} w={1.7} />
      {[[54, 24, 1.6], [118, 20, 1.2], [124, 50, 1.6], [46, 54, 1.1]].map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill={c.light} fillOpacity={0.8} />)}
      {[0, 1, 2, 3, 4, 5].map((i) => <Line key={i} x1={46 + i * 14} y1={84} x2={46 + i * 14} y2={84 - [6, 11, 15, 12, 8, 5][i]} stroke={color} strokeWidth={3} strokeLinecap="round" strokeOpacity={0.55} />)}
    </Svg>);
}
export function Force({ color }: P) {
  return (
    <Svg width="100%" height={ART_H} viewBox={`0 0 ${W} 92`}>
      <Glow d="M24 48h112" color={c.light} w={1.6} o={0.8} />
      {[[44, 30], [54, 22], [116, 30], [106, 22]].map(([x, h], i) => <Rect key={i} x={x - 3} y={48 - h} width={6} height={h * 2} rx={2.5} fill={i % 2 ? '#1b1733' : '#16132a'} stroke={color} strokeWidth={1.4} strokeOpacity={i % 2 ? 0.6 : 1} />)}
      <Line x1={64} y1={40} x2={96} y2={40} stroke="#ffffff" strokeOpacity={0.14} strokeWidth={1} />
    </Svg>);
}

/** Grosse tuile d'accueil : un dessin, un nom, une phrase utile. */
export function BigTile({ title, value, sub, color, onPress, children, seen = true }: { title: string; value?: string; sub: string; color: string; onPress: () => void; children: React.ReactNode; seen?: boolean }) {
  const { width } = useWindowDimensions();
  const w = (width - 32 - 10) / 2;
  return (
    <PressScale morph={color} scale={0.96} onPress={onPress} outer={{ width: w }}>
      <Card pad={12} accent={color} style={{ marginBottom: 0 }}>
        <View style={{ height: ART_H, marginHorizontal: -4, justifyContent: 'center' }}>{children}</View>
        <Text style={t.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{title}</Text>
        {value ? <Text style={[t.value, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Text> : null}
        <Text style={t.sub} numberOfLines={2}>{sub}</Text>
      </Card>
    </PressScale>);
}
export const TileGrid = ({ children }: { children: React.ReactNode }) => <View style={t.grid}>{children}</View>;
const t = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 14 },
  title: { color: c.text, fontFamily: font.semi, fontSize: 14.5, marginTop: 6 },
  value: { fontFamily: font.num, fontSize: 22, lineHeight: 27, marginTop: 2 },
  sub: { color: c.mute, fontFamily: font.regular, fontSize: 12, lineHeight: 16, marginTop: 2, minHeight: 16 },
});
