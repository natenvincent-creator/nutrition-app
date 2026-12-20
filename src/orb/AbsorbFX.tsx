import React, { useEffect, useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useOrb, useOrbActions } from './OrbContext';
import { c } from '../ui';

const N = 16;
const Particle = React.memo(function Particle({ i, k }: { i: number; k: number }) {
  const { width: W, height: H } = useWindowDimensions();
  const { px, py } = useOrbActions();
  const t = useSharedValue(0);
  const [sx, sy] = useMemo(() => [W / 2 + (Math.random() - 0.5) * W * 0.5, H * 0.45 + (Math.random() - 0.5) * 120], [W, H, k]);
  useEffect(() => { if (k > 0) { t.value = 0; t.value = withDelay(i * 25, withTiming(1, { duration: 900, easing: Easing.in(Easing.cubic) })); } }, [k]);
  const st = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.1, 0.9, 1], [0, 1, 1, 0]),
    transform: [{ translateX: sx + (px.value - sx) * t.value }, { translateY: sy + (py.value - sy) * t.value }, { scale: 1 - 0.6 * t.value }],
  }));
  return <Animated.View style={[{ position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: c.accentSoft, shadowColor: c.accent, shadowOpacity: 1, shadowRadius: 8 }, st]} />;
});
/** Le repas validé se transforme en particules absorbées par Olos ; les anneaux se remplissent ensuite d'eux-mêmes. */
export function AbsorbFX() {
  const { absorbing } = useOrb();
  return <>{Array.from({ length: N }, (_, i) => <Particle key={i} i={i} k={absorbing} />)}</>;
}
