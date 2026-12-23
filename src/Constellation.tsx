import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { BlurMask, Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { Easing, SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

/** Positions fixes (pseudo-aléatoires mais stables) : une étoile par étape, du haut vers le bas de l'écran. */
function layout(n: number, W: number, H: number) {
  let a = 12345;
  const r = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
  return Array.from({ length: n }, (_, k) => ({ x: W * (0.14 + 0.72 * r()), y: H * (0.1 + (0.8 * k) / Math.max(1, n - 1)) + (r() - 0.5) * H * 0.04 }));
}

function Star({ x, y, k, p, now }: { x: number; y: number; k: number; p: SharedValue<number>; now: number }) {
  const lit = useDerivedValue(() => Math.max(0, Math.min(1, p.value - k + 1)));
  const halo = useDerivedValue(() => 0.05 + 0.4 * lit.value);
  const core = useDerivedValue(() => 0.25 + 0.75 * lit.value);
  const size = k === now ? 4.5 : 2.6;
  return (
    <>
      <Circle cx={x} cy={y} r={k === now ? 20 : 11} color="#C9B8FF" opacity={halo}><BlurMask blur={9} style="normal" /></Circle>
      <Circle cx={x} cy={y} r={size} color="#F2EDFF" opacity={core} />
    </>);
}

/**
 * Fond des écrans de démarrage : une constellation dont chaque étoile s'allume à une étape et se relie à la précédente.
 * Aucune boucle : les étoiles ne bougent que le temps d'une transition.
 */
export function Constellation({ step, total }: { step: number; total: number }) {
  const { width: W, height: H } = useWindowDimensions();
  const pts = useMemo(() => layout(total, W, H), [total, W, H]);
  const p = useSharedValue(step);
  useEffect(() => { p.value = withTiming(step, { duration: 700, easing: Easing.out(Easing.cubic) }); }, [step]);
  const path = useDerivedValue(() => {
    let d = '';
    for (let k = 1; k < pts.length; k++) {
      const a = Math.max(0, Math.min(1, p.value - k + 1));
      if (a <= 0) break;
      const x0 = pts[k - 1].x, y0 = pts[k - 1].y;
      d += `M${x0} ${y0}L${x0 + (pts[k].x - x0) * a} ${y0 + (pts[k].y - y0) * a}`;
    }
    return Skia.Path.MakeFromSVGString(d || 'M0 0') ?? Skia.Path.Make();
  });
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Path path={path} style="stroke" strokeWidth={1} color="#C9B8FF" opacity={0.35} />
        {pts.map((s, k) => <Star key={k} x={s.x} y={s.y} k={k} p={p} now={step} />)}
      </Canvas>
    </View>);
}
