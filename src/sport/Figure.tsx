import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Pose } from '../data/liftInfo';

/**
 * Illustrations d'exercices au trait fin : une silhouette épurée (articulations reliées par des traits arrondis),
 * le matériel en gris clair et le muscle travaillé qui s'allume dans la couleur d'Olos.
 * Repère 0-100, sol à y = 88. Vue de profil sauf mention « face ».
 */
type P = [number, number];
type Eq =
  | { t: 'bench'; a: P; b: P }       // banc (plateau + pieds)
  | { t: 'plate'; p: P; r?: number } // disque vu de profil
  | { t: 'db'; p: P }                // haltère vu de profil
  | { t: 'bar'; a: P; b: P }         // barre / montant
  | { t: 'cable'; a: P; b: P }       // câble de poulie (a = poulie)
  | { t: 'wheel'; p: P };
interface Def {
  hd: P; n: P; h: P; e: P; w: P; k: P; f: P;
  e2?: P; w2?: P; k2?: P; f2?: P; s?: P; s2?: P;  // membres éloignés ; épaules distinctes en vue de face
  face?: boolean;
  eq?: Eq[];
  hi: [number, number, number, number][];          // muscles allumés : cx, cy, rx, ry
}

const POSES: Record<Pose, Def> = {
  bench: { hd: [80, 57], n: [71, 60], h: [43, 61], k: [29, 58], f: [26, 88], e: [70, 47], w: [71, 35], eq: [{ t: 'bench', a: [22, 65], b: [80, 65] }, { t: 'plate', p: [71, 32] }], hi: [[62, 58, 8, 4]] },
  incline: { hd: [69, 39], n: [63, 46], h: [41, 64], k: [27, 62], f: [25, 88], e: [64, 34], w: [65, 22], eq: [{ t: 'bench', a: [38, 70], b: [70, 42] }, { t: 'db', p: [65, 21] }], hi: [[58, 49, 6, 4]] },
  dips: { hd: [52, 22], n: [50, 31], h: [49, 58], k: [51, 73], f: [43, 82], e: [42, 41], w: [49, 50], eq: [{ t: 'bar', a: [30, 50], b: [72, 50] }, { t: 'bar', a: [64, 50], b: [64, 88] }], hi: [[54, 37, 5, 5]] },
  fly: { hd: [80, 57], n: [71, 60], h: [43, 61], k: [29, 58], f: [26, 88], e: [78, 49], w: [82, 39], e2: [64, 49], w2: [60, 39], eq: [{ t: 'bench', a: [22, 65], b: [80, 65] }, { t: 'db', p: [82, 38] }, { t: 'db', p: [60, 38] }], hi: [[63, 58, 8, 4]] },
  pushup: { hd: [79, 62], n: [70, 66], h: [43, 72], k: [28, 79], f: [13, 86], e: [69, 76], w: [70, 87], hi: [[63, 70, 6, 3.5]] },
  deadlift: { hd: [64, 33], n: [57, 39], h: [38, 52], k: [49, 68], f: [45, 88], e: [57, 54], w: [57, 69], eq: [{ t: 'plate', p: [57, 72], r: 11 }], hi: [[45, 44, 7, 4], [37, 60, 4, 6]] },
  pullup: { hd: [52, 26], n: [50, 33], h: [50, 59], k: [53, 73], f: [46, 83], e: [39, 24], w: [47, 13], eq: [{ t: 'bar', a: [26, 13], b: [74, 13] }], hi: [[46, 42, 5, 7]] },
  row: { hd: [71, 33], n: [64, 38], h: [40, 47], k: [49, 66], f: [45, 88], e: [49, 47], w: [57, 57], eq: [{ t: 'plate', p: [58, 60], r: 9 }], hi: [[53, 41, 7, 4]] },
  latpull: { hd: [50, 37], n: [50, 45], h: [47, 67], k: [65, 66], f: [65, 87], e: [39, 39], w: [46, 26], eq: [{ t: 'cable', a: [46, 4], b: [46, 26] }, { t: 'bar', a: [38, 69], b: [58, 69] }, { t: 'bar', a: [66, 61], b: [72, 61] }], hi: [[46, 52, 5, 7]] },
  cablerow: { hd: [44, 39], n: [42, 47], h: [36, 72], k: [56, 63], f: [72, 72], e: [33, 58], w: [50, 60], eq: [{ t: 'cable', a: [88, 70], b: [50, 60] }, { t: 'bar', a: [74, 62], b: [74, 80] }, { t: 'bar', a: [26, 76], b: [50, 76] }], hi: [[40, 56, 4, 7]] },
  ohp: { hd: [51, 22], n: [50, 31], h: [50, 56], k: [51, 72], f: [50, 88], e: [57, 20], w: [52, 9], eq: [{ t: 'plate', p: [52, 8], r: 7 }], hi: [[54, 31, 4.5, 4]] },
  lateral: { face: true, hd: [50, 20], n: [50, 29], s: [42, 31], s2: [58, 31], h: [50, 56], k: [45, 72], f: [43, 88], k2: [55, 72], f2: [57, 88], e: [32, 32], w: [21, 34], e2: [68, 32], w2: [79, 34], eq: [{ t: 'db', p: [20, 34] }, { t: 'db', p: [80, 34] }], hi: [[41, 31, 4, 3.5], [59, 31, 4, 3.5]] },
  facepull: { hd: [51, 23], n: [50, 31], h: [49, 56], k: [50, 72], f: [48, 88], e: [42, 28], w: [57, 24], eq: [{ t: 'cable', a: [90, 28], b: [57, 24] }], hi: [[46, 32, 4, 3.5]] },
  shrug: { face: true, hd: [50, 19], n: [50, 27], s: [42, 29], s2: [58, 29], h: [50, 56], k: [45, 72], f: [43, 88], k2: [55, 72], f2: [57, 88], e: [39, 44], w: [38, 59], e2: [61, 44], w2: [62, 59], eq: [{ t: 'db', p: [38, 60] }, { t: 'db', p: [62, 60] }], hi: [[45, 26, 4, 3], [55, 26, 4, 3]] },
  curl: { hd: [51, 22], n: [50, 31], h: [50, 56], k: [51, 72], f: [50, 88], e: [51, 47], w: [63, 38], eq: [{ t: 'db', p: [64, 37] }], hi: [[52.5, 39, 3, 6]] },
  triext: { hd: [55, 24], n: [52, 32], h: [48, 56], k: [49, 72], f: [47, 88], e: [53, 47], w: [61, 58], eq: [{ t: 'cable', a: [66, 4], b: [61, 58] }], hi: [[50, 40, 3, 6]] },
  skull: { hd: [80, 57], n: [71, 60], h: [43, 61], k: [29, 58], f: [26, 88], e: [67, 42], w: [79, 47], eq: [{ t: 'bench', a: [22, 65], b: [80, 65] }, { t: 'plate', p: [80, 46], r: 6 }], hi: [[69, 51, 3, 6]] },
  overhead: { hd: [51, 23], n: [50, 31], h: [50, 56], k: [51, 72], f: [50, 88], e: [54, 12], w: [44, 22], eq: [{ t: 'db', p: [43, 23] }], hi: [[52, 21, 3, 6]] },
  squat: { hd: [55, 35], n: [50, 42], h: [37, 67], k: [61, 71], f: [51, 88], e: [42, 50], w: [49, 41], eq: [{ t: 'plate', p: [47, 40], r: 10 }], hi: [[49, 69, 9, 4]] },
  legpress: { hd: [19, 47], n: [24, 55], h: [36, 74], k: [50, 55], f: [64, 64], e: [31, 67], w: [39, 74], eq: [{ t: 'bar', a: [16, 50], b: [34, 79] }, { t: 'bar', a: [60, 52], b: [70, 77] }], hi: [[43, 64, 7, 4]] },
  lunge: { hd: [49, 27], n: [48, 35], h: [47, 61], k: [64, 70], f: [64, 88], k2: [40, 84], f2: [27, 87], e: [48, 48], w: [49, 61], eq: [{ t: 'db', p: [49, 62] }], hi: [[56, 65, 8, 4]] },
  legext: { hd: [38, 28], n: [38, 36], h: [40, 63], k: [57, 62], f: [75, 55], e: [43, 50], w: [46, 62], eq: [{ t: 'bar', a: [33, 66], b: [58, 66] }, { t: 'bar', a: [33, 66], b: [30, 34] }, { t: 'wheel', p: [76, 58] }], hi: [[49, 59, 8, 3.5]] },
  legcurl: { hd: [19, 52], n: [27, 56], h: [53, 57], k: [72, 56], f: [77, 41], e: [22, 63], w: [14, 62], eq: [{ t: 'bench', a: [14, 61], b: [76, 61] }, { t: 'wheel', p: [79, 43] }], hi: [[63, 54, 8, 3]] },
  calf: { hd: [51, 19], n: [50, 27], h: [50, 52], k: [51, 68], f: [53, 82], e: [51, 42], w: [52, 55], eq: [{ t: 'bar', a: [40, 85], b: [64, 85] }, { t: 'db', p: [52, 56] }], hi: [[52.5, 75, 3, 5]] },
  hipthrust: { hd: [25, 50], n: [32, 56], h: [54, 53], k: [70, 55], f: [72, 88], e: [43, 50], w: [53, 47], eq: [{ t: 'bench', a: [12, 62], b: [34, 62] }, { t: 'plate', p: [54, 46], r: 8 }], hi: [[55, 58, 6, 4]] },
  crunch: { hd: [27, 66], n: [33, 72], h: [45, 84], k: [57, 70], f: [69, 86], e: [37, 64], w: [30, 61], hi: [[39, 78, 6, 3.5]] },
  plank: { hd: [79, 66], n: [70, 70], h: [45, 74], k: [30, 79], f: [14, 86], e: [70, 86], w: [81, 86], hi: [[57, 74, 8, 3]] },
  legraise: { hd: [54, 22], n: [50, 28], h: [50, 52], k: [65, 51], f: [79, 52], e: [50, 18], w: [50, 12], eq: [{ t: 'bar', a: [30, 12], b: [70, 12] }], hi: [[50, 42, 3.5, 7]] },
  abwheel: { hd: [71, 61], n: [63, 66], h: [38, 72], k: [24, 86], f: [11, 86], e: [72, 74], w: [80, 81], eq: [{ t: 'wheel', p: [80, 82] }], hi: [[50, 70, 7, 3]] },
};

const seg = (a: P, b: P) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
const chain = (...p: P[]) => p.map((q, i) => `${i ? 'L' : 'M'}${q[0]} ${q[1]}`).join('');

export function Figure({ pose, size = 96, accent = '#A78BFA', line = '#EDE9FE', dim = false }: { pose: Pose; size?: number; accent?: string; line?: string; dim?: boolean }) {
  const d = POSES[pose] ?? POSES.bench;
  const sh = d.s ?? d.n, sh2 = d.s2 ?? d.n;
  // Membres éloignés (atténués) puis proches (nets).
  const far = [d.e2 && chain(sh2, d.e2, d.w2 ?? d.e2), d.k2 && chain(d.h, d.k2, d.f2 ?? d.k2)].filter(Boolean) as string[];
  const near = [chain(d.hd[0] === d.n[0] && d.hd[1] === d.n[1] ? d.n : d.n, d.h), chain(sh, d.e, d.w), chain(d.h, d.k, d.f), d.face ? seg(sh, sh2) : ''].filter(Boolean);
  const gear = '#8C88A8';
  const op = dim ? 0.55 : 1;
  const lw = size > 150 ? 2.6 : 3.6; // trait plus fin sur les grandes illustrations
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" opacity={op}>
      <Defs>
        <RadialGradient id="m" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={accent} stopOpacity={0.95} /><Stop offset="1" stopColor={accent} stopOpacity={0} /></RadialGradient>
      </Defs>
      <Line x1={6} y1={88.5} x2={94} y2={88.5} stroke={gear} strokeOpacity={0.35} strokeWidth={0.8} strokeLinecap="round" />
      {(d.eq ?? []).map((q, i) => {
        if (q.t === 'bench') return <G key={i}><Path d={seg(q.a, q.b)} stroke={gear} strokeWidth={3} strokeLinecap="round" /><Path d={`${seg([q.a[0] + 4, q.a[1]], [q.a[0] + 4, 88])}${seg([q.b[0] - 4, q.b[1]], [q.b[0] - 4, 88])}`} stroke={gear} strokeOpacity={0.6} strokeWidth={1.2} /></G>;
        if (q.t === 'bar') return <Path key={i} d={seg(q.a, q.b)} stroke={gear} strokeWidth={1.6} strokeLinecap="round" />;
        if (q.t === 'cable') return <G key={i}><Path d={seg(q.a, q.b)} stroke={gear} strokeWidth={0.8} strokeDasharray="2 1.6" /><Circle cx={q.a[0]} cy={q.a[1]} r={2.2} stroke={gear} strokeWidth={1} fill="none" /></G>;
        if (q.t === 'plate') return <G key={i}><Circle cx={q.p[0]} cy={q.p[1]} r={q.r ?? 9} stroke={gear} strokeWidth={1.5} fill="rgba(140,136,168,0.12)" /><Circle cx={q.p[0]} cy={q.p[1]} r={1.4} fill={gear} /></G>;
        if (q.t === 'wheel') return <Circle key={i} cx={q.p[0]} cy={q.p[1]} r={4} stroke={gear} strokeWidth={1.4} fill="none" />;
        return <Rect key={i} x={q.p[0] - 3.5} y={q.p[1] - 2.2} width={7} height={4.4} rx={1.4} stroke={gear} strokeWidth={1.1} fill="rgba(140,136,168,0.18)" />;
      })}
      {d.hi.map(([x, y, rx, ry], i) => <Ellipse key={'h' + i} cx={x} cy={y} rx={rx * 1.9} ry={ry * 1.9} fill="url(#m)" opacity={0.55} />)}
      {far.map((p, i) => <Path key={'f' + i} d={p} stroke={line} strokeOpacity={0.35} strokeWidth={lw - 0.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
      {/* lueur sous le trait */}
      {near.map((p, i) => <Path key={'g' + i} d={p} stroke={accent} strokeOpacity={0.22} strokeWidth={lw * 2} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
      {near.map((p, i) => <Path key={'n' + i} d={p} stroke={line} strokeWidth={lw} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
      {d.hi.map(([x, y, rx, ry], i) => <Ellipse key={'c' + i} cx={x} cy={y} rx={rx} ry={ry} fill={accent} opacity={0.9} />)}
      <Circle cx={d.hd[0]} cy={d.hd[1]} r={size > 150 ? 4.4 : 5.2} fill={line} />
      <Circle cx={d.hd[0]} cy={d.hd[1]} r={7.5} fill={accent} opacity={0.12} />
    </Svg>);
}
