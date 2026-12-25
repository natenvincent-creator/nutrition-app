import React, { memo } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { MuscleKey } from './muscles';

// Carte du corps face / dos (viewBox 120 × 272), symétrique : chaque muscle est une spline fermée, dessinée deux fois.
type P = [number, number];
const f1 = (x: number) => Math.round(x * 10) / 10;
function sp(ps: P[]) {
  const n = ps.length, g = (i: number) => ps[(i + n) % n];
  let d = `M${f1(ps[0][0])} ${f1(ps[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + 'Z';
}
const mir = (ps: P[]): P[] => ps.map(([x, y]) => [120 - x, y]);
const both = (ps: P[]) => sp(ps) + sp(mir(ps).reverse());
const HALF: P[] = [[60, 34], [66, 35], [67, 41], [79, 45], [89, 49], [95, 58], [96.5, 70], [97.5, 82], [98, 94], [97.5, 104], [99.5, 117], [98.5, 131], [96, 142], [97, 151], [94.5, 160], [90.5, 161], [88.5, 151], [87.5, 142], [87.5, 130], [86, 117], [84.5, 105], [83, 92], [82, 80], [80.5, 74], [80, 86], [77.5, 108], [78.5, 121], [83, 135], [85, 150], [85.5, 168], [84, 188], [81.5, 206], [82.5, 217], [83.5, 232], [80.5, 249], [76, 258], [78, 266], [67, 267.5], [67, 258], [66.5, 246], [65.5, 229], [65.5, 209], [64.5, 190], [63, 171], [60, 162]];
const OUTLINE = sp([...HALF, ...mir(HALF.slice(1, -1)).reverse()]);
const HEAD = 'M60 6C68 6 72.5 12 72.5 20C72.5 28 67 34 60 34C53 34 47.5 28 47.5 20C47.5 12 52 6 60 6Z';
const FRONT: Partial<Record<MuscleKey, string>> = {
  traps: both([[64, 37], [76, 44], [67, 46]]),
  delts: both([[79, 47], [89, 50], [95, 59], [95, 71], [88, 69], [82, 58]]),
  pecs: both([[61.5, 52], [77, 50], [85, 60], [82, 74], [68, 79], [61.5, 75]]),
  biceps: both([[84, 74], [93.5, 76], [95.5, 90], [92, 100], [87, 99], [84.5, 87]]),
  forearms: both([[86.5, 107], [96, 107], [97.5, 121], [94, 136], [89.5, 136], [87, 121]]),
  abs: both([[61.5, 81], [69.5, 80], [70.5, 104], [69, 128], [61.5, 132]]),
  obliques: both([[71.5, 84], [79, 89], [77.5, 108], [78, 121], [72.5, 125], [71.5, 104]]),
  quads: both([[64.5, 161], [71, 147], [82, 150], [84.5, 168], [82, 196], [74.5, 204], [67.5, 198], [65.5, 178]]),
  adductors: both([[61, 164], [65, 160], [66.5, 186], [62, 176]]),
  calves: both([[67.5, 214], [80.5, 216], [81, 238], [75, 250], [69.5, 243]]),
};
const BACK: Partial<Record<MuscleKey, string>> = {
  traps: both([[60, 37], [67, 38], [80, 45], [73, 53], [64, 71], [60, 73]]),
  delts: both([[81, 47], [91, 51], [96, 66], [86, 65], [81, 56]]),
  lats: both([[63, 75], [76, 60], [82, 72], [80.5, 95], [70, 112], [62.5, 109]]),
  lombaires: both([[61, 111], [68.5, 111], [70.5, 127], [61, 131]]),
  triceps: both([[84, 72], [95, 74], [96.5, 96], [90.5, 102], [85.5, 94]]),
  forearms: both([[86.5, 107], [96, 107], [97.5, 121], [94, 136], [89.5, 136], [87, 121]]),
  glutes: both([[61, 135], [79, 132], [85.5, 148], [81, 161], [67, 163], [61, 157]]),
  ischios: both([[63.5, 167], [80.5, 165], [83.5, 190], [78.5, 205], [68.5, 205], [64.5, 185]]),
  calves: both([[66.5, 212], [81.5, 214], [82.5, 233], [76, 249], [69.5, 247], [66.5, 230]]),
};

/** Centre de chaque muscle (moitié droite du dessin) : sert à tirer un trait vers son nom. */
export const ANCHOR: Record<'face' | 'dos', Partial<Record<MuscleKey, P>>> = {
  face: { traps: [70, 45], delts: [89, 60], pecs: [74, 64], biceps: [89, 88], forearms: [92, 121], abs: [66, 105], obliques: [75, 104], quads: [75, 177], adductors: [64, 172], calves: [74, 232] },
  dos: { traps: [70, 52], delts: [89, 58], lats: [73, 87], lombaires: [65, 120], triceps: [90, 87], forearms: [92, 121], glutes: [72, 148], ischios: [73, 185], calves: [74, 230] },
};

/**
 * Corps de face ou de dos, un muscle = une couleur (ou rien). `sel` cerne un muscle en blanc ;
 * `onPress` rend chaque muscle touchable. Dessin statique : il ne se redessine que si ses entrées changent.
 */
export const BodyMap = memo(function BodyMap({ side, state, width, sel, onPress }: { side: 'face' | 'dos'; state: Partial<Record<MuscleKey, string>>; width: number; sel?: MuscleKey | null; onPress?: (m: MuscleKey) => void }) {
  const M = side === 'face' ? FRONT : BACK, gid = `bm${side}`;
  return (
    <Svg width={width} height={(width * 272) / 120} viewBox="0 0 120 272">
      <Defs><LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#262236" /><Stop offset="1" stopColor="#121019" /></LinearGradient></Defs>
      <Path d={OUTLINE} fill={`url(#${gid})`} stroke="rgba(233,228,255,0.5)" strokeWidth={1} />
      <Path d={HEAD} fill={`url(#${gid})`} stroke="rgba(233,228,255,0.5)" strokeWidth={1} />
      {(Object.keys(M) as MuscleKey[]).map((k) => {
        const col = state[k];
        return (
          <React.Fragment key={k}>
            {col ? <Path d={M[k]} fill={col} opacity={0.28} stroke={col} strokeWidth={3.5} strokeOpacity={0.25} /> : null}
            <Path d={M[k]} fill={col ?? 'rgba(255,255,255,0.05)'} fillOpacity={col ? 0.66 : 1} stroke={col ?? 'rgba(233,228,255,0.18)'} strokeWidth={0.6}
              onPress={onPress ? () => onPress(k) : undefined} />
            {sel === k ? <Path d={M[k]} fill="none" stroke="#fff" strokeWidth={1.4} /> : null}
          </React.Fragment>);
      })}
    </Svg>);
});
