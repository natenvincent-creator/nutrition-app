import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { SvgImage } from '../SvgImage';
import { BlurMask, Canvas, Circle as SkCircle } from '@shopify/react-native-skia';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OlosArt } from '../orb/OlosArt';
import { DECOR_SVG } from '../decor';
import { hTap } from '../haptics';
import { font } from '../ui';

/** Premier lancement : Olos se présente en 4 écrans courts (texte de l'histoire), puis passe la main au profil. */
const LINES = [
  '« Salut. Moi, c’est Olos. »',
  '« Je suis une énergie solaire, née au cœur de la jungle de Holmos. Je donne de la lumière à tout ce que je touche. »',
  '« À partir d’aujourd’hui, je suis ton coach. Ce que tu manges me recharge, ton entraînement te fait grandir. »',
  '« Touche-moi quand tu veux, je réponds. Maintenant, apprends-moi qui tu es. »',
];

function EnergyRing() {
  const r = 56, L = 2 * Math.PI * r;
  return (
    <Svg width={150} height={150}>
      <Circle cx={75} cy={75} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={10} />
      <Circle cx={75} cy={75} r={r} fill="none" stroke="#C9B8FF" strokeWidth={10} strokeLinecap="round" strokeDasharray={`${L}`} strokeDashoffset={L * 0.33} transform="rotate(-90 75 75)" />
      <SvgText x={75} y={82} textAnchor="middle" fontSize={20} fontFamily={font.num} fill="#fff">67 %</SvgText>
    </Svg>);
}

export default function OlosPresentation({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const { width: W, height: H } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const next = () => { hTap(); if (i < LINES.length - 1) setI(i + 1); else onDone(); };
  return (
    <Pressable onPress={next} style={[StyleSheet.absoluteFill, st.root]}>
      {i >= 1 && (
        <Animated.View entering={FadeIn.duration(900)} style={[StyleSheet.absoluteFill, { opacity: 0.6 }]} pointerEvents="none">
          <SvgImage xml={DECOR_SVG} width={W} height={H} slice />
        </Animated.View>)}
      <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
        <SkCircle cx={W / 2} cy={H * 0.36 - 10} r={120} color="#7C52FF" opacity={0.32}><BlurMask blur={70} style="normal" /></SkCircle>
      </Canvas>
      <View style={{ position: 'absolute', left: W / 2 - 70, top: H * 0.36 - 86 }} pointerEvents="none"><OlosArt size={140} /></View>
      <Animated.View key={i} entering={FadeIn.duration(500)} exiting={FadeOut.duration(250)} style={[st.txtBox, { top: H * 0.36 + 80 }]} pointerEvents="none">
        <Text style={st.txt}>{LINES[i]}</Text>
        {i === 2 && <View style={{ alignItems: 'center', marginTop: 26 }}><EnergyRing /></View>}
      </Animated.View>
      <View style={[st.foot, { bottom: 28 + ins.bottom }]} pointerEvents="none">
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 14 }}>
          {LINES.map((_, j) => <View key={j} style={[st.dot, j === i && st.dotOn]} />)}
        </View>
        <Text style={st.hint}>Touche pour continuer</Text>
      </View>
    </Pressable>);
}

const st = StyleSheet.create({
  root: { backgroundColor: '#000', zIndex: 60 },
  txtBox: { position: 'absolute', left: 30, right: 30 },
  txt: { fontFamily: font.display, fontSize: 22, lineHeight: 30, textAlign: 'center', color: '#F2EDFF' },
  foot: { position: 'absolute', left: 0, right: 0 },
  dot: { width: 6, height: 6, borderRadius: 3, marginHorizontal: 3, backgroundColor: 'rgba(196,181,253,0.3)' },
  dotOn: { width: 18, backgroundColor: '#C9B8FF' },
  hint: { textAlign: 'center', fontFamily: font.regular, fontSize: 12, color: '#9A97B0' },
});
