import React, { useEffect } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { OlosArt } from '../orb/OlosArt';

const FERN = require('../../assets/plants/fougere.webp');
const STEEL = ['#55515F', '#D9D5E6', '#55515F'] as const;
/** Repère du dessin : 360 de large ; l'arche fait 136 de large et 202 de haut, sa voûte est un demi-cercle. */
const R = 68, H = 202, FLOOR = 214, CX = 180, TOP = FLOOR - H;
/** Ouverture maximale d'un battant (degrés) : au-delà, on ne le lirait plus comme une porte. */
const MAX = 72;

/** Un battant : quart de voûte, montants et vitres. Il pivote sur son bord extérieur (les gonds), vers l'intérieur. */
function Leaf({ side, k, open }: { side: -1 | 1; k: number; open: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({ transform: [{ perspective: 460 * k }, { rotateY: `${-side * MAX * open.value}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: (side < 0 ? CX - R : CX) * k, top: TOP * k, width: R * k, height: H * k, transformOrigin: side < 0 ? '0% 62%' : '100% 62%' } as any, st]}>
      <Svg width={R * k} height={H * k} viewBox={`0 0 ${R} ${H}`}>
        {side < 0 ? <Path d={`M0 ${H}V${R}A${R} ${R} 0 0 1 ${R} 0V${H}Z`} fill="#1B1922" /> : <Path d={`M${R} ${H}V${R}A${R} ${R} 0 0 0 0 0V${H}Z`} fill="#1B1922" />}
        <Path d={side < 0 ? `M34 ${H}V9M0 84H${R}M0 144H${R}` : `M34 ${H}V9M0 84H${R}M0 144H${R}`} stroke="#6B667A" strokeWidth={1.4} />
        <Path d={side < 0 ? `M1 ${H - 1}V${R}A${R - 1} ${R - 1} 0 0 1 ${R - 1} 1V${H - 1}Z` : `M${R - 1} ${H - 1}V${R}A${R - 1} ${R - 1} 0 0 0 1 1V${H - 1}Z`} fill="none" stroke="#8F8B9E" strokeWidth={2} />
        <Circle cx={side < 0 ? R - 9 : 9} cy={118} r={3} fill="#D9D5E6" />
      </Svg>
    </Animated.View>);
}

/**
 * La porte de la serre : elle s'ouvre à mesure que le formulaire se remplit, et Olos attend derrière.
 * `open` va de 0 (fermée) à 1 (grande ouverte). Une seule animation à chaque changement, aucune boucle.
 */
export const Door = React.memo(function Door({ open }: { open: number }) {
  const W = useWindowDimensions().width, k = Math.min(W, 430) / 360;
  const v = useSharedValue(0);
  useEffect(() => { v.value = withTiming(open, { duration: 900, easing: Easing.out(Easing.cubic) }); }, [open]);
  const beam = useAnimatedStyle(() => ({ opacity: 0.12 + 0.6 * v.value }));
  const fern = (left: number, w: number, bottom: number, opacity: number) => <Image source={FERN} fadeDuration={0} style={{ position: 'absolute', left: left * k, top: (bottom - w * 1.77) * k, width: w * k, height: w * 1.77 * k, opacity }} />;
  return (
    <View accessible accessibilityLabel="La porte de la serre, Olos est derrière" pointerEvents="none" style={{ width: 360 * k, height: 236 * k, alignSelf: 'center' }}>
      <Svg style={{ position: 'absolute' }} width={360 * k} height={236 * k} viewBox="0 0 360 236">
        <Path d={`M${CX - R} ${FLOOR}V${TOP + R}A${R} ${R} 0 0 1 ${CX + R} ${TOP + R}V${FLOOR}Z`} fill="#241C3C" />
      </Svg>
      {fern(CX - 64, 40, FLOOR, 0.8)}{fern(CX + 22, 42, FLOOR, 0.8)}
      <View style={{ position: 'absolute', left: (CX - 38) * k, top: (FLOOR - 82) * k }}><OlosArt size={76 * k} /></View>
      <Leaf side={-1} k={k} open={v} /><Leaf side={1} k={k} open={v} />
      <Animated.View style={[{ position: 'absolute', left: 0, top: FLOOR * k }, beam]}>
        <Svg width={360 * k} height={22 * k} viewBox="0 0 360 22"><Path d={`M${CX - 40} 0L${CX - 104} 22H${CX + 104}L${CX + 40} 0Z`} fill="#4B3A7C" /></Svg>
      </Animated.View>
      <Svg style={{ position: 'absolute' }} width={360 * k} height={236 * k} viewBox="0 0 360 236">
        <Path d={`M${CX - R - 3} ${FLOOR}V${TOP + R}A${R + 3} ${R + 3} 0 0 1 ${CX + R + 3} ${TOP + R}V${FLOOR}`} fill="none" stroke="#8F8B9E" strokeWidth={6} />
        <Path d={`M${CX - R - 5} ${FLOOR}V${TOP + R}A${R + 5} ${R + 5} 0 0 1 ${CX + R + 5} ${TOP + R}V${FLOOR}`} fill="none" stroke="#D9D5E6" strokeWidth={1.2} />
      </Svg>
      {fern(22, 62, FLOOR, 0.9)}{fern(276, 56, FLOOR, 0.85)}
      <LinearGradient colors={STEEL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, top: FLOOR * k, height: 4 }} />
    </View>);
});
