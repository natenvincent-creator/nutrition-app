import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { c, font, useReveal } from './ui';
import { SeamNumber } from './serre';

const n = (v: number) => Math.round(v).toLocaleString('fr-FR');
const H = 214;

/**
 * La capsule d'énergie de l'accueil : un bloc de verre gradué que le fluide d'Olos remplit jusqu'au niveau
 * des calories consommées. Le grand chiffre (calories restantes) s'allume dans sa fente à l'arrivée du fluide.
 */
export function EnergyCapsule({ left, eaten, target, burned }: { left: number; eaten: number; target: number; burned: number }) {
  const r = useReveal({ color: c.accent, dur: 1100, point: (x, y, w, h) => ({ x: x + w * 0.3, y: y + h - 16 }) });
  const [w, setW] = useState(0);
  const pct = Math.min(1, target ? eaten / target : 0);
  const level = useAnimatedStyle(() => ({ height: H * Math.max(0.04, pct) * r.v.value }));
  // Graduations : un trait tous les 500 kcal, une valeur tous les 1 000.
  const ticks: number[] = [];
  for (let k = 500; k < target; k += 500) ticks.push(k);
  const wave = w ? `M0 6 C${w * 0.12} 0 ${w * 0.24} 12 ${w * 0.38} 6 S${w * 0.62} 0 ${w * 0.76} 6 S${w * 0.92} 11 ${w} 5` : '';
  return (
    <View ref={r.ref} collapsable={false} style={{ height: H }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {/* le liquide */}
      <Animated.View pointerEvents="none" style={[st.liquid, level]}>
        <LinearGradient colors={['rgba(201,184,255,0.55)', 'rgba(122,82,240,0.30)', 'rgba(70,40,170,0.20)']} locations={[0, 0.3, 1]} style={StyleSheet.absoluteFill} />
        {!!w && (
          <Svg width={w} height={14} style={{ position: 'absolute', top: -6, left: 0 }}>
            <Path d={`${wave} L${w} 14 L0 14 Z`} fill="rgba(201,184,255,0.55)" />
            <Path d={wave} stroke="#F4EEFF" strokeWidth={1} fill="none" opacity={0.7} />
          </Svg>)}
      </Animated.View>
      {/* graduations à droite */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {ticks.map((k) => {
          const y = H - (k / target) * H;
          const major = k % 1000 === 0;
          return (
            <View key={k} style={{ position: 'absolute', right: 12, top: y, flexDirection: 'row', alignItems: 'center' }}>
              {major && <Text style={st.tickLabel}>{n(k)}</Text>}
              <View style={{ width: major ? 12 : 7, height: 1, backgroundColor: 'rgba(255,255,255,0.24)' }} />
            </View>);
        })}
      </View>
      <View style={{ padding: 20 }}>
        <Text style={st.label}>Calories restantes</Text>
        <SeamNumber value={n(left)} size={64} v={r.v} style={{ marginTop: 2 }} />
        <Text style={st.sub}>{n(eaten)} consommées · objectif {n(target)}</Text>
        {burned > 0 && <Text style={[st.sub, { color: '#F3D7AE', marginTop: 3 }]}>+{n(burned)} kcal grâce au sport</Text>}
      </View>
    </View>);
}

const st = StyleSheet.create({
  liquid: { position: 'absolute', left: 0, right: 0, bottom: 0, borderBottomLeftRadius: 23, borderBottomRightRadius: 23 },
  label: { color: '#DCD3F5', fontFamily: font.medium, fontSize: 13.5 },
  sub: { color: '#E4DDF5', fontFamily: font.regular, fontSize: 13, marginTop: 2 },
  tickLabel: { color: 'rgba(255,255,255,0.42)', fontFamily: font.displayLight, fontSize: 10, marginRight: 5 },
});
