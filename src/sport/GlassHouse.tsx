import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { c, font } from '../ui';

/**
 * Bibliothèque : la verrière de la serre, dessinée en code (aucune image de plus à embarquer).
 * Deux arches de verre, des fougères sur les côtés et le nombre d'exercices sur une plaque.
 */
export const GlassHouse = React.memo(function GlassHouse({ count }: { count: number }) {
  return (
    <View style={st.wrap} accessible accessibilityLabel={`${count} exercices`}>
      <Svg width="100%" height="100%" viewBox="0 0 340 120" preserveAspectRatio="xMidYMax slice">
        <Defs><LinearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#7FD9B4" stopOpacity="0.24" /><Stop offset="1" stopColor="#7FD9B4" stopOpacity="0" /></LinearGradient></Defs>
        <Path d="M0 120V40Q85 -10 170 28Q255 -10 340 40V120Z" fill="url(#glass)" stroke="#9FE8C8" strokeOpacity={0.3} />
        <Path d="M85 8V120M170 28V120M255 8V120M0 74H340" stroke="#9FE8C8" strokeOpacity={0.2} fill="none" />
        <Path d="M10 18Q32 48 18 92M18 30Q32 36 38 32M16 52Q32 58 40 52M330 10Q310 46 324 92M322 30Q308 36 302 32M322 52Q308 58 300 52" stroke="#4AA37E" strokeWidth={3} fill="none" strokeLinecap="round" />
      </Svg>
      <View style={st.plaque}><Text style={st.n}>{count}</Text><Text style={st.l}>exercices</Text></View>
    </View>);
});
const st = StyleSheet.create({
  wrap: { height: 120, marginHorizontal: -16 },
  plaque: { position: 'absolute', right: 30, top: 14, alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(201,184,255,0.35)', backgroundColor: 'rgba(10,8,16,0.7)' },
  n: { color: c.text, fontFamily: font.numMedium, fontSize: 22, lineHeight: 26 },
  l: { color: '#A29DB3', fontFamily: font.regular, fontSize: 11 },
});
