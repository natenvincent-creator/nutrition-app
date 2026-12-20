import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { SharedValue, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { c, font, useReveal } from './ui';
import { onEnergy, useFluidColor } from './orb/OrbContext';

/**
 * Mise en page « Flux » : un canal de lumière part d'Olos (en bas à gauche) et remonte la page.
 * Les éléments sont des étapes posées sur ce canal, et le fluide d'Olos remplit jauges, éprouvettes et réservoirs.
 */

/** Reflet fixe à la surface d'un liquide (rien ne bouge en continu : Olos envoie, puis tout se pose). */
function Sheen({ radius = 999 }: { radius?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius }]}>
      <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
    </View>);
}

/** Tube horizontal rempli de liquide. `extra` = part bonus (ex. calories du sport) affichée en pointillé lumineux. */
export function LiquidGauge({ value, target, color, height = 14, extra = 0 }: { value: number; target: number; color: string; height?: number; extra?: number }) {
  const r = useReveal({ color, dur: 750 });
  const pct = Math.min(1, target ? value / target : 0);
  // Remplissage par glissement (transformation GPU) : la largeur finale est fixe, seul le décalage s'anime.
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: `${-100 * (1 - r.v.value)}%` }] }));
  const mark = target ? Math.max(0, 1 - extra / target) : 1;
  return (
    <View ref={r.ref} collapsable={false} style={[fx.tube, { height, borderRadius: height / 2 }]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: height / 2, overflow: 'hidden' }]}>
        <Animated.View style={[{ height: '100%', width: `${100 * pct}%`, borderRadius: height / 2, overflow: 'hidden' }, fill]}>
          <LinearGradient colors={[`${color}88`, color, '#E9DDFF']} locations={[0, 0.85, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          <View style={{ position: 'absolute', top: 2, left: 6, right: 6, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.45)' }} />
          <Sheen />
        </Animated.View>
      </View>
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
      <Text style={fx.tubeLabel}>{label}</Text>
      <Text style={fx.tubeVal}>{Math.round(value)}</Text>
      <Text numberOfLines={1} style={[fx.tubeVal, { color: c.mute, fontSize: 11 }]}>/ {target} {unit}</Text>
    </View>);
}

/** Réservoir (eau) : un bassin vitré dont le niveau monte, avec une surface qui ondule. */
export function Reservoir({ value, target, color = c.cyan, size = 74 }: { value: number; target: number; color?: string; size?: number }) {
  const r = useReveal({ color, dur: 900 });
  const pct = Math.min(1, target ? value / target : 0);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateY: `${100 * (1 - r.v.value)}%` }] }));
  return (
    <View ref={r.ref} collapsable={false} style={[fx.res, { width: size, height: size * 1.1 }]}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${100 * pct}%`, overflow: 'hidden' }, fill]}>
        <LinearGradient colors={['#F2F8FF', color, `${color}55`]} locations={[0, 0.07, 1]} style={StyleSheet.absoluteFill} />
        <Sheen radius={0} />
      </Animated.View>
      <View style={fx.glass} />
      {[0.25, 0.5, 0.75].map((k) => <View key={k} style={[fx.tick, { bottom: `${k * 100}%` }]} />)}
    </View>);
}

const AP = Animated.createAnimatedComponent(Path);
const BR = 44; // longueur approximative d'une branche

/** Branche de sève : pousse du tronc vers l'élément quand le fluide l'atteint, puis éclot (anneau de lumière). */
function Branch({ v, at, color }: { v: SharedValue<number>; at: number; color: string }) {
  const k = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, (x - at) / 0.12)); };
  const dash = useAnimatedProps(() => ({ strokeDashoffset: BR * (1 - k(v.value)) }));
  const dot = useAnimatedStyle(() => ({ opacity: k(v.value), transform: [{ scale: 0.4 + 0.6 * k(v.value) }] }));
  const ring = useAnimatedStyle(() => { const q = Math.max(0, Math.min(1, (v.value - at - 0.1) / 0.16)); return { opacity: q > 0 && q < 1 && v.value < 1 ? 1 - q : 0, transform: [{ scale: 0.3 + 1.5 * q }] }; });
  return (
    <>
      <Svg width={34} height={40} style={{ position: 'absolute', left: 0, top: 2 }}>
        <AP d="M11 40 C11 28 17 20 31 20" stroke={color} strokeWidth={6} strokeOpacity={0.35} fill="none" strokeDasharray={`${BR} ${BR}`} animatedProps={dash} />
        <AP d="M11 40 C11 28 17 20 31 20" stroke="#F1EBFF" strokeWidth={2} strokeLinecap="round" fill="none" strokeDasharray={`${BR} ${BR}`} animatedProps={dash} />
      </Svg>
      <Animated.View style={[fx.dot, { shadowColor: color }, dot]} />
      <Animated.View style={[fx.burst, { borderColor: '#EDE7FF', shadowColor: color }, ring]} />
    </>);
}

/**
 * Les racines d'Olos : une sève lumineuse monte de bas en haut (depuis Olos) et pousse une branche vers chaque
 * élément, qui éclot à son arrivée. Une fois la lumière envoyée, les veines restent visibles en discret.
 */
export function FluxRail({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const fluidColor = useFluidColor();
  const r = useReveal({ dur: 950, point: (x, y, w, h) => ({ x: x + 11, y: y + h - 12 }) });
  const [h, setH] = useState(1);
  const [ys, setYs] = useState<Record<number, number>>({});
  const calm = useSharedValue(1);
  useEffect(() => onEnergy(() => { calm.value = 1; calm.value = withDelay(2000, withTiming(0.5, { duration: 700 })); }), []);
  const items = React.Children.toArray(children).filter(Boolean);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateY: `${100 * (1 - r.v.value)}%` }] }));
  const calmSt = useAnimatedStyle(() => ({ opacity: calm.value }));
  return (
    <View ref={r.ref} collapsable={false} style={style} onLayout={(e) => setH(e.nativeEvent.layout.height || 1)}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, calmSt]}>
        <View style={fx.rail}>
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, borderRadius: 2, overflow: 'hidden', shadowColor: fluidColor, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }, fill]}>
            <LinearGradient colors={['#FFFFFF', '#E9DDFF', fluidColor]} locations={[0, 0.05, 1]} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </View>
        {items.map((_, i) => (
          <View key={i} style={{ position: 'absolute', left: 0, top: (ys[i] ?? -999) - 22, width: 40, height: 44 }}>
            <Branch v={r.v} at={0.72 * Math.max(0, Math.min(1, (h - ((ys[i] ?? 0) + 20)) / h))} color={fluidColor} />
          </View>))}
      </Animated.View>
      {items.map((ch, i) => (
        <View key={i} style={{ paddingLeft: 32 }} onLayout={(e) => { const L = e.nativeEvent.layout; setYs((p) => (p[i] === L.y + 22 ? p : { ...p, [i]: L.y + 22 })); }}>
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
  tubeLabel: { fontFamily: font.medium, fontSize: 11.5, marginTop: 8, color: c.mute },
  tubeVal: { color: c.text, fontFamily: font.display, fontSize: 15, marginTop: 2 },
  res: { borderRadius: 18, backgroundColor: 'rgba(188,217,245,0.06)', borderWidth: 1, borderColor: 'rgba(188,217,245,0.28)', overflow: 'hidden' },
  tick: { position: 'absolute', right: 0, width: 8, height: 1, backgroundColor: 'rgba(255,255,255,0.25)' },
  rail: { position: 'absolute', left: 9.5, top: 18, bottom: 0, width: 3, borderRadius: 2, backgroundColor: 'rgba(201,184,255,0.12)', overflow: 'hidden' },
  dot: { position: 'absolute', left: 27, top: 18, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF', shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  burst: { position: 'absolute', left: 11, top: 2, width: 40, height: 40, borderRadius: 20, borderWidth: 2, shadowOpacity: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  statLabel: { color: c.mute, fontFamily: font.medium, fontSize: 11.5 },
  statVal: { fontFamily: font.displayLight, fontSize: 19, marginTop: 2 },
});
