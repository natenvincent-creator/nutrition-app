/**
 * Mannequin Holmos (style « matière d'Olos ») : géométrie pure, sans rendu.
 * Repère 0-100, sol à y = 88, vue de profil (ou de face si `face`).
 * Une animation = deux images clés A (départ) et B (arrivée) ; toutes les formes gardent
 * la même structure d'une image à l'autre, ce qui permet de les interpoler (Skia) ou de les
 * animer en SVG.
 */
export type P = [number, number];
export type Sex = 'h' | 'f';
export type Muscle = 'pec' | 'abs' | 'obliques' | 'glutes' | 'lombaires' | 'lats' | 'traps' | 'biceps' | 'triceps' | 'delt' | 'forearm' | 'quads' | 'ischios' | 'calves' | 'adductors';
export type Eq =
  | { t: 'bench'; a: P; b: P }
  | { t: 'plate'; p: P; r?: number; back?: boolean }
  | { t: 'ez'; p: P; r?: number }
  | { t: 'db'; p: P; rot?: [number, number] }
  | { t: 'kb'; p: P }
  | { t: 'wheel'; p: P }
  | { t: 'bar'; a: P; b: P; hold?: 'w' | 'w2' }
  | { t: 'post'; a: P; b: P }
  | { t: 'pad'; a: P; b: P; w?: number; behind?: boolean }
  | { t: 'cable'; a: P; b: P }
  | { t: 'cableh'; a: P; b: P }
  | { t: 'rope'; a: P; b: P }
  | { t: 'lever'; a: P; b: P }
  | { t: 'band'; a: P; b: P };
export interface Frame {
  hd: P; n: P; h: P; e: P; w: P; k: P; f: P;
  e2?: P; w2?: P; k2?: P; f2?: P; s?: P; s2?: P;
}
export interface Anim {
  A: Frame & { face?: boolean; torso?: 1 | -1 };
  B?: Partial<Frame> & { shift?: Record<number, P> };
  eq?: Eq[];
  mus: Muscle[];
  /** Image de la contraction maximale (muscle le plus serré) : « A » ou « B ». Absent = rythme symétrique. */
  peak?: 'A' | 'B';
  /** Sens de rotation imposé à un os (1 = vers le bas puis vers l'arrière, -1 = l'inverse) quand le chemin le plus court passerait par le corps. */
  /** Poignets qui suivent une ligne droite de A à B (barre guidée) : coudes et épaules s'adaptent (cinématique inverse). */
  ik?: ('w' | 'w2')[];
  /** Le câble doit rester presque vertical. */
  vertical?: boolean;
  turn?: Partial<Record<'e' | 'w' | 'k' | 'f' | 'e2' | 'w2' | 'k2' | 'f2' | 'n' | 'hd', 1 | -1>>;
}

const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
const len = (a: P) => Math.hypot(a[0], a[1]) || 1e-6;
const norm = (a: P) => mul(a, 1 / len(a));
const perp = (a: P): P => [-a[1], a[0]];
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1];
export const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const f = (n: number) => (Math.round(n * 10) / 10).toString();
const pt = (p: P) => `${f(p[0])} ${f(p[1])}`;

function spline(ps: P[], closed: boolean) {
  const n = ps.length, g = (i: number) => (closed ? ps[(i + n) % n] : ps[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${pt(ps[0])}`;
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    d += `C${pt(add(p1, mul(sub(p2, p0), 1 / 6)))} ${pt(sub(p2, mul(sub(p3, p1), 1 / 6)))} ${pt(p2)}`;
  }
  return d + (closed ? 'Z' : '');
}
const T5 = [0, 0.25, 0.5, 0.75, 1];
type R5 = number[];
/** Membre galbé : deux bords lissés + bouts arrondis. */
function limb(a: P, b: P, r: R5) {
  const dir = norm(sub(b, a)), nr = perp(dir);
  const L = T5.map((t, i) => add(lerp(a, b, t), mul(nr, r[i]))), R = T5.map((t, i) => add(lerp(a, b, t), mul(nr, -r[i])));
  return spline([...L, add(b, mul(dir, r[4] * 0.95)), ...R.slice().reverse(), add(a, mul(dir, -r[0] * 0.95))], true);
}
function band(a: P, b: P, r: R5, side: number, t0: number, t1: number, w: number) {
  const dir = norm(sub(b, a)), nr = mul(perp(dir), side), ts = T5.map((x) => t0 + (t1 - t0) * x);
  const rad = (tt: number) => { const t = Math.max(0, Math.min(1, tt)), i = Math.min(3, Math.floor(t * 4)), u = t * 4 - i; return r[i] + (r[i + 1] - r[i]) * u; };
  const outer = ts.map((t) => add(lerp(a, b, t), mul(nr, rad(t) * 0.92)));
  const inner = ts.map((t, i) => add(lerp(a, b, t), mul(nr, rad(t) * (0.92 - 2 * w * Math.sin(Math.PI * (0.15 + 0.7 * i / 4))))));
  return spline([...outer, ...inner.reverse()], true);
}
/**
 * Cercle en quatre courbes. Pas d'arc SVG : selon l'arrondi, Skia découpe un arc en un nombre variable de morceaux, les images clés
 * ne se correspondent plus et la forme reste figée (le disque se séparait de la barre).
 */
const circ = (c: P, r: number) => {
  const h = r * 0.5523, [x, y] = c, q = (...v: number[]) => v.map(f).join(' ');
  return `M${q(x - r, y)}C${q(x - r, y + h, x - h, y + r, x, y + r)}C${q(x + h, y + r, x + r, y + h, x + r, y)}C${q(x + r, y - h, x + h, y - r, x, y - r)}C${q(x - h, y - r, x - r, y - h, x - r, y)}Z`;
};
function headShape(c: P, n: P, fv: P | null, hr: [number, number]) {
  const ax = norm(sub(c, n)), ps: P[] = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ps.push(add(c, [Math.cos(a) * hr[0], Math.sin(a) * hr[1]])); }
  if (fv) { const chin = add(add(c, mul(fv, 3.4)), mul(ax, -3.9)); let bi = 0, bd = 1e9; ps.forEach((p, i) => { const dd = len(sub(p, chin)); if (dd < bd) { bd = dd; bi = i; } }); ps[bi] = chin; }
  return spline(ps, true);
}

type Prof = [number, number][];
const BODY: Record<Sex, { F: Prof; B: Prof; UA: R5; FA: R5; TH: R5; SH: R5; head: [number, number] }> = {
  h: {
    F: [[1, 1.9], [0.93, 3.6], [0.82, 6.2], [0.68, 6.6], [0.57, 5.0], [0.4, 4.0], [0.22, 4.1], [0.06, 4.6], [-0.07, 3.2]],
    B: [[-0.1, -3.6], [-0.02, -5.9], [0.13, -5.3], [0.3, -3.7], [0.48, -4.4], [0.68, -5.7], [0.86, -5.4], [0.96, -3.4], [1.02, -1.9]],
    UA: [3.5, 3.2, 3.05, 2.6, 2.2], FA: [2.3, 2.55, 2.2, 1.8, 1.45], TH: [5.2, 4.9, 4.3, 3.6, 2.8], SH: [2.8, 3.15, 2.7, 2.0, 1.55], head: [4.6, 4.9],
  },
  f: {
    F: [[1, 1.7], [0.93, 3.0], [0.8, 5.4], [0.7, 6.0], [0.6, 4.3], [0.42, 3.2], [0.24, 3.6], [0.06, 4.6], [-0.07, 3.3]],
    B: [[-0.12, -3.8], [-0.03, -6.6], [0.13, -5.8], [0.3, -3.5], [0.48, -3.7], [0.68, -4.6], [0.86, -4.4], [0.96, -2.9], [1.02, -1.7]],
    UA: [3.0, 2.75, 2.6, 2.25, 1.95], FA: [2.05, 2.2, 1.95, 1.6, 1.3], TH: [5.6, 5.2, 4.4, 3.6, 2.7], SH: [2.6, 2.95, 2.5, 1.85, 1.45], head: [4.3, 4.6],
  },
};
type MDef = { torso: Prof } | { limb: 'ua' | 'fa' | 'th' | 'sh'; side: number; t: [number, number]; w: number };
const MUSCLES: Record<Muscle, MDef> = {
  pec: { torso: [[0.9, 1.2], [0.86, 4.6], [0.74, 5.6], [0.63, 5.2], [0.62, 1.4]] },
  abs: { torso: [[0.56, 1.2], [0.55, 3.9], [0.3, 3.5], [0.1, 3.9], [0.1, 1.0]] },
  obliques: { torso: [[0.55, 0.2], [0.52, 3.2], [0.3, 3.0], [0.12, 3.4], [0.14, -0.4], [0.35, -1.2]] },
  glutes: { torso: [[0.2, -2.2], [0.14, -4.9], [-0.02, -5.5], [-0.1, -3.2], [0.0, -1.8]] },
  lombaires: { torso: [[0.45, -1.4], [0.46, -4.0], [0.3, -3.5], [0.16, -4.4], [0.18, -1.4]] },
  lats: { torso: [[0.86, -1.6], [0.84, -4.8], [0.68, -5.3], [0.5, -4.1], [0.46, -1.6]] },
  traps: { torso: [[1.02, -0.6], [0.97, -2.9], [0.84, -4.6], [0.8, -2.0]] },
  biceps: { limb: 'ua', side: 1, t: [0.2, 0.86], w: 0.42 },
  triceps: { limb: 'ua', side: -1, t: [0.18, 0.86], w: 0.42 },
  delt: { limb: 'ua', side: 0, t: [-0.05, 0.36], w: 0.5 },
  forearm: { limb: 'fa', side: 1, t: [0.06, 0.55], w: 0.4 },
  quads: { limb: 'th', side: 1, t: [0.08, 0.9], w: 0.46 },
  ischios: { limb: 'th', side: -1, t: [0.12, 0.88], w: 0.4 },
  adductors: { limb: 'th', side: -1, t: [0.05, 0.55], w: 0.3 },
  calves: { limb: 'sh', side: -1, t: [0.08, 0.55], w: 0.5 },
};

const MOVING: Eq['t'][] = ['plate', 'db', 'wheel', 'ez', 'kb'];
const ENDS: Eq['t'][] = ['cable', 'rope', 'lever', 'cableh', 'band'];
type EqF = Eq & { r0?: number };
const KEYS = ['hd', 'n', 'h', 'e', 'w', 'k', 'f', 'e2', 'w2', 'k2', 'f2', 's', 's2'];
const same = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
/**
 * Enfant d'un os : la longueur de l'os et son angle sont interpolés (et non les positions), donc les os gardent leur taille pendant tout
 * le mouvement. Un point qui ne bouge pas entre A et B (pied au sol, mains sur la barre) reste planté ; le coude ou le genou se plie alors
 * (cinématique inverse à deux os) au lieu de laisser le membre s'allonger ou se raccourcir.
 */
function rotChild(cA: P, cB: P, pA: P, pB: P, pT: P, t: number, turn?: 1 | -1): P {
  const la = len(sub(cA, pA)), lb = len(sub(cB, pB)), a0 = Math.atan2(cA[1] - pA[1], cA[0] - pA[0]);
  let da = Math.atan2(cB[1] - pB[1], cB[0] - pB[0]) - a0;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  if (turn && Math.sign(da) !== turn && Math.abs(da) > 1e-6) da += turn * 2 * Math.PI;
  // un balayage de plus de 135° sans sens imposé se fait dans la profondeur (écarté / refermé) : en vue de profil, l'os se raccourcit puis se rallonge
  if (!turn && Math.abs(da) > 2.36) return add(pT, lerp(sub(cA, pA), sub(cB, pB), t));
  const l = la + (lb - la) * t, a = a0 + da * t;
  return [pT[0] + l * Math.cos(a), pT[1] + l * Math.sin(a)];
}
/** Deuxième os d'un membre : on interpole l'angle de l'articulation (coude, genou) par rapport au premier os, qui lui garde sa propre trajectoire. */
function relChild(eA: P, eB: P, rA: P, mA: P, rB: P, mB: P, rT: P, mT: P, t: number): P {
  const ang = (a: P, b: P) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const norm2 = (x: number) => { while (x > Math.PI) x -= 2 * Math.PI; while (x < -Math.PI) x += 2 * Math.PI; return x; };
  const relA = norm2(ang(mA, eA) - ang(rA, mA)), relB = norm2(ang(mB, eB) - ang(rB, mB));
  const la = len(sub(eA, mA)), lb = len(sub(eB, mB)), l = la + (lb - la) * t, a = ang(rT, mT) + relA + (relB - relA) * t;
  return [mT[0] + l * Math.cos(a), mT[1] + l * Math.sin(a)];
}
function ik(r: P, tg: P, l1: number, l2: number, side: number): P {
  const v0 = sub(tg, r), D0 = len(v0), dir = mul(v0, 1 / D0);
  if (D0 >= l1 + l2 - 0.02) return add(r, mul(dir, l1));
  const D = Math.max(D0, Math.abs(l1 - l2) + 0.02), a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return add(add(r, mul(dir, a)), mul(perp(dir), hh * side));
}
function bendSide(r: P, m: P, tg: P): number { return dot(sub(m, r), perp(norm(sub(tg, r)))); }
/** Centre de la paume : un peu au-delà du poignet, dans l'axe de l'avant-bras (c'est là que la main dessinée serre la poignée). */
const PALM = 1.3;
export const palmOf = (e: P, w: P): P => add(w, mul(norm(sub(w, e)), PALM));
const segDist = (p: P, a: P, b: P) => { const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1e-6))); return len(sub(p, add(a, mul(ab, t)))); };
type Hand = 'w' | 'w2';
const HOLD_CACHE = new WeakMap<Anim, { snap: Record<number, Hand>; fist: Hand[]; endOn: Hand[] }>();
/** Quelle main tient quel matériel (d'après la position de départ) : le matériel est ensuite collé à la paume dessinée, à chaque image. */
export function holders(an: Anim) {
  let r = HOLD_CACHE.get(an);
  if (r) return r;
  const A = an.A as any, hands: [Hand, P][] = [];
  if (A.w && A.e) hands.push(['w', palmOf(A.e, A.w)]);
  if (A.w2 && A.e2) hands.push(['w2', palmOf(A.e2, A.w2)]);
  const snap: Record<number, Hand> = {}, fist = new Set<Hand>(), endOn = new Set<Hand>();
  (an.eq || []).forEach((q: any, i) => {
    const dist = (h: P) => ('p' in q ? len(sub(q.p, h)) : q.t === 'bar' ? segDist(h, q.a, q.b) : ['cable', 'cableh', 'rope', 'lever', 'band'].includes(q.t) ? len(sub(q.b, h)) : 99);
    const best = hands.map(([n, h]) => [n, dist(h)] as const).sort((a, b) => a[1] - b[1])[0];
    if (!best || best[1] > 6 || ['bench', 'pad', 'post'].includes(q.t)) return;
    fist.add(best[0]);
    if (q.t === 'plate' || q.t === 'ez') endOn.add(best[0]);
    if (q.t !== 'bar' || q.hold) snap[i] = best[0];
  });
  r = { snap, fist: [...fist], endOn: [...endOn] };
  HOLD_CACHE.set(an, r);
  return r;
}
export function frameOf(an: Anim, t: number) {
  const A = an.A as any, B0 = (an.B || {}) as any, d: any = { ...A }, B: any = { ...A };
  for (const k of KEYS) if (B0[k]) B[k] = B0[k];
  const face = !!A.face;
  for (const k of ['h', 's', 's2']) if (A[k]) d[k] = lerp(A[k], B[k], t);
  const fk = (c: string, p: string) => { if (A[c]) d[c] = rotChild(A[c], B[c], A[p], B[p], d[p], t, (an.turn as any)?.[c]); };
  fk('n', 'h'); fk('hd', 'n');
  const sh = (F: any): P => (face ? F.s : lerp(F.n, F.h, 0.1)), sh2 = (F: any): P => (face ? F.s2 : lerp(F.n, F.h, 0.12));
  const chain = (root: (F: any) => P, m: string, e: string) => {
    if (!A[m]) return;
    const rA = root(A), rB = root(B), rD = root(d);
    if (A[e] && an.ik?.includes(e as any)) {
      let sg = bendSide(rA, A[m], A[e]); if (Math.abs(sg) < 0.4) sg = 1;
      d[e] = lerp(A[e], B[e], t); d[m] = ik(rD, d[e], len(sub(A[m], rA)), len(sub(A[e], A[m])), Math.sign(sg));
    } else if (A[e] && same(A[e], B[e]) && !same(rA, rB)) {
      let sg = bendSide(rA, A[m], A[e]); if (Math.abs(sg) < 0.4) sg = bendSide(rB, B[m], B[e]);
      d[e] = A[e]; d[m] = ik(rD, A[e], len(sub(A[m], rA)), len(sub(A[e], A[m])), Math.abs(sg) < 0.4 ? 1 : Math.sign(sg));
    } else {
      d[m] = rotChild(A[m], B[m], rA, rB, rD, t, (an.turn as any)?.[m]);
      if (A[e]) d[e] = same(A[e], B[e]) && same(A[m], B[m]) ? A[e] : relChild(A[e], B[e], rA, A[m], rB, B[m], rD, d[m], t);
    }
  };
  chain(sh, 'e', 'w'); chain(sh2, 'e2', 'w2');
  chain((F: any) => F.h, 'k', 'f'); chain((F: any) => F.h, 'k2', 'f2');
  const joints: [P, P][] = [[A.w, d.w], [A.w2, d.w2], [A.f, d.f], [A.f2, d.f2], [A.h, d.h], [A.n, d.n]].filter((x) => x[0] && x[1]) as [P, P][];
  const near = (p: P, lim = 5.01) => { let best: [P, P] | null = null, bd = lim; for (const [o, n2] of joints) { const dd = Math.hypot(o[0] - p[0], o[1] - p[1]); if (dd < bd) { bd = dd; best = [o, n2]; } } return best; };
  const mv = (p: P, i: number): P => { const j = near(p); if (j) return add(p, sub(j[1], j[0])); const sh = B.shift?.[i]; return sh ? add(p, mul(sh, t)) : p; };
  d.eq = (an.eq || []).map((q: any, i: number): EqF => {
    if (MOVING.includes(q.t)) return { ...q, p: mv(q.p, i), r0: q.rot ? q.rot[0] + (q.rot[1] - q.rot[0]) * t : 0 };
    if (ENDS.includes(q.t)) { const nj = near(q.b, 8); return { ...q, b: nj ? add(q.b, sub(nj[1], nj[0])) : q.b }; }
    if (q.t === 'bar' && q.hold && d[q.hold]) { const dv = sub(d[q.hold], A[q.hold]); return { ...q, a: add(q.a, dv), b: add(q.b, dv) }; }
    if ((q.t === 'bar' || q.t === 'pad' || q.t === 'post' || q.t === 'bench') && B.shift?.[i]) return { ...q, a: add(q.a, mul(B.shift[i], t)), b: add(q.b, mul(B.shift[i], t)) };
    return q;
  });
  // le matériel tenu est collé à la paume visible (et non au poignet) : il suit exactement la main dessinée
  const H = holders(an);
  d.eq = d.eq.map((q: any, i: number) => {
    const hn = H.snap[i];
    if (!hn) return q;
    const pm = palmOf(d[hn === 'w' ? 'e' : 'e2'], d[hn]);
    if ('p' in q) return { ...q, p: pm };
    if (q.t === 'bar') { const dv = sub(pm, lerp(q.a, q.b, 0.5)); return { ...q, a: add(q.a, dv), b: add(q.b, dv) }; }
    return { ...q, b: pm };
  });
  d.palms = H.endOn.map((h) => palmOf(d[h === 'w' ? 'e' : 'e2'], d[h]));
  return d as Frame & { eq: EqF[]; face?: boolean; palms: P[] };
}

export interface Sides { torso: number; ua: number; th: number; feet: number; sex: Sex }
export function sidesOf(an: Anim, sex: Sex): Sides {
  const A = frameOf(an, 0), B = frameOf(an, 1);
  const u = norm(sub(A.n, A.h)), cand = perp(u);
  let torso: number;
  if (Math.abs(u[1]) < 0.55) { const mid = lerp(A.h, A.n, 0.6); torso = dot(sub(A.w, mid), cand) >= 0 ? 1 : -1; }
  else torso = cand[0] >= 0 ? 1 : -1;
  if (an.A.torso) torso = an.A.torso;
  const v = mul(cand, torso);
  const sideToward = (a: P, b: P, c: P) => dot(sub(c, b), perp(norm(sub(b, a))));
  let best = 0;
  for (const F of [A, B]) { const sh = lerp(F.n, F.h, 0.1), x = sideToward(sh, F.e, F.w); if (Math.abs(x) > Math.abs(best)) best = x; }
  const ua = Math.abs(best) > 1.2 ? Math.sign(best) : (dot(perp(norm(sub(A.e, lerp(A.n, A.h, 0.1)))), v) >= 0 ? 1 : -1);
  best = 0;
  for (const F of [A, B]) { const x = sideToward(F.h, F.k, F.f); if (Math.abs(x) > Math.abs(best)) best = x; }
  const th = Math.abs(best) > 1.2 ? -Math.sign(best) : (dot(perp(norm(sub(A.k, A.h))), v) >= 0 ? 1 : -1);
  const dk = A.k[0] - A.h[0];
  const feet = Math.abs(dk) > 3 ? Math.sign(dk) : (v[0] >= 0 ? 1 : -1);
  return { torso, ua, th, feet, sex };
}

export interface Gear { kind: 'bench' | 'bar' | 'post' | 'pad' | 'cable' | 'rope' | 'lever' | 'plate' | 'ez' | 'db' | 'band'; front?: boolean; d: string; d2?: string; d3?: string }
function gearOf(eq: EqF[]): Gear[] {
  return eq.map((q): Gear => {
    switch (q.t) {
      case 'bench': {
        const dir = norm(sub(q.b, q.a)), nr = perp(dir);
        const p = [add(q.a, mul(nr, -1.2)), add(q.b, mul(nr, -1.2)), add(q.b, mul(nr, 2.6)), add(q.a, mul(nr, 2.6))];
        const legs = [add(q.a, mul(dir, 5)), add(q.b, mul(dir, -5))].map((x) => (x[1] < 84 ? `M${pt(add(x, [0, 2.6]))}V87M${f(x[0] - 4)} 87.6H${f(x[0] + 4)}` : `M${pt(x)}L${pt(x)}`)).join('');
        return { kind: 'bench', d: `M${pt(p[0])}L${pt(p[1])}L${pt(p[2])}L${pt(p[3])}Z`, d2: legs };
      }
      case 'bar': return { kind: 'bar', d: `M${pt(q.a)}L${pt(q.b)}` };
      case 'post': return { kind: 'post', d: `M${pt(q.a)}L${pt(q.b)}` };
      case 'band': return { kind: 'band', d: `M${pt(q.a)}L${pt(q.b)}` };
      case 'pad': {
        const dir = norm(sub(q.b, q.a)), nr = perp(dir), w = q.w ?? 1.8;
        return { kind: 'pad', front: !q.behind, d: `M${pt(add(q.a, mul(nr, w)))}L${pt(add(q.b, mul(nr, w)))}Q${pt(add(q.b, mul(dir, w)))} ${pt(add(q.b, mul(nr, -w)))}L${pt(add(q.a, mul(nr, -w)))}Q${pt(add(q.a, mul(dir, -w)))} ${pt(add(q.a, mul(nr, w)))}Z` };
      }
      case 'cable': return { kind: 'cable', d: `M${pt(q.a)}L${pt(q.b)}`, d2: circ(q.a, 2.4) };
      case 'cableh': { const nr = perp(norm(sub(q.b, q.a))); return { kind: 'cable', d: `M${pt(q.a)}L${pt(q.b)}M${pt(add(q.b, mul(nr, 2.4)))}L${pt(add(q.b, mul(nr, -2.4)))}`, d2: circ(q.a, 2.4) }; }
      case 'rope': {
        const dir = norm(sub(q.b, q.a)), nr = perp(dir), m = add(q.b, mul(dir, -1.4));
        return { kind: 'rope', d: `M${pt(q.a)}L${pt(m)}`, d2: circ(q.a, 2.4), d3: `M${pt(m)}L${pt(add(add(q.b, mul(dir, 3.2)), mul(nr, 1.6)))}M${pt(m)}L${pt(add(add(q.b, mul(dir, 3.2)), mul(nr, -1.6)))}` };
      }
      case 'lever': return { kind: 'lever', front: false, d: `M${pt(q.a)}L${pt(q.b)}`, d2: circ(q.a, 1.8), d3: circ(q.b, 1.4) };
      case 'plate': { const r = q.r ?? 9; return { kind: 'plate', front: false, d: circ(q.p, r), d2: circ(q.p, r * 0.7), d3: circ(q.p, r * 0.2) }; }
      case 'wheel': return { kind: 'plate', d: circ(q.p, 4.2), d2: circ(q.p, 3), d3: circ(q.p, 1.1) };
      case 'ez': { const r = q.r ?? 6, p = q.p; return { kind: 'ez', front: false, d: circ(p, r), d2: circ(p, r * 0.7), d3: `M${f(p[0] - r * 0.55)} ${f(p[1] + 0.6)}L${f(p[0] - r * 0.2)} ${f(p[1] - 0.9)}L${f(p[0] + r * 0.2)} ${f(p[1] + 0.9)}L${f(p[0] + r * 0.55)} ${f(p[1] - 0.6)}` }; }
      case 'kb': { const p = q.p; return { kind: 'db', front: false, d: circ([p[0], p[1] - 1.26], 2.2) + circ([p[0], p[1] + 3.8], 4.2) }; }
      default: {
        const p = q.p, a = ((q as EqF).r0 || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
        const R = (x: number, y: number) => `${f(p[0] + x * ca - y * sa)} ${f(p[1] + x * sa + y * ca)}`;
        return { kind: 'db', front: false, d: `M${R(-5.4, -2.8)}L${R(-2, -2.8)}L${R(-2, 2.8)}L${R(-5.4, 2.8)}ZM${R(2, -2.8)}L${R(5.4, -2.8)}L${R(5.4, 2.8)}L${R(2, 2.8)}ZM${R(-2, -0.8)}L${R(2, -0.8)}L${R(2, 0.8)}L${R(-2, 0.8)}Z` };
      }
    }
  });
}

export interface Shapes {
  /** corps proche (torse, cou, tête, cheveux, jambe proche) */
  near: string[];
  /** bras proche */
  arm: string[];
  /** membres éloignés */
  far: string[];
  /** muscle principal (le premier de la liste) */
  mus: string;
  /** muscles qui aident, plus discrets */
  mus2: string;
  /** lignes anatomiques (grand format) */
  detail: string;
  /** fibres (dans le muscle travaillé) */
  fib: string;
  gear: Gear[];
  /** poings fermés sur la poignée (par-dessus le matériel) */
  fist: string;
}

export function shapes(an: Anim, t: number, sides: Sides): Shapes {
  const BD = BODY[sides.sex], FRONT = BD.F, BACK = BD.B;
  const d = frameOf(an, t), u0 = sub(d.n, d.h), L = len(u0), u = norm(u0), k = L / 25;
  const face = !!an.A.face;
  const v = mul(perp(u), sides.torso);
  const T = (s: number, off: number) => add(add(d.h, mul(u, s * L)), mul(v, off * k));
  let torso: string;
  if (face) {
    const sw = Math.abs((d.s2 as P)[0] - (d.s as P)[0]) / 2 + 1.2;
    const half: [number, number][] = [[1, 2], [0.93, sw], [0.8, sw - 0.6], [0.6, sides.sex === 'f' ? 4.8 : 5.6], [0.4, sides.sex === 'f' ? 4.2 : 4.9], [0.15, sides.sex === 'f' ? 6 : 5.4], [0, sides.sex === 'f' ? 6.2 : 5.8], [-0.06, 3.5]];
    const side: P = [1, 0];
    torso = spline([...half.map(([s, w]) => add(add(d.h, mul(u, s * L)), mul(side, w * k))), ...half.slice().reverse().map(([s, w]) => add(add(d.h, mul(u, s * L)), mul(side, -w * k)))], true);
  } else torso = spline([...FRONT, ...BACK].map(([s, o]) => T(s, o)), true);
  const sh = face ? (d.s as P) : lerp(d.n, d.h, 0.1), sh2 = face ? (d.s2 as P) : lerp(d.n, d.h, 0.12);
  const HD = holders(an);
  /** Poing fermé autour de la poignée : dos de la main, quatre doigts enroulés, pouce dessous. Centré sur la paume, même matière que le bras. */
  const fistAt = (e: P, w: P) => {
    const u2 = norm(sub(w, e)), n2 = perp(u2), c = add(w, mul(u2, 1.3));
    const loc: [number, number][] = [[-2.5, -1.7], [-0.6, -2.0], [1.3, -2.1], [2.3, -1.4], [2.7, -0.2], [2.6, 1.0], [1.7, 1.9], [0.5, 2.0], [-0.2, 2.7], [-1.3, 2.4], [-2.5, 1.7]];
    return spline(loc.map(([x, y]) => add(add(c, mul(u2, x)), mul(n2, y))), true);
  };
  const creases = (e: P, w: P) => { const u2 = norm(sub(w, e)), n2 = perp(u2), c = add(w, mul(u2, 1.3)); return [-0.9, 0.2, 1.2].map((y) => spline([[0.9, y], [2.4, y + 0.15]].map(([x, yy]) => add(add(c, mul(u2, x)), mul(n2, yy))), false)).join(''); };
  const hand = (e: P, w: P) => limb(w, add(w, mul(norm(sub(w, e)), 2.6)), [1.6, 1.65, 1.6, 1.45, 1.3]);
  const foot = (kn: P, fo: P, dirx: number) => {
    const sd = norm(sub(fo, kn)); let fv = perp(sd); if (fv[0] * dirx < 0) fv = mul(fv, -1);
    if (face) return limb(add(fo, mul(sd, -0.4)), add(fo, mul(sd, 2.2)), [1.9, 1.8, 1.6, 1.4, 1.2]);
    // pied à plat quand le tibia est à peu près vertical et la cheville près du sol ; sinon (pointes) incliné ; jamais sous la ligne du sol
    let a0 = add(add(fo, mul(fv, -1.3)), mul(sd, 0.6)), b0 = add(add(fo, mul(fv, 4.6)), mul(sd, 1.5));
    const steep = Math.abs(sd[0]) / (len(sd) || 1), wFlat = Math.max(0, Math.min(1, (0.85 - steep) / 0.3)) * Math.max(0, Math.min(1, (fo[1] - 82) / 4));
    if (wFlat > 0) { a0 = lerp(a0, [fo[0] - 1.8 * dirx, 87.5], wFlat); b0 = lerp(b0, [fo[0] + 4.8 * dirx, 87.5], wFlat); }
    return limb([a0[0], Math.min(a0[1], 87.5)], [b0[0], Math.min(b0[1], 87.5)], [1.9, 1.8, 1.6, 1.3, 1.1]);
  };
  const near = [torso, limb(d.n, lerp(d.n, d.hd, 0.62), [2.3, 2.2, 2.1, 2.05, 2.0]), headShape(d.hd, d.n, face ? null : v, BD.head), limb(d.h, d.k, BD.TH), limb(d.k, d.f, BD.SH), foot(d.k, d.f, sides.feet)];
  if (sides.sex === 'f') {
    const ax = norm(sub(d.hd, d.n)), back: P = face ? [0, 0] : mul(v, -1), sw = Math.sin(t * Math.PI) * 1.2;
    const p0 = add(add(d.hd, mul(back, 3.4)), mul(ax, 2.2)), p1 = add(add(d.hd, mul(back, 6.2)), mul(ax, 0.6));
    const p2 = add(add(add(d.hd, mul(back, 7.2)), mul(ax, -3.2)), [sw, 0]), p3 = add(add(add(d.hd, mul(back, 6.6)), mul(ax, -6.4)), [sw * 1.6, 0]);
    if (face) near.push(limb(add(d.hd, mul(ax, 3.6)), add(d.hd, mul(ax, 5.2)), [2.2, 2.4, 2.4, 2.1, 1.6]));
    else near.push(limb(p0, p1, [1.9, 1.8, 1.7, 1.6, 1.5]), spline([p1, add(p2, mul(perp(ax), 1.4)), add(p3, mul(perp(ax), 0.5)), p3, add(p2, mul(perp(ax), -1.2)), add(p1, mul(perp(ax), -1.1))], true));
  }
  const far: string[] = [];
  if (d.e2) far.push(limb(sh2, d.e2, BD.UA), limb(d.e2, d.w2 || d.e2, BD.FA), HD.fist.includes('w2') && d.w2 ? fistAt(d.e2, d.w2) : hand(d.e2, d.w2 || d.e2));
  if (d.k2) far.push(limb(lerp(d.h, d.n, 0.03), d.k2, BD.TH), limb(d.k2, d.f2 || d.k2, BD.SH), foot(d.k2, d.f2 || d.k2, sides.feet));
  const arm = [limb(sh, d.e, BD.UA), limb(d.e, d.w, BD.FA), HD.fist.includes('w') ? fistAt(d.e, d.w) : hand(d.e, d.w)];
  const lim: Record<string, [P, P, R5, number]> = { ua: [sh, d.e, BD.UA, sides.ua], fa: [d.e, d.w, BD.FA, sides.ua], th: [d.h, d.k, BD.TH, sides.th], sh: [d.k, d.f, BD.SH, sides.th] };
  const musOf = (name: Muscle) => {
    const m = MUSCLES[name];
    if ('torso' in m) {
      if (!face) return spline(m.torso.map(([s, o]) => T(s, o)), true);
      // vue de face : on dessine le muscle des deux côtés, en miroir
      const pts = m.torso.map(([s, o]) => add(add(d.h, mul(u, s * L)), [Math.abs(o) * k * 0.9, 0])) as P[];
      const mir = pts.map((p) => [2 * d.h[0] - p[0], p[1]] as P);
      return spline(pts, true) + spline(mir, true);
    }
    const [a, b, r, sg] = lim[m.limb];
    if (m.side === 0) return band(a, b, r, 1, m.t[0], m.t[1], m.w) + band(a, b, r, -1, m.t[0], m.t[1], m.w);
    let s = band(a, b, r, m.side * sg, m.t[0], m.t[1], m.w);
    if (m.limb === 'ua' && d.e2) s += band(sh2, d.e2, r, m.side * sg, m.t[0], m.t[1], m.w);
    if (m.limb === 'fa' && d.e2) s += band(d.e2, d.w2 || d.e2, r, m.side * sg, m.t[0], m.t[1], m.w);
    if (m.limb === 'th' && d.k2) s += band(lerp(d.h, d.n, 0.03), d.k2, r, m.side * sg, m.t[0], m.t[1], m.w);
    if (m.limb === 'sh' && d.k2) s += band(d.k2, d.f2 || d.k2, r, m.side * sg, m.t[0], m.t[1], m.w);
    return s;
  };
  let detail = '';
  if (!face) {
    const ua = sides.ua, th = sides.th;
    const ln = (a: P, b: P, r: R5, sgn: number, t0: number, t1: number, off: number) => spline([t0, (t0 + t1) / 2, t1].map((tt) => add(lerp(a, b, tt), mul(perp(norm(sub(b, a))), sgn * off * r[2]))), false);
    detail = [
      spline([T(0.64, 5.3), T(0.61, 3.4), T(0.63, 1.2)], false),
      spline([T(0.52, 2.0), T(0.33, 1.9), T(0.12, 2.2)], false),
      spline([T(0.47, 3.6), T(0.45, 2.1)], false), spline([T(0.33, 3.5), T(0.31, 2.1)], false),
      spline([T(0.86, -4.7), T(0.66, -3.6), T(0.5, -2.2)], false),
      ln(sh, d.e, BD.UA, ua, 0.3, 0.85, 0.15), ln(d.h, d.k, BD.TH, th, 0.2, 0.85, 0.25), ln(d.k, d.f, BD.SH, -th, 0.12, 0.5, 0.2),
    ].join('');
  }
  detail += (HD.fist.includes('w') ? creases(d.e, d.w) : '') + (HD.fist.includes('w2') && d.w2 ? creases(d.e2 as P, d.w2 as P) : '');
  const fibL = (a: P, b: P, r: R5, ks: number[]) => ks.map((kk) => spline(T5.map((tt, i) => add(lerp(a, b, tt), mul(perp(norm(sub(b, a))), kk * r[i] * 0.85))), false)).join('');
  const prof = (list: Prof, x: number) => { for (let i = 0; i < list.length - 1; i++) { const [s0, o0] = list[i], [s1, o1] = list[i + 1]; if ((x - s0) * (x - s1) <= 0) return o0 + (o1 - o0) * ((x - s0) / ((s1 - s0) || 1)); } return list[0][1]; };
  const FR = FRONT.slice().reverse(), BK = BACK;
  const tf = face ? '' : [0.18, 0.38, 0.6, 0.82].map((fr) => spline([0.02, 0.22, 0.42, 0.62, 0.82, 0.95].map((x) => T(x, prof(BK, x) + (prof(FR, x) - prof(BK, x)) * fr)), false)).join('');
  const K4 = [-0.6, -0.2, 0.2, 0.6];
  const fib = [tf, fibL(sh, d.e, BD.UA, K4), fibL(d.e, d.w, BD.FA, [-0.4, 0.4]), fibL(d.h, d.k, BD.TH, K4), fibL(d.k, d.f, BD.SH, [-0.4, 0.4])].join('')
    + (d.e2 ? fibL(sh2, d.e2, BD.UA, [-0.4, 0.4]) : '') + (d.k2 ? fibL(lerp(d.h, d.n, 0.03), d.k2, BD.TH, [-0.4, 0.4]) : '');
  return { near, arm, far, mus: musOf(an.mus[0]), mus2: an.mus.slice(1).map(musOf).join('') || musOf(an.mus[0]), detail, fib, gear: gearOf(d.eq), fist: d.palms.map((c: P) => circ(c, 0.9)).join('') || 'M0 0' };
}

/** Images clés pour SVG/Skia : 9 images, assez pour que l'interpolation entre deux d'entre elles reste fidèle à une rotation. */
export const KEY_T = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
/** Durée d'une répétition (s). */
export const REP_S = 3.6;
/**
 * Rythme d'une répétition, en parts de REP_S : effort, tenue à la contraction, retour contrôlé, repos.
 * Sans contraction maximale connue (`peak`), les phases sont symétriques.
 */
export const PHASES = { sym: [0.4, 0.1, 0.4, 0.1], tempo: [0.3, 0.14, 0.46, 0.1] } as const;
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** Avancement de l'effort q (0 = position de départ, 1 = contraction) à l'instant u (0-1) d'une répétition. */
export function repCurve(u: number, an?: Anim): number {
  const [a, b, c] = (an?.peak ? PHASES.tempo : PHASES.sym) as readonly number[];
  if (u < a) return eio(u / a);
  if (u < a + b) return 1;
  if (u < a + b + c) return 1 - eio((u - a - b) / c);
  return 0;
}
/** Position d'animation t (0 = A, 1 = B) pour un avancement d'effort q. */
export const tOf = (an: Anim, q: number) => (an.peak === 'A' ? 1 - q : q);
/** Intensité de contraction (0-1) à la position t. */
export const contraction = (an: Anim, t: number) => (an.peak ? (an.peak === 'B' ? t : 1 - t) : 0.5 + 0.5 * t);

/** Cadrage fixe sur toute la répétition : le mannequin remplit la vignette sans bouger de caméra. */
export function viewOf(an: Anim, sides: Sides): { cx: number; cy: number; s: number } {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const grow = (p: P, r = 0) => { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); y0 = Math.min(y0, p[1] - r); y1 = Math.max(y1, p[1] + r); };
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const d: any = frameOf(an, t);
    for (const k of KEYS) if (d[k]) grow(d[k], k === 'hd' ? 6 : 3.4);
    for (const q of d.eq as EqF[]) { const r = q.t === 'plate' ? q.r ?? 9 : q.t === 'ez' ? q.r ?? 6 : q.t === 'db' || q.t === 'kb' ? 6 : q.t === 'wheel' ? 4 : 1.5; if ('p' in q) grow(q.p, r); else { grow(q.a, 2.5); grow(q.b, 2.5); } }
  }
  grow([50, 89.4]);
  const w = x1 - x0 + 10, h = y1 - y0 + 10, s = Math.min(1.45, Math.max(1, 100 / Math.max(w, h)));
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s };
}
