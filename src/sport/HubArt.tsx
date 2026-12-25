import React from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop, Text as SText } from 'react-native-svg';
import { BigImage } from '../nav/near';
import { BodyMap } from './BodyMap';
import { MuscleKey } from './muscles';
import { Card, PressScale, c, font } from '../ui';

/** Dessins des grosses tuiles des accueils Sport et Progrès : traits fins, une seule lueur qui respire quelques secondes. */
export const ART_H = 86;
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

const SHEET = require('../../assets/hub/planche.png');
/** Dessins pré-rendus (scripts/raster-hub.mjs), rangés sur une seule planche 3 x 3 : EAS Update limite le nombre de fichiers. Tracé dynamique éventuel par-dessus (repère 170 x 100). */
const Pic = ({ i, children }: { i: number; children?: React.ReactNode }) => {
  const [w, setW] = React.useState(0), h = w / 1.7;
  return (
    <View style={{ width: '100%', aspectRatio: 1.7, overflow: 'hidden' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? <BigImage source={SHEET} fadeDuration={0} style={{ position: 'absolute', width: w * 3, height: h * 3, left: -(i % 3) * w, top: -Math.floor(i / 3) * h }} /> : null}
      {children ? <Svg style={StyleSheet.absoluteFill} viewBox="0 0 170 100">{children}</Svg> : null}
    </View>);
};
const Dial = ({ color, pct }: { color: string; pct: number }) => (
  <G>
    <Path d={arc(85, 50, 30.5, 135, 405)} stroke="#ffffff" strokeOpacity={0.07} strokeWidth={6} fill="none" strokeLinecap="round" />
    <Glow d={arc(85, 50, 30.5, 135, 135 + 270 * Math.max(0.03, Math.min(1, pct)))} color={color} w={5} />
  </G>);

export const Creer = (_: P) => <Pic i={0} />;
export const MesSeances = (_: P) => <Pic i={1} />;
export const Recup = ({ color, pct }: P & { pct: number }) => <Pic i={2}><Dial color={color} pct={pct} /></Pic>;
export const Chiffres = ({ color, score }: P & { score: number | null }) => <Pic i={4}>{score != null ? <Dial color={color} pct={score / 100} /> : null}</Pic>;
export const Poids = (_: P & { pts?: number[]; target?: number }) => <Pic i={5} />;
export const Nutrition = (_: P) => <Pic i={6} />;
export const Sommeil = (_: P) => <Pic i={7} />;
export const Force = (_: P) => <Pic i={8} />;
export function Semaine({ color, days }: P & { days: { done: boolean; plan: boolean; today: boolean; letter: string }[] }) {
  return (
    <Pic i={3}>
      <Defs><RadialGradient id="on" cx=".35" cy=".3" r=".85"><Stop offset="0" stopColor="#FFF1D6" /><Stop offset=".4" stopColor="#F0BE70" /><Stop offset="1" stopColor="#A9692A" /></RadialGradient></Defs>
      {days.map((d, i) => { const x = 23 + i * 20.7; return (
        <G key={i}>
          {d.done ? <><Circle cx={x} cy={47} r={13} fill={color} fillOpacity={0.16} /><Circle cx={x} cy={47} r={7.4} fill="url(#on)" /><Ellipse cx={x - 2} cy={44} rx={3} ry={1.7} fill="#fff" fillOpacity={0.6} /></> : null}
          {!d.done && d.plan ? <Circle cx={x} cy={47} r={5.4} fill="none" stroke={c.accentSoft} strokeOpacity={0.6} strokeWidth={1.1} strokeDasharray="2 2" /> : null}
          {d.today ? <Circle cx={x} cy={47} r={9.4} fill="none" stroke={c.accentSoft} strokeWidth={1.4} /> : null}
          <SText x={x} y={76} fontSize={9} fill={d.today ? c.accentSoft : '#948FA6'} textAnchor="middle" fontFamily={font.regular}>{d.letter}</SText>
        </G>); })}
    </Pic>);
}
const FRONT_LIT: Partial<Record<MuscleKey, string>> = { pecs: c.coral, delts: c.coral, biceps: c.coral, abs: c.coral, obliques: c.coral, quads: c.coral };
const BACK_LIT: Partial<Record<MuscleKey, string>> = { traps: c.coral, lats: c.coral, triceps: c.coral, glutes: c.coral, ischios: c.coral, calves: c.coral };
/** Corps : le mannequin de l'app, face et dos, muscles allumés. */
export const Corps = (_: P) => (
  <View style={{ width: '100%', aspectRatio: 1.7, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 }}>
    <BodyMap side="face" state={FRONT_LIT} width={36} /><BodyMap side="dos" state={BACK_LIT} width={36} />
  </View>);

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
        <Text style={[t.sub, value ? null : { marginTop: 4 }]} numberOfLines={2}>{sub}</Text>
      </Card>
    </PressScale>);
}
export const TileGrid = ({ children }: { children: React.ReactNode }) => <View style={t.grid}>{children}</View>;
const t = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 14, alignItems: 'stretch' },
  title: { color: c.text, fontFamily: font.semi, fontSize: 14.5, marginTop: 6 },
  value: { fontFamily: font.num, fontSize: 22, lineHeight: 27, marginTop: 2 },
  sub: { color: c.mute, fontFamily: font.regular, fontSize: 12, lineHeight: 16, marginTop: 2, minHeight: 32 },
});
