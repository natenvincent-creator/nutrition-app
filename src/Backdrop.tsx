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
import { c } from './ui';

/**
 * Décor de fond premium : nuit profonde + halos colorés très diffus (violet, indigo, touche de cyan et de rose).
 * Statique : aucun coût d'animation.
 */
export function Backdrop({ intensity = 1 }: { intensity?: number }) {
  const { width: W, height: H } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><Canvas style={StyleSheet.absoluteFill}>
      <Rect x={0} y={0} width={W} height={H}>
        <LinearGradient start={vec(0, 0)} end={vec(0, H)} colors={['#120A26', c.bg, '#05040A']} positions={[0, 0.5, 1]} />
      </Rect>
      <Circle cx={W * 0.15} cy={H * 0.04} r={W * 0.55} color="#7C3AED" opacity={0.32 * intensity}><BlurMask blur={90} style="normal" /></Circle>
      <Circle cx={W * 0.95} cy={H * 0.12} r={W * 0.42} color="#4F46E5" opacity={0.22 * intensity}><BlurMask blur={90} style="normal" /></Circle>
      <Circle cx={W * 0.7} cy={H * 0.02} r={W * 0.2} color="#22D3EE" opacity={0.1 * intensity}><BlurMask blur={60} style="normal" /></Circle>
      <Circle cx={W * 0.05} cy={H * 0.92} r={W * 0.45} color="#A21CAF" opacity={0.12 * intensity}><BlurMask blur={100} style="normal" /></Circle>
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
            <SvgCircle key={r} cx={a.cx} cy={a.cy + 6} r={r} fill="none" stroke="#FBBF24" strokeOpacity={0.3 - i * 0.055} strokeWidth={1} strokeDasharray={i % 2 ? '2 6' : '6 10'} />))}
        </Svg>)}
    </View>
  );
}
