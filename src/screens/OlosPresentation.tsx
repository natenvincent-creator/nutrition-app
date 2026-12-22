import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SvgImage } from '../SvgImage';
import { BlurMask, Canvas, Circle as SkCircle } from '@shopify/react-native-skia';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OlosArt } from '../orb/OlosArt';
import { DECOR_SVG } from '../decor';
import { hTap } from '../haptics';
import { font } from '../ui';

/** Premier lancement : Olos se présente en un seul écran, puis passe la main au questionnaire. */
export default function OlosPresentation({ onDone }: { onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  return (
    <View style={[StyleSheet.absoluteFill, st.root]}>
      <Animated.View entering={FadeIn.duration(900)} style={[StyleSheet.absoluteFill, { opacity: 0.55 }]} pointerEvents="none">
        <SvgImage xml={DECOR_SVG} width={W} height={H} slice />
      </Animated.View>
      <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
        <SkCircle cx={W / 2} cy={H * 0.32 - 10} r={120} color="#7C52FF" opacity={0.32}><BlurMask blur={70} style="normal" /></SkCircle>
      </Canvas>
      <View style={{ position: 'absolute', left: W / 2 - 70, top: H * 0.32 - 86 }} pointerEvents="none"><OlosArt size={140} /></View>
      <Animated.View entering={FadeIn.delay(250).duration(600)} style={[st.txtBox, { top: H * 0.32 + 80 }]} pointerEvents="none">
        <Text style={st.txt}>« Salut, moi c’est Olos. »</Text>
        <Text style={st.sub}>Je suis ton coach. Je calcule tes besoins, je t’aide à noter tes repas en quelques secondes et je t’accompagne à chaque séance.</Text>
      </Animated.View>
      <View style={[st.foot, { bottom: 24 + ins.bottom }]}>
        <Pressable accessibilityRole="button" onPress={() => { hTap(); onDone(); }} style={({ pressed }) => [st.btn, pressed && { opacity: 0.85 }]}>
          <Text style={st.btnT}>Commencer</Text>
        </Pressable>
        <Text style={st.hint}>Deux minutes pour calculer ton plan</Text>
      </View>
    </View>);
}

const st = StyleSheet.create({
  root: { backgroundColor: '#000', zIndex: 60 },
  txtBox: { position: 'absolute', left: 30, right: 30, gap: 14 },
  txt: { fontFamily: font.display, fontSize: 26, lineHeight: 32, textAlign: 'center', color: '#F2EDFF' },
  sub: { fontFamily: font.regular, fontSize: 15.5, lineHeight: 23, textAlign: 'center', color: '#B9B4CA' },
  foot: { position: 'absolute', left: 20, right: 20, gap: 12 },
  btn: { height: 54, borderRadius: 16, backgroundColor: '#EFE8FF', alignItems: 'center', justifyContent: 'center' },
  btnT: { fontFamily: font.semi, fontSize: 16, color: '#150F22' },
  hint: { textAlign: 'center', fontFamily: font.regular, fontSize: 12.5, color: '#9A97B0' },
});
