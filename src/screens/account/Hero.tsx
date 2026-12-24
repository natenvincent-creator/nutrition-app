import { GOAL_NAME, kindOf } from '../../lib/goal';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { StageOlos } from '../../orb/StageOlos';
import { Macros, Profile } from '../../types';
import { SvgImage } from '../../SvgImage';
import { SERRE_COMPTE_SVG } from '../../scenes/serreCompte';
import { Icon } from '../../icons';
import { hTap } from '../../haptics';
import { type } from '../../kit';
import { Card, c, font, useReveal } from '../../ui';

const FERN = require('../../../assets/plants/fougere.webp');
const DW = 140, DH = 164, OLOS = 104, TOP = 12, HEADER = 60;
/** Le dessin fait 600 de haut sous l'en-tête, plus 120 qui montent derrière lui et la barre d'état. */
const SCENE = 720, ABOVE = 120;
const n0 = (x: number) => Math.round(x).toLocaleString('fr-FR');

/** Haut de Mon compte : Olos veille sous sa cloche, ton nom gravé dessous et l'état de la sauvegarde. */
export function CompteHero({ name, email, status, tone, saved, top, onSpot }: { name: string; email?: string; status: string; tone: string; saved: boolean; top: number; onSpot: (x: number, y: number) => void }) {
  const { width: W } = useWindowDimensions(), cx = W / 2;
  const r = useReveal({ color: c.accentSoft, dur: 900 });
  return (
    <View onLayout={(e) => onSpot(cx, HEADER + e.nativeEvent.layout.y - top + TOP + DH / 2)} style={{ marginHorizontal: -16, alignItems: 'center', paddingBottom: 18 }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: -ABOVE * (W / 390), width: W, height: SCENE * (W / 390) }}><SvgImage xml={SERRE_COMPTE_SVG} width={W} height={SCENE * (W / 390)} /></View>
      <View ref={r.ref} collapsable={false} style={{ width: DW + 20, height: TOP + DH + 14 }}>
        <View style={{ position: 'absolute', left: 10, top: TOP, width: DW, height: DH, borderTopLeftRadius: DW / 2, borderTopRightRadius: DW / 2, borderWidth: 1.5, borderBottomWidth: 0, borderColor: 'rgba(217,207,245,0.7)', overflow: 'hidden' }}>
          <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.13)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.07)']} locations={[0, 0.45, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.4 }} style={StyleSheet.absoluteFill} />
          <Fern v={r.v} side={1} style={{ left: -20 }} />
          <Fern v={r.v} side={-1} style={{ right: -20 }} />
        </View>
        <LinearGradient pointerEvents="none" colors={['#3B364B', '#D6CDEE', '#3B364B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 14, borderRadius: 5 }} />
        <View style={{ position: 'absolute', left: (DW + 20 - OLOS) / 2, top: TOP + (DH - OLOS) / 2 }}><StageOlos route="Profil" size={OLOS} /></View>
      </View>
      <Text accessibilityRole="header" numberOfLines={1} style={{ color: c.text, fontFamily: font.display, fontSize: 26, marginTop: 12, paddingHorizontal: 20 }}>{name || 'Invité'}</Text>
      {!!email && <Text numberOfLines={1} style={[type.footnote, { color: '#DAD5E8', paddingHorizontal: 20 }]}>Connecté avec {email}</Text>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
        {saved ? <Icon name="check" size={15} color={tone} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tone }} />}
        <Text style={{ color: tone, fontFamily: font.medium, fontSize: 13.5 }}>{status}</Text>
      </View>
    </View>);
}
function Fern({ v, side, style }: { v: any; side: 1 | -1; style: any }) {
  const a = useAnimatedStyle(() => { const g = interpolate(v.value, [0, 1], [0.35, 1], 'clamp'); return { opacity: 0.4 + 0.5 * v.value, transform: [{ scaleX: side * g }, { scaleY: g }] }; });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: -6, width: 62, height: 108, transformOrigin: '50% 100%' } as any, style, a]}><Image source={FERN} fadeDuration={0} resizeMode="contain" style={{ width: '100%', height: '100%' }} /></Animated.View>;
}

/** Mon plan : la direction, la cible des jours de repos et de séance, et les trois macros. */
export function PlanCard({ profile, kg, rest, training, onEdit }: { profile: Profile; kg: number; rest: Macros; training: Macros | null; onEdit: () => void }) {
  const name = GOAL_NAME[kindOf(profile)];
  const boxes: [string, number][] = training ? [['Jour de repos', rest.kcal], ['Jour de séance', training.kcal]] : [['Chaque jour', rest.kcal]];
  const macros: [string, number, string][] = [['Protéines', rest.protein, c.p], ['Glucides', rest.carbs, c.g], ['Lipides', rest.fat, c.coral]];
  return (
    <Card accent={c.accentSoft}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 12.5 }}>Mon plan</Text>
          <Text style={{ color: c.text, fontFamily: font.display, fontSize: 22 }}>{name}</Text>
          <Text style={[type.footnote, { color: '#B9B4C8' }]}>Objectif {String(profile.targetKg).replace('.', ',')} kg</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Modifier mon plan" onPress={() => { hTap(); onEdit(); }} style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', borderRadius: 15, borderWidth: 1, borderColor: 'rgba(185,163,255,0.4)', paddingHorizontal: 16, opacity: pressed ? 0.7 : 1 })}><Text style={{ color: '#D9CCFF', fontFamily: font.semi, fontSize: 14.5 }}>Modifier</Text></Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 13 }}>
        {boxes.map(([l, v]) => (
          <View key={l} style={{ flex: 1, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 13, paddingVertical: 11 }}>
            <Text style={{ color: '#C6C1D3', fontFamily: font.regular, fontSize: 12.5 }}>{l}</Text>
            <Text allowFontScaling={false} style={{ color: c.text, fontFamily: font.num, fontSize: 30, lineHeight: 36 }}>{n0(v)}</Text>
            <Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 12 }}>kcal par jour</Text>
          </View>))}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 14 }}>
        {macros.map(([l, v, col]) => (
          <View key={l} style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ alignSelf: 'stretch', height: 5, marginHorizontal: 10, marginBottom: 8, borderRadius: 3, backgroundColor: col }} />
            <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{n0(v)} g</Text>
            <Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 12.5 }}>{l}</Text>
          </View>))}
      </View>
      {training && <Text style={[type.footnote, { color: '#B9B4C8', textAlign: 'center', marginTop: 10 }]}>Macros d'un jour de repos. Les jours de séance, glucides et lipides montent un peu.</Text>}
    </Card>);
}
