import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useStore } from '../store';
import { c, font } from '../ui';
import { recoveryReport, pctColor, RecoveryReport } from '../lib/recovery';
import { MuscleKey } from './muscles';
import { BodyMap } from './BodyMap';
import { ROUTINES, Routine } from '../data/routines';

/** Rapport de récupération (forme du jour, 15 muscles), recalculé quand les données changent. */
let shared: { key: unknown[]; at: number; rep: RecoveryReport } | null = null;
/** Le score dépend de l'heure : chaque écran le calculait à son propre instant (43 ici, 44 là). Un seul rapport partagé, recalculé si les données changent ou toutes les 10 minutes. */
export function useRecovery(): RecoveryReport {
  const { sessions, meals, checkins, water, profile, settings } = useStore();
  const key = [sessions, meals, checkins, water, profile, settings], now = Date.now();
  if (!shared || now - shared.at > 600000 || key.some((x, i) => x !== shared!.key[i])) shared = { key, at: now, rep: recoveryReport({ sessions, meals, checkins, water, profile, settings }, now) };
  return shared.rep;
}

/** Couleurs de la carte du corps : seuls les muscles travaillés récemment (ou signalés) sont colorés. */
export function recState(r: RecoveryReport): Partial<Record<MuscleKey, string>> {
  const o: Partial<Record<MuscleKey, string>> = {};
  r.muscles.forEach((x) => { if (x.last || x.sore) o[x.m] = pctColor(x.pct); });
  return o;
}

/** Anneau de score, statique. */
export function ScoreRing({ value, size, stroke, color, children }: { value: number; size: number; stroke: number; color: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2, L = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${L * Math.max(0.01, Math.min(1, value))} ${L}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      {children}
    </View>);
}

export const scoreColor = (s: number) => (s >= 75 ? c.mint : s >= 55 ? c.amber : c.coral);

/** Légende des couleurs de récupération. */
export function RecLegend() {
  return (
    <View style={st.legend}>
      {[['Prêt', c.mint], ['Récupère', c.amber], ['Fatigué', c.coral]].map(([l, col]) => (
        <View key={l} style={st.legItem}><View style={[st.legDot, { backgroundColor: col }]} /><Text style={st.legT}>{l}</Text></View>))}
    </View>);
}

/** Corps de face et de dos côte à côte. */
export function BodyPair({ state, width, sel, onPress, gap = 18 }: { state: Partial<Record<MuscleKey, string>>; width: number; sel?: MuscleKey | null; onPress?: (m: MuscleKey) => void; gap?: number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap }}>
      <View style={{ alignItems: 'center' }}><BodyMap side="face" state={state} width={width} sel={sel} onPress={onPress} /><Text style={st.side}>Face</Text></View>
      <View style={{ alignItems: 'center' }}><BodyMap side="dos" state={state} width={width} sel={sel} onPress={onPress} /><Text style={st.side}>Dos</Text></View>
    </View>);
}

/** Routines classées : celles qui ciblent les muscles les plus fatigués d'abord. */
export function rankRoutines(r: RecoveryReport): Routine[] {
  const fat = (x: Routine) => x.focus.reduce((a, m) => a + (1 - (r.muscles.find((y) => y.m === m)?.pct ?? 1)), 0) / x.focus.length;
  return ROUTINES.slice().sort((a, b) => fat(b) - fat(a));
}

/** Petite puce cliquable. */
export function Chip({ label, on, color = c.accentSoft, onPress }: { label: string; on?: boolean; color?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={4} style={[st.chip, on && { backgroundColor: `${color}24`, borderColor: color }]}>
      <Text style={[st.chipT, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>);
}

export const st = StyleSheet.create({
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 8 },
  legItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legDot: { width: 8, height: 8, borderRadius: 4 },
  legT: { color: c.mute, fontFamily: font.regular, fontSize: 11.5 },
  side: { color: c.mute, fontFamily: font.regular, fontSize: 10.5, marginTop: 2 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.035)' },
  chipT: { color: c.mute, fontFamily: font.medium, fontSize: 13 },
});
