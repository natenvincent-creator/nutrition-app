import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { OlosArt } from '../orb/OlosArt';
import { FoodGlyph } from '../foodIcons';
import { hSuccess, hTick } from '../haptics';
import { perf } from '../perf';
import { Counted, c, font } from '../ui';

const FERN = require('../../assets/plants/fougere.webp');
const FR = 1.02, DW = 208, DH = 246, H = 428, OLOS = 92;
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };

/** Photo du produit, ou son dessin s'il n'en a pas. */
export function ProductPic({ uri, name, size }: { uri?: string; name: string; size: number }) {
  const [bad, setBad] = React.useState(false);
  return uri && !bad
    ? <View style={{ width: size, height: size, borderRadius: size * 0.16, overflow: 'hidden', backgroundColor: '#F4F2F8', padding: size * 0.05 }}><Image source={{ uri }} onError={() => setBad(true)} resizeMode="contain" style={{ flex: 1 }} /></View>
    : <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><FoodGlyph name={name} size={size * 0.72} /></View>;
}

/**
 * La note d'un produit : posé sous la cloche, éclairé par Olos. La sève monte jusqu'à la note et les fougères
 * poussent d'autant ; un produit mal noté les laisse petites et penchées. Une seule montée, puis tout s'immobilise.
 */
export function ScoreCloche({ score, color, verdict, uri, name, loading, instant }: { score: number | null; color: string; verdict: string; uri?: string; name: string; loading?: boolean; instant?: boolean }) {
  const { width: W } = useWindowDimensions();
  const v = useSharedValue(0), pop = useSharedValue(0), pct = (score ?? 0) / 100;
  useEffect(() => {
    if (loading) { v.value = 0; pop.value = 0; return; }
    const quick = instant || perf.light;
    v.value = 0;
    v.value = withDelay(quick ? 60 : 260, withTiming(1, { duration: quick ? 500 : 2100, easing: Easing.inOut(Easing.cubic) }, (ok) => { if (ok) { pop.value = 0; pop.value = withTiming(1, { duration: 700 }); if (!quick) runOnJS(hSuccess)(); } }));
  }, [loading, score]);
  // un petit cran sous le doigt à chaque quart de la montée
  useAnimatedReaction(() => Math.floor(v.value * 4), (q, was) => { if (was != null && q > was && q < 4 && !instant) runOnJS(hTick)(); });
  const sap = useAnimatedStyle(() => ({ transform: [{ translateY: DH * (1 - cl(v.value) * (0.04 + 0.86 * pct)) }] }));
  const light = useAnimatedStyle(() => ({ opacity: loading ? 0.85 : 0.75 - 0.4 * cl(v.value) }));
  const ring = useAnimatedStyle(() => ({ opacity: 0.8 * (1 - pop.value) * (pop.value > 0 ? 1 : 0), transform: [{ scale: 0.96 + 0.2 * pop.value }] }));
  const num = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.07 * Math.sin(Math.PI * pop.value) }] }));
  const cx = W / 2, top = 46;
  return (
    <View style={{ width: W, height: H, marginHorizontal: -16 }} accessible accessibilityLabel={loading ? 'Olos analyse le produit' : score == null ? `${name} : ${verdict}` : `${name} : ${score} sur 100, ${verdict}`}>
      {/* lumière d'Olos sur le produit */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, light]}>
        <Svg width={W} height={H}><Defs><LinearGradient id="scone" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#D9CBFF" stopOpacity={0.8} /><Stop offset="1" stopColor="#9B7BFF" stopOpacity={0.03} /></LinearGradient></Defs>
          <Path d={`M${cx - 9} 58 H${cx + 9} L${cx + 92} ${top + DH - 6} H${cx - 92} Z`} fill="url(#scone)" /></Svg>
      </Animated.View>
      <Fern side={-1} v={v} pct={score == null ? 0.35 : pct} left={cx - DW / 2 - 76} top={top + DH - 146} />
      <Fern side={1} v={v} pct={score == null ? 0.35 : pct} left={cx + DW / 2 - 70} top={top + DH - 146} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - DW / 2, top, width: DW, height: DH, borderWidth: 3, borderColor: color, borderTopLeftRadius: DW / 2, borderTopRightRadius: DW / 2, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }, ring]} />
      <View style={{ position: 'absolute', left: cx - DW / 2, top, width: DW, height: DH, borderTopLeftRadius: DW / 2, borderTopRightRadius: DW / 2, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, borderWidth: 1.6, borderColor: 'rgba(217,207,245,0.75)', backgroundColor: 'rgba(20,18,30,0.42)', overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: DH, borderTopWidth: 2, borderTopColor: '#FFFFFF', backgroundColor: color, opacity: 0.42 }, sap]} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 14, alignItems: 'center' }}>
          {loading ? <View style={{ width: 128, height: 128 }} /> : <Animated.View entering={instant ? undefined : FadeIn.duration(360)}><ProductPic uri={uri} name={name} size={128} /></Animated.View>}
        </View>
        <View style={{ position: 'absolute', left: 18, top: 74, bottom: 40, width: 3.5, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.32)' }} />
      </View>
      {/* socle d'acier */}
      <View pointerEvents="none" style={{ position: 'absolute', left: cx - 126, top: top + DH, width: 252 }}>
        <View style={{ height: 8, borderRadius: 3, backgroundColor: '#8F88A6' }} /><View style={{ height: 11, marginHorizontal: 12, backgroundColor: '#0E0B14' }} /><View style={{ height: 5, borderRadius: 2, backgroundColor: '#5E5873' }} />
      </View>
      <View style={{ position: 'absolute', left: cx - OLOS / 2, top: -12 }}><OlosArt size={OLOS} /></View>
      <View style={{ position: 'absolute', left: 16, right: 16, top: top + DH + 26, alignItems: 'center' }}>
        {loading ? <Text style={[st.verdict, { color: '#D5D0E2', marginTop: 22 }]}>Olos analyse le produit</Text> : (<>
          <Animated.View style={[{ flexDirection: 'row', alignItems: 'flex-end' }, num]}>
            {score == null ? <Text allowFontScaling={false} style={[st.num, { color }]}>?</Text>
              : <Counted key={score} value={score} v={v} from={0} to={1}>{(n) => <Text allowFontScaling={false} style={[st.num, { color }]}>{n}</Text>}</Counted>}
            <Text allowFontScaling={false} style={st.of}>/100</Text>
          </Animated.View>
          <Text style={[st.verdict, { color: c.text }]}>{verdict}</Text>
        </>)}
      </View>
    </View>);
}

function Fern({ side, v, pct, left, top }: { side: 1 | -1; v: any; pct: number; left: number; top: number }) {
  const droop = (1 - pct) * 24 * side;
  const a = useAnimatedStyle(() => { const g = 0.3 + cl(v.value) * (0.12 + 0.68 * pct); return { opacity: 0.45 + 0.55 * cl(v.value) * Math.max(0.3, pct), transform: [{ scaleX: side * g }, { scaleY: g }, { rotate: `${droop * side * cl(v.value)}deg` }] }; });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left, top, width: 146 * FR, height: 146, transformOrigin: '50% 100%' } as any, a]}><Image source={FERN} fadeDuration={0} resizeMode="contain" style={{ width: '100%', height: '100%' }} /></Animated.View>;
}

/** Barre d'une famille de points, remplie à l'arrivée. */
export function PointsBar({ pct, color, delay = 0 }: { pct: number; color: string; delay?: number }) {
  const g = useSharedValue(0);
  useEffect(() => { g.value = withDelay(delay, withSpring(pct, { damping: 18, stiffness: 90 })); }, [pct]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: `${-100 + 100 * cl(g.value)}%` as any }] }));
  return <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' }}><Animated.View style={[{ width: '100%', height: 6, borderRadius: 3, backgroundColor: color }, a]} /></View>;
}

const st = StyleSheet.create({
  num: { fontFamily: font.num, fontSize: 82, lineHeight: 88 },
  of: { color: '#B9B4C8', fontFamily: font.regular, fontSize: 17, marginBottom: 17, marginLeft: 6 },
  verdict: { fontFamily: font.display, fontSize: 22, marginTop: -2 },
});
