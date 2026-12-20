import React from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Pose } from '../data/liftInfo';
import { POSE_B } from './poseB';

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
const f2 = (n: number) => n.toFixed(2);
/** Membre en volume : trapèze entre deux articulations + deux disques (rayons ra -> rb). */
function cap(a: P, b: P, ra: number, rb: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-3, nx = -dy / L, ny = dx / L;
  const disc = (p: P, r: number) => `M${f2(p[0] - r)} ${p[1]}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  return `M${f2(a[0] + nx * ra)} ${f2(a[1] + ny * ra)}L${f2(b[0] + nx * rb)} ${f2(b[1] + ny * rb)}L${f2(b[0] - nx * rb)} ${f2(b[1] - ny * rb)}L${f2(a[0] - nx * ra)} ${f2(a[1] - ny * ra)}Z` + disc(a, ra) + disc(b, rb);
}
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Sens du mouvement (départ, arrivée, courbure), affiché sur les illustrations assez grandes. */
const ARROWS: Partial<Record<Pose, [P, P, number]>> = {
  bench: [[84, 40], [84, 24], -3], incline: [[76, 30], [76, 16], -3], dips: [[62, 52], [62, 38], 3], fly: [[90, 50], [88, 34], -4],
  pushup: [[86, 82], [86, 68], 3], deadlift: [[70, 76], [70, 56], 2], pullup: [[30, 40], [30, 24], 2], row: [[68, 68], [68, 54], -3],
  latpull: [[30, 24], [30, 40], -3], cablerow: [[64, 50], [46, 50], 3], ohp: [[66, 24], [66, 8], -3], lateral: [[14, 48], [14, 30], -4],
  facepull: [[76, 18], [62, 18], 3], shrug: [[28, 40], [28, 28], 2], curl: [[68, 52], [70, 34], -6], triext: [[70, 46], [70, 62], 3],
  skull: [[88, 54], [85, 38], 4], overhead: [[36, 30], [40, 13], -4], squat: [[70, 78], [70, 58], 3], legpress: [[74, 70], [82, 54], -3],
  lunge: [[78, 80], [78, 64], 3], legext: [[82, 72], [86, 56], -4], legcurl: [[88, 58], [86, 40], 4], calf: [[64, 84], [64, 72], 2],
  hipthrust: [[66, 44], [66, 32], -3], crunch: [[18, 76], [20, 62], -3], legraise: [[86, 74], [88, 58], 4], abwheel: [[84, 72], [95, 70], -2],
};

/**
 * Illustration V2 « silhouette + mouvement » : corps sculpté (membres en volume, contour lumineux, corps sombre),
 * muscle travaillé qui s'allume à l'intérieur de la silhouette, matériel détaillé, flèche du sens du mouvement.
 */
/** Avancement 0 -> 1 d'une répétition en boucle : montée, courte pause, descente plus lente, pause. */
const REP_MS = 3400;
function repT(ms: number) {
  const x = (ms % REP_MS) / REP_MS, sm = (v: number) => v * v * (3 - 2 * v);
  if (x < 0.4) return sm(x / 0.4);
  if (x < 0.5) return 1;
  if (x < 0.9) return 1 - sm((x - 0.5) / 0.4);
  return 0;
}
/** Horloge de la répétition animée (≈ 25 images/s), arrêtée quand l'animation est coupée. */
export function useRep(active: boolean) {
  const [t, setT] = React.useState(0);
  React.useEffect(() => {
    if (!active) { setT(0); return; }
    const t0 = Date.now(), iv = setInterval(() => setT(repT(Date.now() - t0)), 40);
    return () => clearInterval(iv);
  }, [active]);
  return t;
}
const mix = (a: P, b: P | undefined, t: number): P => (b ? lerp(a, b, t) : a);

export function Figure({ pose, size = 96, accent = '#A78BFA', line = '#E9E4FF', dim = false, animate = false, at }: { pose: Pose; size?: number; accent?: string; line?: string; dim?: boolean; animate?: boolean; /** figer l'image à cet avancement (0 à 1) */ at?: number }) {
  const A = POSES[pose] ?? POSES.bench;
  const loop = useRep(animate && at == null);
  const t = at ?? loop;
  animate = animate || at != null;
  const B = POSE_B[pose];
  let d: Def = A;
  let eqx: Eq[] | undefined = A.eq;
  if (animate && B) {
    d = { ...A };
    for (const kk of ['hd', 'n', 'h', 'e', 'w', 'k', 'f', 'e2', 'w2', 'k2', 'f2', 's', 's2'] as const) { const a = A[kk]; if (a) (d as any)[kk] = mix(a, B[kk], t); }
    // le matériel tenu en main (ou fixé au pied) suit le membre ; le reste (banc, barres) reste en place
    const joints: [P | undefined, P | undefined][] = [[A.w, d.w], [A.w2, d.w2], [A.f, d.f]];
    const near = (p: P) => { let best: [P, P] | null = null, bd = 5.01; for (const [o, n2] of joints) { if (!o || !n2) continue; const dd = Math.hypot(o[0] - p[0], o[1] - p[1]); if (dd < bd) { bd = dd; best = [o, n2]; } } return best; };
    const mv = (p: P, i: number): P => { const j = near(p); if (j) return [p[0] + j[1][0] - j[0][0], p[1] + j[1][1] - j[0][1]]; const sh = B.shift?.[i]; return sh ? [p[0] + sh[0] * t, p[1] + sh[1] * t] : p; };
    eqx = A.eq?.map((q, i) => (q.t === 'plate' || q.t === 'db' || q.t === 'wheel' ? { ...q, p: mv(q.p, i) } : q.t === 'cable' ? { ...q, b: near(q.b) ? mv(q.b, i) : q.b } : q.t === 'bar' && B.shift?.[i] ? { ...q, a: mv(q.a, i), b: mv(q.b, i) } : q));
  }
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const sh = d.s ?? d.n, sh2 = d.s2 ?? d.n;
  const near = [cap(lerp(d.n, d.h, 0.08), d.h, 5.6, 4.6), cap(lerp(d.n, d.h, 0.05), lerp(d.n, d.h, 0.45), 6.4, 5.4), cap(d.n, d.hd, 1.9, 1.9),
    cap(sh, d.e, 3.1, 2.4), cap(d.e, d.w, 2.4, 1.7), cap(d.h, d.k, 4.4, 3.0), cap(d.k, d.f, 2.9, 1.8), d.face ? cap(sh, sh2, 3.2, 3.2) : ''].join('');
  const far = [d.e2 ? cap(sh2, d.e2, 2.9, 2.2) + cap(d.e2, d.w2 ?? d.e2, 2.2, 1.6) : '', d.k2 ? cap(d.h, d.k2, 4.1, 2.8) + cap(d.k2, d.f2 ?? d.k2, 2.7, 1.7) : ''].join('');
  const gear = '#9A96B8', big = size >= 80, sw = size > 150 ? 1.1 : 1.5;
  const ar = big && !animate ? ARROWS[pose] : undefined;
  let arrow: React.ReactNode = null;
  if (ar) {
    const [[x1, y1], [x2, y2], bend] = ar, L = Math.hypot(x2 - x1, y2 - y1), cx = (x1 + x2) / 2 - ((y2 - y1) / L) * bend, cy = (y1 + y2) / 2 + ((x2 - x1) / L) * bend;
    let tx = x2 - cx, ty = y2 - cy; const tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
    arrow = <G><Path d={`M${x1} ${y1}Q${f2(cx)} ${f2(cy)} ${x2} ${y2}`} fill="none" stroke={accent} strokeWidth={1} strokeDasharray="2.2 1.8" strokeLinecap="round" opacity={0.9} />
      <Path d={`M${f2(x2 - tx * 3.2 - ty * 2.2)} ${f2(y2 - ty * 3.2 + tx * 2.2)}L${x2} ${y2}L${f2(x2 - tx * 3.2 + ty * 2.2)} ${f2(y2 - ty * 3.2 - tx * 2.2)}`} fill="none" stroke={accent} strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" /></G>;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" opacity={dim ? 0.55 : 1}>
      <Defs>
        <RadialGradient id={`m${id}`} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={accent} stopOpacity={1} /><Stop offset="0.55" stopColor={accent} stopOpacity={0.55} /><Stop offset="1" stopColor={accent} stopOpacity={0} /></RadialGradient>
        <LinearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#2B2247" /><Stop offset="1" stopColor="#1A1430" /></LinearGradient>
        <ClipPath id={`c${id}`}><Path d={near} /></ClipPath>
      </Defs>
      <Ellipse cx={50} cy={88.5} rx={38} ry={2.2} fill={accent} opacity={0.1} />
      <Path d="M8 88.5H92" stroke={gear} strokeOpacity={0.3} strokeWidth={0.6} />
      {big && <Path d={Array.from({ length: 9 }, (_, i) => `M${10 + i * 10} 86.5V88.5`).join('')} stroke={gear} strokeOpacity={0.35} strokeWidth={0.5} />}
      {(eqx ?? []).map((q, i) => {
        if (q.t === 'bench') {
          const [x1, y1] = q.a, [x2, y2] = q.b, ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, L = Math.hypot(x2 - x1, y2 - y1);
          return <G key={i}>
            <G transform={`translate(${x1} ${y1}) rotate(${ang.toFixed(1)})`}><Rect x={0} y={-1} width={L} height={4.2} rx={2} fill="#2A2342" stroke={gear} strokeWidth={0.8} /><Path d={`M1 3.2H${f2(L - 1)}`} stroke="#0E0B19" strokeWidth={0.8} /></G>
            {[[x1 + 5, y1 + 3], [x2 - 5, y2 + 3]].filter(([, yy]) => yy < 86).map(([xx, yy], j) => <Path key={j} d={`M${f2(xx)} ${f2(yy)}V87M${f2(xx - 4)} 87.6H${f2(xx + 4)}`} stroke={gear} strokeWidth={1.3} strokeLinecap="round" />)}
          </G>;
        }
        if (q.t === 'bar') return <Path key={i} d={seg(q.a, q.b)} stroke={gear} strokeWidth={1.6} strokeLinecap="round" />;
        if (q.t === 'cable') return <G key={i}><Path d={seg(q.a, q.b)} stroke={gear} strokeOpacity={0.8} strokeWidth={0.7} /><Circle cx={q.a[0]} cy={q.a[1]} r={2.6} fill="#2A2342" stroke={gear} strokeWidth={0.9} /><Circle cx={q.a[0]} cy={q.a[1]} r={0.8} fill={gear} /></G>;
        if (q.t === 'plate') { const r = q.r ?? 9; return <G key={i}><Circle cx={q.p[0]} cy={q.p[1]} r={r} fill="#231C38" stroke={gear} strokeWidth={1.1} /><Circle cx={q.p[0]} cy={q.p[1]} r={r * 0.72} fill="none" stroke={gear} strokeOpacity={0.45} strokeWidth={0.6} /><Circle cx={q.p[0]} cy={q.p[1]} r={r * 0.22} fill="#3A3157" stroke={gear} strokeWidth={0.7} /></G>; }
        if (q.t === 'wheel') return <G key={i}><Circle cx={q.p[0]} cy={q.p[1]} r={4.2} fill="#231C38" stroke={gear} strokeWidth={1.1} /><Circle cx={q.p[0]} cy={q.p[1]} r={1.2} fill={gear} /></G>;
        return <G key={i} transform={`translate(${q.p[0]} ${q.p[1]})`}><Rect x={-1.6} y={-1} width={3.2} height={2} fill={gear} /><Path d="M-5.4 -2.6L-3.4 -3.6L-1.6 -2.6V2.6L-3.4 3.6L-5.4 2.6Z M5.4 -2.6L3.4 -3.6L1.6 -2.6V2.6L3.4 3.6L5.4 2.6Z" fill="#2A2342" stroke={gear} strokeWidth={0.8} strokeLinejoin="round" /></G>;
      })}
      {far ? <Path d={far} fill="#120E22" stroke={line} strokeOpacity={0.28} strokeWidth={1.1} /> : null}
      {far ? <Path d={far} fill="#120E22" /> : null}
      <Path d={near} fill="none" stroke={line} strokeWidth={sw} strokeLinejoin="round" />
      <Path d={near} fill={`url(#b${id})`} />
      <G clipPath={`url(#c${id})`}>{d.hi.map(([x, y, rx, ry], i) => <Ellipse key={i} cx={x} cy={y} rx={rx * 1.5} ry={ry * 1.5} fill={`url(#m${id})`} />)}</G>
      <Circle cx={d.hd[0]} cy={d.hd[1]} r={7} fill={accent} opacity={0.1} />
      <Circle cx={d.hd[0]} cy={d.hd[1]} r={5} fill={`url(#b${id})`} stroke={line} strokeWidth={sw} />
      {arrow}
    </Svg>);
}
