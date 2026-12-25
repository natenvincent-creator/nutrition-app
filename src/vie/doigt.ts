/**
 * Une phrase tracée au doigt dans la buée : pas une police, des gestes. Chaque lettre est une suite de traits, déformée un peu
 * différemment à chaque fois (penchée, trop haute, mal alignée), avec une pression qui varie et de l'eau qui coule des bas de traits.
 */
type P = [number, number];
/** Largeur puis traits, en hauteur de petite lettre : y vers le haut, 0 = ligne d'écriture. */
const LETTRES: Record<string, [number, P[][]]> = {
  T: [1.15, [[[0, 1.72], [0.55, 1.82], [1.18, 1.76]], [[0.6, 1.86], [0.55, 0.9], [0.62, -0.02]]]],
  u: [0.85, [[[0, 1], [0.02, 0.35], [0.25, 0.02], [0.55, 0.15], [0.7, 0.6], [0.72, 1.02]], [[0.72, 1], [0.71, 0.4], [0.88, 0]]]],
  e: [0.72, [[[0.05, 0.5], [0.4, 0.55], [0.66, 0.72], [0.48, 1], [0.18, 0.92], [0.02, 0.48], [0.16, 0.08], [0.45, 0], [0.74, 0.2]]]],
  s: [0.6, [[[0.6, 0.86], [0.35, 1], [0.08, 0.8], [0.3, 0.52], [0.56, 0.26], [0.32, 0], [-0.02, 0.12]]]],
  t: [0.6, [[[0.3, 1.6], [0.26, 0.6], [0.36, 0.08], [0.62, 0.08]], [[-0.02, 1.04], [0.62, 1.12]]]],
  o: [0.68, [[[0.44, 1], [0.08, 0.8], [0.02, 0.35], [0.3, 0], [0.62, 0.2], [0.68, 0.7], [0.42, 1.04], [0.24, 0.9]]]],
  j: [0.42, [[[0.35, 1], [0.36, 0.1], [0.28, -0.55], [0.04, -0.75], [-0.2, -0.55]], [[0.36, 1.46], [0.39, 1.4]]]],
  r: [0.5, [[[0, 1], [0.04, 0.5], [0.04, 0]], [[0.05, 0.55], [0.24, 0.94], [0.52, 0.98]]]],
  l: [0.25, [[[0, 1.85], [-0.02, 0.9], [0.05, 0.15], [0.27, 0.02]]]],
  à: [0.82, [[[0.62, 0.85], [0.35, 1], [0.05, 0.7], [0.08, 0.2], [0.35, 0], [0.6, 0.3], [0.65, 0.98]], [[0.65, 0.95], [0.64, 0.3], [0.84, 0]], [[0.12, 1.72], [0.46, 1.36]]]],
  '?': [0.65, [[[0, 1.42], [0.2, 1.8], [0.6, 1.74], [0.66, 1.32], [0.36, 0.95], [0.32, 0.5]], [[0.31, 0.04], [0.34, -0.02]]]],
};
const GAP = 0.27, SPACE = 0.62, LIFT = 0.55;

/** Un morceau de trait : d'où à où, sa largeur, et l'instant (0 à 1) où le doigt y passe. */
export interface Bout { x0: number; y0: number; x1: number; y1: number; w: number; at: number }
export interface Goutte { x: number; y: number; len: number; w: number; at: number; dur: number; bend: number }
export interface Encre { bouts: Bout[]; gouttes: Goutte[] }

const curve = (p: P[], i: number, q: number): P => {
  const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
  return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * q + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * q * q + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * q * q * q)) as P;
};
const widthOf = (s: string) => [...s].reduce((w, ch) => w + (ch === ' ' ? SPACE : LETTRES[ch][0] + GAP), -GAP);

/** `y` : ligne d'écriture de la première ligne ; `W` : largeur de l'écran. */
export function tracer(lignes: string[], W: number, y: number, rnd: () => number = Math.random): Encre {
  const r = (a: number) => (rnd() * 2 - 1) * a, u = (W * 0.76) / Math.max(...lignes.map(widthOf)), bouts: Bout[] = [], bas: P[] = [];
  let t = 0;
  lignes.forEach((l, n) => {
    let x = (W - widthOf(l) * u) / 2 + r(u * 0.4); const y0 = y + n * u * 2.75, slope = -0.035 + r(0.015), left = x;
    for (const ch of l) {
      if (ch === ' ') { x += SPACE * u; continue; }
      const [w, traits] = LETTRES[ch], rot = r(0.1), sx = u * (1 + r(0.09)), sy = u * (1.02 + r(0.13)), dy = r(u * 0.11) + (x - left) * slope;
      for (const tr of traits) {
        const p = tr.map(([a, b]): P => { const px = (a + r(0.035)) * sx, py = -(b + r(0.035)) * sy; return [x + px * Math.cos(rot) - py * Math.sin(rot), y0 + dy + px * Math.sin(rot) + py * Math.cos(rot)]; });
        const press = u * (0.31 + r(0.035)), N = 6, total = (p.length - 1) * N; let prev = p[0], low = p[0];
        for (let i = 0; i < p.length - 1; i++) for (let j = 1; j <= N; j++) {
          const q = curve(p, i, j / N), f = (i * N + j) / total;
          // le doigt se pose franchement, glisse, puis se relève
          const wd = press * (1.12 - 0.34 * f + 0.07 * Math.sin(f * 9 + x));
          t += Math.hypot(q[0] - prev[0], q[1] - prev[1]) / u; bouts.push({ x0: prev[0], y0: prev[1], x1: q[0], y1: q[1], w: wd, at: t }); prev = q; if (q[1] > low[1]) low = q;
        }
        if (total > N) bas.push(low); t += LIFT;
      }
      x += (w + GAP + r(0.05)) * u;
    }
    t += LIFT;
  });
  const end = bouts[bouts.length - 1].at; bouts.forEach((b) => { b.at /= end; });
  // quelques traits seulement laissent couler de l'eau, espacés pour ne pas faire un rideau
  const gouttes: Goutte[] = []; const pris = [...bas].sort(() => rnd() - 0.5);
  for (const [x, by] of pris) { if (gouttes.length >= 5) break; if (gouttes.some((g) => Math.abs(g.x - x) < u * 1.6)) continue; gouttes.push({ x: x + r(u * 0.06), y: by, len: u * (0.9 + rnd() * 2.1), w: u * (0.085 + rnd() * 0.05), at: 0.3 + rnd() * 2.2, dur: 2.6 + rnd() * 3, bend: r(u * 0.09) }); }
  return { bouts, gouttes };
}
/** Où est le doigt quand la phrase est écrite à `k`. */
export const pointe = (e: Encre, k: number) => { const b = e.bouts.find((q) => q.at >= k) ?? e.bouts[e.bouts.length - 1]; return { x: b.x1, y: b.y1 }; };
