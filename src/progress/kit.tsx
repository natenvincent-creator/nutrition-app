import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SText } from 'react-native-svg';
import { LinearGradient as LG } from 'expo-linear-gradient';
import { Icon, IconName } from '../icons';
import { c, font } from '../ui';
import { hTap, hTick } from '../haptics';
import { BMI_ZONES, PHASE_LOOK, Phase, bmiZone, fnum } from '../lib/suivi';

export interface Pt { label: string; v: number }

/** Courbe en aire lumineuse (poids, mensurations, humeur…). Ligne d'objectif en pointillés. */
export function Area({ pts, width, height = 150, color = c.accent, unit = '', target, dec = 1, id = 'a' }: { pts: Pt[]; width: number; height?: number; color?: string; unit?: string; target?: number; dec?: number; id?: string }) {
  if (pts.length < 2) return <View style={{ height: 50, justifyContent: 'center' }}><Text style={k.mute}>Il faut au moins deux mesures pour tracer la courbe.</Text></View>;
  const vals = pts.map((p) => p.v).concat(target != null ? [target] : []);
  const pad = Math.max(0.3, (Math.max(...vals) - Math.min(...vals)) * 0.15), lo = Math.min(...vals) - pad, hi = Math.max(...vals) + pad;
  const X = (i: number) => 10 + (i / (pts.length - 1)) * (width - 20), Y = (v: number) => 16 + (1 - (v - lo) / (hi - lo)) * (height - 40);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i)},${Y(p.v)}`).join(' ');
  const last = pts.length - 1;
  return (
    <Svg width={width} height={height}>
      <Defs><LinearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity="0.4" /><Stop offset="1" stopColor={color} stopOpacity="0" /></LinearGradient></Defs>
      {[0, 1, 2].map((i) => <Line key={i} x1={10} x2={width - 10} y1={16 + (i * (height - 40)) / 2} y2={16 + (i * (height - 40)) / 2} stroke="rgba(255,255,255,0.06)" />)}
      <Path d={`${d} L${X(last)},${height - 24} L${X(0)},${height - 24} Z`} fill={`url(#g${id})`} />
      {target != null && <><Line x1={10} x2={width - 10} y1={Y(target)} y2={Y(target)} stroke={c.ok} strokeDasharray="5 5" opacity={0.8} /><SText x={width - 10} y={Y(target) - 4} fill={c.ok} fontSize={10} textAnchor="end">objectif {fnum(target, dec)}{unit}</SText></>}
      <Path d={d} stroke={color} strokeWidth={8} opacity={0.22} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={d} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {pts.length <= 24 && pts.map((p, i) => <Circle key={i} cx={X(i)} cy={Y(p.v)} r={i === last ? 5 : 2.5} fill={i === last ? '#fff' : color} />)}
      <Circle cx={X(last)} cy={Y(pts[last].v)} r={10} fill={color} opacity={0.25} />
      <SText x={X(last)} y={Math.max(11, Y(pts[last].v) - 12)} fill="#fff" fontSize={11} fontWeight="bold" textAnchor={last > 0 ? 'end' : 'start'}>{fnum(pts[last].v, dec)}{unit}</SText>
      <SText x={10} y={height - 8} fill={c.mute} fontSize={10}>{pts[0].label}</SText><SText x={width - 10} y={height - 8} fill={c.mute} fontSize={10} textAnchor="end">{pts[last].label}</SText>
    </Svg>);
}

/** Plusieurs courbes sur la même échelle (poids / masse maigre / masse grasse). */
export function MultiLine({ series, width, height = 160 }: { series: { name: string; color: string; v: number[] }[]; width: number; height?: number }) {
  const n = series[0]?.v.length ?? 0; if (n < 2) return <Text style={k.mute}>Deux mesures complètes (taille + cou) sont nécessaires.</Text>;
  const all = series.flatMap((s) => s.v), lo = Math.min(...all) - 1, hi = Math.max(...all) + 1;
  const X = (i: number) => 10 + (i / (n - 1)) * (width - 20), Y = (v: number) => 10 + (1 - (v - lo) / (hi - lo)) * (height - 20);
  return (
    <View>
      <Svg width={width} height={height}>
        {series.map((s) => { const d = s.v.map((v, i) => `${i ? 'L' : 'M'}${X(i)},${Y(v)}`).join(' '); return (
          <G key={s.name}><Path d={d} stroke={s.color} strokeWidth={7} opacity={0.2} fill="none" strokeLinecap="round" /><Path d={d} stroke={s.color} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={X(n - 1)} cy={Y(s.v[n - 1])} r={4} fill="#fff" /></G>); })}
      </Svg>
      <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>{series.map((s) => <View key={s.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 3, borderRadius: 2, backgroundColor: s.color }} /><Text style={k.mute}>{s.name} {fnum(s.v[n - 1])} kg</Text></View>)}</View>
    </View>);
}

/** Barre d'IMC en 4 zones colorées avec repère « toi » et repère « objectif ». */
export function BmiBar({ value, goal, width }: { value: number; goal?: number; width: number }) {
  const lo = 15, hi = 35, X = (v: number) => 4 + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (width - 8);
  let from = lo;
  return (
    <Svg width={width} height={74}>
      {BMI_ZONES.map((z, i) => { const to = Math.min(z.to, hi), x0 = X(from), x1 = X(to); from = to; return <G key={i}><Rect x={x0 + 1} y={30} width={Math.max(0, x1 - x0 - 2)} height={14} rx={7} fill={z.color} opacity={0.75} /><SText x={(x0 + x1) / 2} y={64} fill={c.mute} fontSize={10} textAnchor="middle">{z.label}</SText></G>; })}
      {goal != null && <G><Line x1={X(goal)} x2={X(goal)} y1={26} y2={48} stroke={c.ok} strokeWidth={2} strokeDasharray="3 3" /><SText x={X(goal)} y={20} fill={c.ok} fontSize={10} textAnchor="middle">objectif</SText></G>}
      <Circle cx={X(value)} cy={37} r={11} fill="#fff" opacity={0.2} /><Circle cx={X(value)} cy={37} r={6.5} fill="#fff" stroke={bmiZone(value).color} strokeWidth={3} />
      <SText x={X(value)} y={14} fill="#fff" fontSize={12} fontWeight="bold" textAnchor="middle">{fnum(value)}</SText>
    </Svg>);
}

/** Hypnogramme estimé : ruban de la nuit découpé en phases colorées. */
export function Hypno({ segs, width }: { segs: { kind: Phase; min: number }[]; width: number }) {
  const tot = segs.reduce((a, s) => a + s.min, 0); let x = 0;
  const lane: Record<Phase, number> = { rem: 6, light: 26, deep: 46 };
  return (
    <Svg width={width} height={70}>
      {segs.map((s, i) => { const w = (s.min / tot) * width, x0 = x; x += w; const col = PHASE_LOOK[s.kind].color; return <G key={i}><Rect x={x0 + 0.5} y={lane[s.kind]} width={Math.max(1, w - 1)} height={14} rx={5} fill={col} opacity={0.9} /></G>; })}
      {(['rem', 'light', 'deep'] as Phase[]).map((p) => <SText key={p} x={4} y={lane[p] + 11} fill="#fff" fontSize={8} opacity={0.0}>{p}</SText>)}
    </Svg>);
}

/** Sélecteur 1 à 5 par points lumineux (humeur, énergie, qualité de nuit). */
export function Dots({ value, onChange, color = c.accentSoft, low = 'Bas', high = 'Top' }: { value?: number; onChange: (v: number) => void; color?: string; low?: string; high?: string }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[1, 2, 3, 4, 5].map((n) => { const on = (value ?? 0) >= n; return (
          <Pressable key={n} hitSlop={4} onPress={() => { hTick(); onChange(n); }} style={[k.dot, on && { backgroundColor: `${color}55`, borderColor: color, shadowColor: color, shadowOpacity: 0.9, shadowRadius: 8, elevation: 4 }]}>
            <Text style={{ color: on ? '#fff' : c.mute, fontFamily: font.semi, fontSize: 14 }}>{n}</Text>
          </Pressable>); })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, paddingHorizontal: 4 }}><Text style={k.mute}>{low}</Text><Text style={k.mute}>{high}</Text></View>
    </View>);
}

/** Tuile du tableau de bord : icône, titre, chiffre clé. */
export function HubTile({ icon, title, value, sub, color, onPress, wide }: { icon: IconName; title: string; value: string; sub?: string; color: string; onPress: () => void; wide?: boolean }) {
  return (
    <Pressable onPress={() => { hTap(); onPress(); }} style={({ pressed }) => [k.tile, { borderColor: `${color}40`, width: wide ? '100%' : '48.5%', transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
      <LG colors={[`${color}2A`, 'rgba(255,255,255,0.02)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[k.tileIcon, { borderColor: `${color}55`, backgroundColor: `${color}18` }]}><Icon name={icon} size={20} color={color} glow /></View>
      <Text style={k.tileTitle}>{title}</Text>
      <Text style={k.tileValue} numberOfLines={1}>{value}</Text>
      {sub ? <Text style={k.tileSub} numberOfLines={2}>{sub}</Text> : null}
    </Pressable>);
}

/** Ligne de comparaison « cette semaine / la précédente » avec flèche colorée. */
export function DeltaRow({ icon, label, now, prev, unit = '', better = 'up', dec = 0 }: { icon: IconName; label: string; now: number | null; prev: number | null; unit?: string; better?: 'up' | 'down' | 'none'; dec?: number }) {
  const d = now != null && prev != null ? now - prev : null;
  const good = d == null || better === 'none' ? null : better === 'up' ? d >= 0 : d <= 0;
  const col = d == null || Math.abs(d) < 0.005 ? c.mute : good ? c.ok : c.coral;
  return (
    <View style={k.deltaRow}>
      <Icon name={icon} size={18} color={c.accentSoft} />
      <Text style={[k.deltaLabel]}>{label}</Text>
      <Text style={k.deltaNow}>{now == null ? '–' : `${fnum(now, dec)}${unit}`}</Text>
      <View style={{ width: 84, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 3 }}>
        {d != null && Math.abs(d) >= 0.005 ? <><Icon name={d > 0 ? 'up' : 'down'} size={14} color={col} stroke={2.2} /><Text style={{ color: col, fontFamily: font.semi, fontSize: 12 }}>{fnum(Math.abs(d), dec)}{unit}</Text></> : <Text style={k.mute}>{prev == null ? 'nouveau' : '='}</Text>}
      </View>
    </View>);
}

export const Kicker = ({ children }: { children: string }) => <Text style={k.kicker}>{children}</Text>;
export const Title = ({ children }: { children: string }) => <Text style={k.title}>{children}</Text>;
export const Sub = ({ children }: { children: React.ReactNode }) => <Text style={k.sub}>{children}</Text>;
export const Row = ({ children, style }: { children: React.ReactNode; style?: any }) => <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>;

export const k = StyleSheet.create({
  mute: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
  kicker: { color: c.accentSoft, fontFamily: font.semi, fontSize: 12, letterSpacing: 2.4, marginTop: 6 },
  title: { color: c.text, fontFamily: font.bold, fontSize: 28, marginBottom: 10 },
  sub: { color: c.mute, fontFamily: font.regular, fontSize: 13, lineHeight: 19 },
  dot: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center', shadowOffset: { width: 0, height: 0 } },
  tile: { borderRadius: 22, borderWidth: 1, padding: 14, marginBottom: 12, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.03)' },
  tileIcon: { width: 38, height: 38, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  tileTitle: { color: c.mute, fontFamily: font.medium, fontSize: 12, letterSpacing: 0.4 },
  tileValue: { color: c.text, fontFamily: font.bold, fontSize: 21, marginTop: 2 },
  tileSub: { color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 2, lineHeight: 16 },
  deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  deltaLabel: { flex: 1, color: c.text, fontFamily: font.medium, fontSize: 14 },
  deltaNow: { color: c.text, fontFamily: font.semi, fontSize: 14 },
});
