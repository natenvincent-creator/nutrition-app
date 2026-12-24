import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { c, font } from '../ui';
import { Icon, IconName } from '../icons';
import { hTap } from '../haptics';
import { Thumb } from './kit';

/** Couleurs des 4 blocs d'une séance (mêmes teintes dans l'éditeur, au lancement, en séance et au bilan). */
export const BLOCK_COLOR = { warmup: '#E9B872', main: '#C9B8FF', finisher: '#F08A6C', cooldown: '#8FD9B6' } as const;
export const BLOCK_NAME = { warmup: 'Échauffement', main: 'Corps de séance', finisher: 'Finisher', cooldown: 'Retour au calme' } as const;
export const ADDED = '#8FD9B6';

/** Intensité d'un finisher : 1 à 3 flammes. */
export function Flames({ n, size = 13 }: { n: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 1 }}>
      {[1, 2, 3].map((k) => <Icon key={k} name="flame" size={size} color={k <= n ? BLOCK_COLOR.finisher : 'rgba(255,255,255,0.18)'} stroke={k <= n ? 2 : 1.4} />)}
    </View>);
}

/** Frise des blocs : largeur proportionnelle à la durée de chacun. */
export function Timeline({ parts }: { parts: { key: keyof typeof BLOCK_COLOR; min: number }[] }) {
  const shown = parts.filter((p) => p.min > 0);
  return (
    <View>
      <View style={b.tl}>{shown.map((p) => <View key={p.key} style={{ flex: p.min, height: 6, borderRadius: 3, backgroundColor: BLOCK_COLOR[p.key] }} />)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, marginTop: 8 }}>
        {shown.map((p) => (
          <View key={p.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: BLOCK_COLOR[p.key] }} />
            <Text style={b.tlT}>{p.key === 'main' ? 'Séance' : BLOCK_NAME[p.key]}</Text>
            <Text style={b.tlM}>{p.min} min</Text>
          </View>))}
      </View>
    </View>);
}

/** En-tête de bloc numéroté. */
export function BlockHead({ n, kind, sub, right }: { n: number; kind: keyof typeof BLOCK_COLOR; sub?: string; right?: React.ReactNode }) {
  return (
    <View style={b.head}>
      <View style={[b.num, { borderColor: 'rgba(233,223,255,0.3)', backgroundColor: 'transparent' }]}><Text style={[b.numT, { color: c.text }]}>{n}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={b.headT}>{BLOCK_NAME[kind]}</Text>
        {!!sub && <Text style={b.headS} numberOfLines={2}>{sub}</Text>}
      </View>
      {right}
    </View>);
}

/** Ligne d'un mouvement guidé ou d'une série d'approche. */
export function DrillRow({ name, detail, pose, id, color, tag, sub }: { name: string; detail?: string; pose?: string; id?: string; color: string; tag?: string; sub?: string }) {
  return (
    <View style={b.row}>
      <Thumb pose={pose} id={id} size={40} color={color} />
      <View style={{ flex: 1 }}>
        <Text style={b.rowT} numberOfLines={1}>{name}</Text>
        {!!sub && <Text style={[b.rowD, { marginTop: 1 }]} numberOfLines={1}>{sub}</Text>}
      </View>
      {!!tag && <Text style={[b.tag, { color }]}>{tag}</Text>}
      {!!detail && <Text style={b.rowD}>{detail}</Text>}
    </View>);
}

/** Segment à options (Inclure / Court / Passer…). */
export function Seg<T extends string>({ value, options, onChange, color = c.accentSoft }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; color?: string }) {
  return (
    <View style={b.seg}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} onPress={() => { hTap(); onChange(o.id); }} style={[b.segBtn, on && { backgroundColor: `${color}26`, borderColor: `${color}99` }]}>
            <Text style={[b.segT, on && { color: c.text }]} numberOfLines={1}>{o.label}</Text>
          </Pressable>);
      })}
    </View>);
}

/** Bouton secondaire en ligne (icône + texte). */
export function LinkBtn({ icon, title, onPress, color = c.accentSoft, dashed }: { icon: IconName; title: string; onPress: () => void; color?: string; dashed?: boolean }) {
  return (
    <Pressable onPress={() => { hTap(); onPress(); }} style={({ pressed }) => [b.link, dashed && { borderStyle: 'dashed' }, { borderColor: `${color}66` }, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={16} color={color} />
      <Text style={[b.linkT, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{title}</Text>
    </Pressable>);
}

/** Case à cocher ronde. */
export function Check({ on, color = c.mint }: { on: boolean; color?: string }) {
  return <View style={[b.check, on && { backgroundColor: color, borderColor: color }]}>{on && <Icon name="check" size={14} color="#05130D" stroke={2.6} />}</View>;
}

export const b = StyleSheet.create({
  tl: { flexDirection: 'row', gap: 4 },
  tlT: { color: c.text, fontFamily: font.medium, fontSize: 12 },
  tlM: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  num: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  numT: { fontFamily: font.bold, fontSize: 13 },
  headT: { color: c.text, fontFamily: font.semi, fontSize: 16 },
  headS: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  rowT: { color: c.text, fontFamily: font.medium, fontSize: 14 },
  rowD: { color: c.mute, fontFamily: font.medium, fontSize: 13, fontVariant: ['tabular-nums'] },
  tag: { fontFamily: font.semi, fontSize: 11.5 },
  seg: { flexDirection: 'row', gap: 6 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.03)' },
  segT: { color: c.mute, fontFamily: font.semi, fontSize: 13 },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, flex: 1 },
  linkT: { flexShrink: 1, fontFamily: font.semi, fontSize: 13.5 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
});
