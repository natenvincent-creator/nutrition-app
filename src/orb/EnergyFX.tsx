import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Blur, BlurMask, Canvas, Circle, ColorMatrix, Group, Paint, vec } from '@shopify/react-native-skia';
import { Easing, SharedValue, interpolate, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { useEnergy, useFluidColor } from './OrbContext';
import { diag, perf } from '../perf';
import { getPerch } from './perch';
import { FLUID, FluidTarget, currentTargets, useOlosAnchor } from './fluid';

/**
 * Le fluide d'énergie d'Olos. À chaque changement d'écran, Olos se gonfle de lumière puis libère des filets
 * de fluide (gouttes fusionnées par un filtre « gooey », comme un liquide) qui remontent le long du bord gauche
 * et bifurquent vers chaque élément de la page. À l'arrivée : éclaboussure, et l'élément se remplit (voir useReveal).
 */
const GOO = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 20, -8];
const DROPS = [9, 7, 5.5, 4];
const GAP = 95;      // ms entre deux gouttes d'un même filet
const TOTAL = 2700;  // durée de l'effet

interface Stream { sx: number; sy: number; cx: number; cy: number; ex: number; ey: number; t0: number; t1: number }
const ease = (x: number) => { 'worklet'; return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const bez = (a: number, b: number, c: number, t: number) => { 'worklet'; const u = 1 - t; return u * u * a + 2 * u * t * b + t * t * c; };

function Drop({ s, i, clock, scale = 1 }: { s: Stream; i: number; clock: SharedValue<number>; scale?: number }) {
  const r0 = DROPS[i] * scale;
  const k = useDerivedValue(() => { const t = (clock.value - s.t0 - i * GAP) / (s.t1 - s.t0); return t; });
  const cx = useDerivedValue(() => bez(s.sx, s.cx, s.ex, ease(Math.max(0, Math.min(1, k.value)))));
  const cy = useDerivedValue(() => bez(s.sy, s.cy, s.ey, ease(Math.max(0, Math.min(1, k.value)))));
  // La goutte s'étire au départ, puis se résorbe dans l'élément à l'arrivée.
  const r = useDerivedValue(() => (k.value <= 0 || k.value >= 1.25 ? 0 : r0 * interpolate(k.value, [0, 0.08, 0.9, 1.25], [0.4, 1, 1, 0])));
  return <Circle cx={cx} cy={cy} r={r} />;
}
function Splash({ s, clock, color }: { s: Stream; clock: SharedValue<number>; color: string }) {
  const k = useDerivedValue(() => (clock.value - s.t1) / 380);
  const r = useDerivedValue(() => (k.value <= 0 || k.value >= 1 ? 0 : 6 + 26 * ease(k.value)));
  const o = useDerivedValue(() => (k.value <= 0 || k.value >= 1 ? 0 : 0.75 * (1 - k.value)));
  return <Circle cx={s.ex} cy={s.ey} r={r} color={color} opacity={o} style="stroke" strokeWidth={2}><BlurMask blur={3} style="solid" /></Circle>;
}

export function EnergyFX() {
  const energy = useEnergy();
  const fluidColor = useFluidColor();
  const a = useOlosAnchor();
  const [src, setSrc] = useState({ cx: a.cx, cy: a.cy }); // là où se tient Olos au moment de l'effet
  const clock = useSharedValue(TOTAL);
  const [streams, setStreams] = useState<Stream[]>([]);
  // Le canevas plein écran n'existe que pendant l'effet (2,7 s) : avant, il restait posé au-dessus de toute l'appli
  // et le GPU devait le composer à chaque image, même vide.
  const [active, setActive] = useState(false);
  // le canevas est créé une fois puis gardé, caché entre deux effets : le recréer à chaque changement de page (surface + shaders) faisait saccader l'arrivée
  const [made, setMade] = useState(false);
  useEffect(() => {
    if (!energy || perf.light || diag.fx) return;
    setActive(true); setMade(true);
    const off = setTimeout(() => { setActive(false); setStreams([]); }, TOTAL + 200);
    // Les éléments de l'écran s'inscrivent ~40 ms après l'énergie : on attend qu'ils soient mesurés.
    const t = setTimeout(() => {
      const from = getPerch() ?? { cx: a.cx, cy: a.cy }; setSrc(from);
      const sx = from.cx + 4, sy = from.cy - 20;
      const list = currentTargets().filter((x: FluidTarget) => x.py > 0 && x.py < a.H)
        .sort((p, q) => p.delay - q.delay).slice(0, perf.low ? 3 : 5);
      setStreams(list.map((x) => ({ sx, sy, cx: sx + (x.px - sx) * 0.12, cy: x.py + (sy - x.py) * 0.12, ex: x.px, ey: x.py, t0: FLUID.launch - 60, t1: x.delay })));
      clock.value = 0;
      clock.value = withTiming(TOTAL, { duration: TOTAL, easing: Easing.linear });
    }, 60);
    return () => { clearTimeout(t); clearTimeout(off); };
  }, [energy]);
  // Source : Olos se gonfle de fluide juste avant de le libérer.
  const srcR = useDerivedValue(() => interpolate(clock.value, [0, 260, 520, 900], [0, 20, 16, 0], 'clamp'));
  // mode économe : pas de couche « liquide » plein écran (flou + matrice de couleurs), les gouttes restent nettes
  const layer = useMemo(() => (perf.low ? undefined : <Paint><Blur blur={5} /><ColorMatrix matrix={GOO} /></Paint>), []);
  const drops = perf.low ? DROPS.slice(0, 2) : DROPS;
  // Éclat : onde de lumière sur tout l'écran + rayons brefs qui tournent depuis Olos (puis plus rien).
  const maxR = Math.hypot(a.W, a.H) * 1.05;
  const shockR = useDerivedValue(() => 20 + maxR * Math.pow(Math.min(1, clock.value / 1100), 0.7));
  const shockO = useDerivedValue(() => interpolate(clock.value, [0, 120, 1100], [0, 0.28, 0], 'clamp'));
  if (!energy || !made) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: active ? 1 : 0 }]}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Circle cx={src.cx} cy={src.cy} r={shockR} opacity={shockO} style="stroke" strokeWidth={1.5} color="#C4B5FD">{!perf.low && <BlurMask blur={8} style="normal" />}</Circle>
        {/* halo diffus sous le fluide */}
        <Group opacity={0.3} color={fluidColor}>
          {!perf.low && <BlurMask blur={12} style="normal" />}
          {streams.map((s, j) => <Drop key={`h${j}`} s={s} i={0} scale={1.3} clock={clock} />)}
        </Group>
        {/* corps liquide : les gouttes fusionnent */}
        <Group layer={layer} color={fluidColor}>
          <Circle cx={src.cx + 4} cy={src.cy - 20} r={srcR} />
          {streams.map((s, j) => drops.map((_, i) => <Drop key={`d${j}-${i}`} s={s} i={i} clock={clock} />))}
        </Group>
        {/* cœur clair de la tête de chaque filet */}
        <Group color="#F3EEFF" opacity={0.55}>
          {streams.map((s, j) => <Drop key={`c${j}`} s={s} i={0} scale={0.38} clock={clock} />)}
        </Group>
        {streams.map((s, j) => <Splash key={`s${j}`} s={s} clock={clock} color={fluidColor} />)}
      </Canvas>
    </View>
  );
}
