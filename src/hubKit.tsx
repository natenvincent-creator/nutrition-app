import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Icon, IconName } from './icons';
import { PressScale, c, font } from './ui';
import { hTap } from './haptics';

/** Petites briques partagées par les onglets Sport et Progrès (rangée d'actions, lignes de liste, écarts, sélecteur). */

/** Une rangée d'actions rondes, toutes au même endroit. Chaque action s'ouvre en continuité. */
export function QuickRow({ items, color = c.amber }: { items: { label: string; icon: IconName; onPress: () => void }[]; color?: string }) {
  return (
    <View style={h.quick}>
      {items.map((x) => (
        <PressScale key={x.label} scale={0.92} morph={color} onPress={x.onPress} outer={{ flex: 1 }} style={{ alignItems: 'center' }}>
          <View style={[h.qIcon, { borderColor: `${color}40` }]}><Icon name={x.icon} size={19} color={color} /></View>
          <Text style={h.qLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{x.label}</Text>
        </PressScale>))}
    </View>);
}

/** Ligne de liste : titre, sous-titre, valeur à droite. Toute la ligne s'ouvre en continuité. */
export function Row({ title, sub, right, rightSub, onPress, color = c.accentSoft, first, accessory }: { title: string; sub?: React.ReactNode; right?: React.ReactNode; rightSub?: React.ReactNode; onPress?: () => void; color?: string; first?: boolean; accessory?: React.ReactNode }) {
  const body = (
    <View style={[h.row, !first && h.rowLine]}>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <Text style={h.rowT} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={h.rowS} numberOfLines={1}>{sub}</Text> : null}
      </View>
      {accessory}
      {right != null ? <View style={{ alignItems: 'flex-end' }}>{typeof right === 'string' ? <Text style={h.rowV}>{right}</Text> : right}{rightSub ? <Text style={h.rowS}>{rightSub}</Text> : null}</View> : null}
      {onPress ? <Icon name="chevron" size={15} color={c.mute} /> : null}
    </View>);
  return onPress ? <PressScale scale={0.985} morph={color} onPress={onPress}>{body}</PressScale> : body;
}

/** Écart coloré : vert si ça progresse dans le bon sens, braise sinon. */
export function Delta({ v, unit = '', good = 'up', digits = 1, style }: { v: number | null | undefined; unit?: string; good?: 'up' | 'down' | 'none'; digits?: number; style?: any }) {
  if (v == null || !isFinite(v)) return null;
  const r = Math.round(v * 10 ** digits) / 10 ** digits;
  const col = good === 'none' || r === 0 ? c.mute : (r > 0) === (good === 'up') ? c.mint : c.coral;
  const txt = `${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r).toLocaleString('fr-FR')}${unit}`;
  return <Text style={[{ color: col, fontFamily: font.medium, fontSize: 11.5 }, style]}>{r === 0 ? '=' : txt}</Text>;
}

/** Sélecteur à segments (périodes, vues). */
export function Seg<T extends string>({ value, options, onChange, style, big }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; style?: ViewStyle; /** choix principal d'une page : plus haut, pastille claire */ big?: boolean }) {
  return (
    <View style={[h.seg, style]}>
      {options.map((o) => {
        const on = o.v === value;
        return (
          <Pressable key={o.v} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { hTap(); onChange(o.v); }} style={[h.segI, big && h.segBig, on && (big ? h.segLight : h.segOn)]}>
            <Text style={[h.segT, big && { color: '#C6C1D3', fontFamily: font.semi, fontSize: 14 }, on && { color: big ? c.ink : c.text, fontFamily: font.semi }]}>{o.l}</Text>
          </Pressable>);
      })}
    </View>);
}

/** Barre horizontale avec, en option, la zone utile en pointillés. */
export function Bar({ pct, color, zone }: { pct: number; color: string; zone?: [number, number] }) {
  return (
    <View style={h.bar}>
      <View style={[h.barFill, { width: `${Math.max(2, Math.min(100, pct * 100))}%`, backgroundColor: color }]} />
      {zone ? <View style={[h.zone, { left: `${zone[0] * 100}%`, width: `${(zone[1] - zone[0]) * 100}%` }]} /> : null}
    </View>);
}

/** Titre de section : grand titre + lien à droite (« Tout voir »). */
export function Head({ title, action, onAction, badge }: { title: string; action?: string; onAction?: () => void; badge?: string }) {
  return (
    <View style={h.head}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
        <Text style={h.headT} numberOfLines={1}>{title}</Text>
        {badge ? <View style={h.badge}><Text style={h.badgeT}>{badge}</Text></View> : null}
      </View>
      {action ? <Pressable hitSlop={10} onPress={() => { hTap(); onAction?.(); }}><Text style={h.headA}>{action}</Text></Pressable> : null}
    </View>);
}

export const h = StyleSheet.create({
  quick: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  qIcon: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.03)', marginBottom: 6 },
  qLabel: { color: '#C9C3DA', fontFamily: font.regular, fontSize: 11, textAlign: 'center', lineHeight: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 8 },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.09)' },
  rowT: { color: c.text, fontFamily: font.medium, fontSize: 14.5 },
  rowS: { color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 2 },
  rowV: { color: c.text, fontFamily: font.num, fontSize: 19 },
  seg: { flexDirection: 'row', padding: 3, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', backgroundColor: 'rgba(12,14,14,0.88)', marginBottom: 12 },
  segI: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 11 },
  segOn: { backgroundColor: 'rgba(201,184,255,0.14)' },
  segBig: { height: 44, paddingVertical: 0, justifyContent: 'center', borderRadius: 12 },
  segLight: { backgroundColor: c.light },
  segT: { color: '#9B93B8', fontFamily: font.regular, fontSize: 13 },
  bar: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.07)', justifyContent: 'center' },
  barFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4 },
  zone: { position: 'absolute', top: -3, bottom: -3, borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(255,255,255,0.35)', borderStyle: 'dashed' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 10, paddingHorizontal: 2 },
  headT: { color: c.text, fontFamily: font.display, fontSize: 19 },
  headA: { color: '#9B93B8', fontFamily: font.regular, fontSize: 12.5 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: c.accentSoft },
  badgeT: { color: c.ink, fontFamily: font.semi, fontSize: 9.5, letterSpacing: 0.3 },
  muted: { color: c.mute, fontFamily: font.regular, fontSize: 12.5 },
});
