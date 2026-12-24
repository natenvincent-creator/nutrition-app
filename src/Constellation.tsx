import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BlurMask, Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import Animated, { Easing, FadeIn, SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

/** Sous cette hauteur, la constellation serait écrasée : la page se passe d'elle. */
const MIN_H = 150;
/** Marge en haut et en bas, pour que le halo d'une étoile ne soit pas coupé. */
const PAD = 30;

/** Positions fixes (pseudo-aléatoires mais stables) : une étoile par étape, du haut vers le bas de la place libre. */
function layout(n: number, W: number, H: number) {
  let a = 12345;
  const r = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
  return Array.from({ length: n }, (_, k) => ({ x: W * (0.14 + 0.72 * r()), y: PAD + (H - 2 * PAD) * (k / Math.max(1, n - 1)) }));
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
 * Écrans de démarrage : une constellation dont chaque étoile s'allume à une étape et se relie à la précédente.
 * À poser en dernier dans une colonne : elle occupe la place laissée libre sous le contenu, donc jamais un texte.
 * Aucune boucle : le trait vers la nouvelle étoile se dessine à l'arrivée, puis rien ne bouge.
 */
export function Constellation({ step, total }: { step: number; total: number }) {
  const [box, setBox] = useState({ W: 0, H: 0 });
  return (
    <View pointerEvents="none" style={{ flex: 1 }} onLayout={(e) => { const { width: W, height: H } = e.nativeEvent.layout; setBox((b) => (b.W === W && b.H === H ? b : { W, H })); }}>
      {box.H >= MIN_H && <Sky key={step} step={step} total={total} W={box.W} H={box.H} />}
    </View>);
}

function Sky({ step, total, W, H }: { step: number; total: number; W: number; H: number }) {
  const pts = useMemo(() => layout(total, W, H), [total, W, H]);
  const p = useSharedValue(Math.max(0, step - 1));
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
    <Animated.View entering={FadeIn.duration(320)} style={StyleSheet.absoluteFill}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Path path={path} style="stroke" strokeWidth={1} color="#C9B8FF" opacity={0.35} />
        {pts.map((s, k) => <Star key={k} x={s.x} y={s.y} k={k} p={p} now={step} />)}
      </Canvas>
    </Animated.View>);
}
