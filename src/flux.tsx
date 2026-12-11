import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, SharedValue, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { c, font, useReveal } from './ui';
import { useOrb } from './orb/OrbContext';

/**
 * Mise en page « Flux » : un canal de lumière part d'Olos (en bas à gauche) et remonte la page.
 * Les éléments sont des étapes posées sur ce canal, et le fluide d'Olos remplit jauges, éprouvettes et réservoirs.
 */

/** Reflet qui glisse à la surface d'un liquide : il a l'air de bouger, même au repos. */
function Sheen({ radius = 999 }: { radius?: number }) {
  const t = useSharedValue(0);
  useEffect(() => { t.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true); }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(t.value, [0, 1], [-40, 40]) }] }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius }, st]}>
      <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
    </Animated.View>);
}

/** Tube horizontal rempli de liquide. `extra` = part bonus (ex. calories du sport) affichée en pointillé lumineux. */
export function LiquidGauge({ value, target, color, height = 14, extra = 0 }: { value: number; target: number; color: string; height?: number; extra?: number }) {
  const r = useReveal({ color, dur: 750 });
  const pct = Math.min(1, target ? value / target : 0);
  const fill = useAnimatedStyle(() => ({ width: `${100 * pct * r.v.value}%` }));
  const mark = target ? Math.max(0, 1 - extra / target) : 1;
  return (
    <View ref={r.ref} collapsable={false} style={[fx.tube, { height, borderRadius: height / 2 }]}>
      <Animated.View style={[{ height: '100%', borderRadius: height / 2, overflow: 'hidden', shadowColor: color, shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }, fill]}>
        <LinearGradient colors={[`${color}88`, color, '#E9DDFF']} locations={[0, 0.85, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        <View style={{ position: 'absolute', top: 2, left: 6, right: 6, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.45)' }} />
        <Sheen />
      </Animated.View>
      {extra > 0 && mark < 1 && <View style={[fx.mark, { left: `${mark * 100}%` }]} />}
    </View>);
}

/** Éprouvette verticale : le fluide monte dedans jusqu'au niveau atteint. */
export function TestTube({ value, target, color, label, unit = 'g', height = 96 }: { value: number; target: number; color: string; label: string; unit?: string; height?: number }) {
  const r = useReveal({ color, dur: 800 });
  const pct = Math.min(1, target ? value / target : 0);
  const fill = useAnimatedStyle(() => ({ height: `${100 * pct * r.v.value}%` }));
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <View ref={r.ref} collapsable={false} style={[fx.vtube, { height }]}>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: 14, overflow: 'hidden', shadowColor: color, shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }, fill]}>
          <LinearGradient colors={['#FFFFFFCC', color, `${color}AA`]} locations={[0, 0.08, 1]} style={StyleSheet.absoluteFill} />
          <Sheen radius={14} />
        </Animated.View>
        <View style={fx.glass} />
      </View>
      <Text style={[fx.tubeLabel, { color }]}>{label}</Text>
      <Text style={fx.tubeVal}>{Math.round(value)}<Text style={{ color: c.mute }}> / {target} {unit}</Text></Text>
    </View>);
}

/** Réservoir (eau) : un bassin vitré dont le niveau monte, avec une surface qui ondule. */
export function Reservoir({ value, target, color = c.cyan, size = 74 }: { value: number; target: number; color?: string; size?: number }) {
  const r = useReveal({ color, dur: 900 });
  const pct = Math.min(1, target ? value / target : 0);
  const fill = useAnimatedStyle(() => ({ height: `${Math.max(0, 100 * pct * r.v.value)}%` }));
  return (
    <View ref={r.ref} collapsable={false} style={[fx.res, { width: size, height: size * 1.1 }]}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' }, fill]}>
        <LinearGradient colors={['#CFFAFE', color, `${color}66`]} locations={[0, 0.07, 1]} style={StyleSheet.absoluteFill} />
        <Sheen radius={0} />
      </Animated.View>
      <View style={fx.glass} />
      {[0.25, 0.5, 0.75].map((k) => <View key={k} style={[fx.tick, { bottom: `${k * 100}%` }]} />)}
    </View>);
}

/** Nœud du canal : s'allume quand le fluide qui remonte l'atteint. */
function Node({ v, at, color }: { v: SharedValue<number>; at: number; color: string }) {
  const st = useAnimatedStyle(() => { const on = interpolate(v.value, [at - 0.04, at + 0.04], [0, 1], 'clamp'); return { backgroundColor: on > 0.5 ? color : 'rgba(10,8,20,1)', borderColor: on > 0.5 ? '#EDE7FF' : 'rgba(167,139,250,0.4)', transform: [{ scale: 1 + 0.25 * Math.sin(Math.PI * on) }], shadowOpacity: on }; });
  return <Animated.View style={[fx.node, { shadowColor: color }, st]} />;
}

/**
 * Le canal d'Olos : une colonne lumineuse à gauche, remplie de bas en haut par le fluide,
 * avec une étape (nœud) en face de chaque élément.
 */
export function FluxRail({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const { fluidColor } = useOrb();
  const r = useReveal({ dur: 950, point: (x, y, w, h) => ({ x: x + 11, y: y + h - 12 }) });
  const [h, setH] = useState(1);
  const [ys, setYs] = useState<Record<number, number>>({});
  const items = React.Children.toArray(children).filter(Boolean);
  const fill = useAnimatedStyle(() => ({ height: `${100 * r.v.value}%` }));
  return (
    <View ref={r.ref} collapsable={false} style={style} onLayout={(e) => setH(e.nativeEvent.layout.height || 1)}>
      <View style={fx.rail}>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: 3, overflow: 'hidden', shadowColor: fluidColor, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }, fill]}>
          <LinearGradient colors={['#F3EEFF', fluidColor, `${fluidColor}AA`]} locations={[0, 0.06, 1]} style={StyleSheet.absoluteFill} />
        </Animated.View>
      </View>
      {items.map((ch, i) => (
        <View key={i} style={{ paddingLeft: 30 }} onLayout={(e) => { const L = e.nativeEvent.layout; setYs((p) => ({ ...p, [i]: L.y + Math.min(30, L.height / 2) })); }}>
          <View pointerEvents="none" style={[fx.nodeWrap, { top: Math.min(30, 9999) - 8 }]}>
            <Node v={r.v} at={Math.max(0, Math.min(1, (h - (ys[i] ?? h / 2)) / h))} color={fluidColor} />
          </View>
          {ch}
        </View>))}
    </View>);
}

/** Petite statistique empilée (valeur colorée + libellé). */
export const Stat = ({ value, label, color = c.text, align = 'left' }: { value: string; label: string; color?: string; align?: 'left' | 'right' | 'center' }) => (
  <View style={{ alignItems: align === 'right' ? 'flex-end' : align === 'center' ? 'center' : 'flex-start' }}>
    <Text style={fx.statLabel}>{label}</Text>
    <Text style={[fx.statVal, { color }]}>{value}</Text>
  </View>);

const fx = StyleSheet.create({
  tube: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', overflow: 'visible', justifyContent: 'center' },
  mark: { position: 'absolute', top: -4, bottom: -4, width: 2, borderRadius: 1, backgroundColor: c.orange, shadowColor: c.orange, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  vtube: { width: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', overflow: 'hidden', padding: 0 },
  glass: { position: 'absolute', top: 6, bottom: 6, left: 5, width: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)' },
  tubeLabel: { fontFamily: font.semi, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 8 },
  tubeVal: { color: c.text, fontFamily: font.semi, fontSize: 13, marginTop: 2 },
  res: { borderRadius: 18, backgroundColor: 'rgba(34,211,238,0.06)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.3)', overflow: 'hidden' },
  tick: { position: 'absolute', right: 0, width: 8, height: 1, backgroundColor: 'rgba(255,255,255,0.25)' },
  rail: { position: 'absolute', left: 9, top: 22, bottom: 0, width: 4, borderRadius: 3, backgroundColor: 'rgba(167,139,250,0.12)', overflow: 'hidden' },
  nodeWrap: { position: 'absolute', left: 3 },
  node: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  statLabel: { color: c.mute, fontFamily: font.semi, fontSize: 10.5, letterSpacing: 1.3, textTransform: 'uppercase' },
  statVal: { fontFamily: font.bold, fontSize: 18, letterSpacing: -0.3, marginTop: 2 },
});
