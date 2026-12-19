import React, { useContext, useEffect, useMemo } from 'react';
import { NavigationContext } from '@react-navigation/native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle as SvgCircle, SvgXml } from 'react-native-svg';
import { useOrb } from './orb/OrbContext';
import { useOlosAnchor } from './orb/fluid';
import { DECOR_SVG } from './decor';
import { GYM_SVG } from './sport/gymDecor';
import { KITCHEN_SVG } from './kitchenDecor';
import { LAB_SVG } from './labDecor';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { BlurMask, Canvas, Circle, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
import { useDaylight } from './serre';
import { useDay } from './lib/day';

/**
 * Fond de la serre : la lumière suit l'heure (aube rosée, jour franc, crépuscule ambré, nuit violette) et
 * s'intensifie à mesure que la journée se remplit. Statique entre deux changements : aucun coût d'animation.
 */
export function Backdrop({ intensity = 1 }: { intensity?: number }) {
  const { width: W, height: H } = useWindowDimensions();
  const d = useDaylight();
  const { progress } = useDay();
  const k = intensity * (0.7 + 0.5 * Math.min(1, progress));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><Canvas style={StyleSheet.absoluteFill}>
      <Rect x={0} y={0} width={W} height={H}>
        <LinearGradient start={vec(0, 0)} end={vec(0, H)} colors={d.sky} positions={[0, 0.5, 1]} />
      </Rect>
      <Circle cx={W * d.lightX} cy={H * d.lightY} r={W * 0.6} color={d.light} opacity={0.2 * k}><BlurMask blur={100} style="normal" /></Circle>
      <Circle cx={W * (1 - d.lightX)} cy={H * 0.02} r={W * 0.45} color={d.second} opacity={0.2 * k}><BlurMask blur={90} style="normal" /></Circle>
      <Circle cx={W * 0.05} cy={H * 0.95} r={W * 0.5} color="#7C52FF" opacity={0.14 * k}><BlurMask blur={100} style="normal" /></Circle>
      {/* reflets vert profond de la jungle, comme une lumière filtrée par les feuilles */}
      <Circle cx={W * 0.92} cy={H * 0.62} r={W * 0.48} color="#0F5A44" opacity={0.42}><BlurMask blur={110} style="normal" /></Circle>
      <Circle cx={W * 0.1} cy={H * 0.36} r={W * 0.36} color="#0C4A3A" opacity={0.34} ><BlurMask blur={100} style="normal" /></Circle>
      <Circle cx={W * 0.55} cy={H * 1.02} r={W * 0.5} color="#145C49" opacity={0.3}><BlurMask blur={110} style="normal" /></Circle>
      <Circle cx={W * 0.9} cy={H * 0.7} r={W * 0.3} color="#8FD9B6" opacity={0.05 * k}><BlurMask blur={90} style="normal" /></Circle>
    </Canvas></View>
  );
}

/**
 * Thème « serre solaire » : la jungle du laboratoire Holmos, en silhouette dans les bords. Elle reste dans l'ombre
 * et s'éclaire un instant quand Olos envoie sa lumière (changement d'écran), puis retombe doucement.
 * En mode sport, des anneaux de confinement ambrés entourent Olos (le réacteur).
 */
/** Le grand dessin (lourd à analyser) : n'est refait que si sa taille change. */
const DecorSvg = React.memo(({ xml, W, H }: { xml: string; W: number; H: number }) => <SvgXml xml={xml} width={W} height={H} preserveAspectRatio="xMidYMid slice" />);

export function Decor({ route }: { route?: string }) {
  const { width: W, height: H } = useWindowDimensions();
  const orb = useOrb() as ReturnType<typeof useOrb> | null;
  const nav = useContext(NavigationContext);
  const a = useOlosAnchor();
  const lit = useSharedValue(0.45);
  const energy = orb?.energy ?? 0;
  useEffect(() => {
    if (!energy || (nav && !nav.isFocused())) return;
    lit.value = withSequence(withTiming(0.25, { duration: 200 }), withDelay(250, withTiming(0.8, { duration: 900, easing: Easing.out(Easing.quad) })), withTiming(0.45, { duration: 1800 }));
  }, [energy]);
  const st = useAnimatedStyle(() => ({ opacity: lit.value }));
  const sport = ['Sport', 'Séance', 'SeanceIA', 'Carnet', 'Cardio'].includes(route ?? '');
  const xml = useMemo(() => (sport ? GYM_SVG : route === 'Journal' ? KITCHEN_SVG : route === 'Progrès' ? LAB_SVG : DECOR_SVG), [sport, route]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, st]}>
        <DecorSvg xml={xml} W={W} H={H} />
      </Animated.View>
      {sport && (
        <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
          {[70, 104, 142, 186].map((r, i) => (
            <SvgCircle key={r} cx={a.cx} cy={a.cy + 6} r={r} fill="none" stroke="#E9B872" strokeOpacity={0.3 - i * 0.055} strokeWidth={1} strokeDasharray={i % 2 ? '2 6' : '6 10'} />))}
        </Svg>)}
    </View>
  );
}
