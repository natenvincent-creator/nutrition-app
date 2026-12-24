import { ClipOp, PaintStyle, SkCanvas, SkPaint, SkPath, Skia, TileMode, vec } from '@shopify/react-native-skia';

/**
 * L'intro « La descente dans la jungle » (validée par Nathan le 24/12) : ses instants, et le dessin d'Olos en train de naître.
 * L'éclat traverse la jungle, se pose dans la cloche, devient Olos ; O-L-O-S sortent de HOLMOS et le réveillent.
 *
 * Tout le reste est fait d'images fixes que le téléphone déplace lui-même (intro/Stage.tsx). Redessiner l'écran entier dans
 * un canevas à chaque image saccadait sur téléphone : ici, le canevas ne couvre qu'Olos.
 */
export const END = 9.2;
/** Version courte (« Intro rapide ») : Olos est déjà là, il rejoint sa place. */
export const SHORT_FROM = 7.3;
/** L'accueil est montré à partir d'ici, sous l'intro qui s'efface. */
export const REVEAL = 8.3;
export const FADE = 8.45;
/** Le cristal commence à fondre à BIRTH, et cède la place au canevas d'Olos à MELT. */
export const BIRTH = 5.1, MELT = BIRTH + 0.35;

/** Olos : centre dans le repère de la cloche, taille, et cadre du canevas (repère 200 x 200 du dessin). */
export const CX = 195, CY = 234, OS = 150;
export const BOX = { x: 34, y: 6, w: 132, h: 160 };
/** Finesse du canevas : la caméra s'approche jusqu'à 1,26 fois. */
export const SHARP = 1.2;

// ───────── petites fonctions ─────────
export const cl = (x: number) => { 'worklet'; return x < 0 ? 0 : x > 1 ? 1 : x; };
export const seg = (t: number, a: number, b: number) => { 'worklet'; return cl((t - a) / (b - a)); };
export const mix = (a: number, b: number, k: number) => { 'worklet'; return a + (b - a) * k; };
export const out = (x: number) => { 'worklet'; return 1 - (1 - x) ** 3; };
export const io = (x: number) => { 'worklet'; return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
export const back = (x: number) => { 'worklet'; return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };
export const bump = (t: number, a: number, b: number) => { 'worklet'; return Math.sin(Math.PI * seg(t, a, b)); };

// ───────── préparation (une fois, fil JavaScript) ─────────
const svg = (d: string) => Skia.Path.MakeFromSVGString(d)!;
const fill = (color?: string) => { const p = Skia.Paint(); p.setAntiAlias(true); if (color) p.setColor(Skia.Color(color)); return p; };
const linear = (y0: number, y1: number, cols: string[], pos: number[] | null = null) => { const p = fill(); p.setShader(Skia.Shader.MakeLinearGradient(vec(0, y0), vec(0, y1), cols.map((k) => Skia.Color(k)), pos, TileMode.Clamp)); return p; };
/** Lueur : un disque de rayon 1, mis à l'échelle au moment de poser. */
const halo = (stops: [number, string][], x = 0, y = 0, r = 1) => { const p = fill(); p.setShader(Skia.Shader.MakeRadialGradient(vec(x, y), r, stops.map((s) => Skia.Color(s[1])), stops.map((s) => s[0]), TileMode.Clamp)); return p; };
// Olos : le dessin d'OlosArt (repère 200 x 200)
const BODY = ['M100 87 C121 86 135 102 135 122 C135 142 120 157 100 157 C80 157 65 142 65 122 C65 102 79 88 100 87 Z', 'M101 86 C123 88 136 104 134 123 C132 143 119 156 99 157 C79 156 64 141 66 121 C68 102 80 85 101 86 Z', 'M99 88 C120 85 134 101 136 121 C137 142 121 158 101 156 C81 158 64 143 64 123 C64 103 78 90 99 88 Z'];
const FLAME = ['M100 34 C114 60 148 86 148 122 A48 48 0 0 1 52 122 C52 94 72 80 82 60 C88 70 94 74 98 72 C96 58 96 46 100 34 Z', 'M106 31 C117 62 145 88 148 122 A48 48 0 0 1 52 122 C52 97 70 82 80 65 C86 72 92 76 98 74 C100 60 101 45 106 31 Z', 'M95 37 C112 58 150 84 148 122 A48 48 0 0 1 52 122 C52 92 74 78 85 57 C90 68 96 72 100 70 C97 57 92 48 95 37 Z'];

// Cristal : contour vu de face
const HULL = [[0, -34], [13.5, -7], [9.5, 21], [0, 34], [-9.5, 21], [-13.5, -7]];
const N = 96; // points du contour pendant la transformation

/** Contours échantillonnés du cristal et du corps d'Olos, point à point depuis le sommet. */
function morphPoints() {
  const ring = [...HULL, HULL[0]], len = [0];
  for (let i = 1; i < ring.length; i++) len.push(len[i - 1] + Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]));
  const from: number[] = [], to: number[] = [];
  for (let i = 0; i < N; i++) {
    const d = (len[6] * i) / N; let j = 1; while (len[j] < d) j++;
    const k = (d - len[j - 1]) / (len[j] - len[j - 1]);
    from.push(mix(ring[j - 1][0], ring[j][0], k), mix(ring[j - 1][1], ring[j][1], k));
  }
  const n = BODY[0].match(/-?[\d.]+/g)!.map(Number);
  for (let i = 0; i < N; i++) {
    const s = Math.floor(i / (N / 4)), u = (i % (N / 4)) / (N / 4), v = 1 - u, o = s * 6;
    const at = (c: number) => v ** 3 * n[o + c] + 3 * v * v * u * n[o + 2 + c] + 3 * v * u * u * n[o + 4 + c] + u ** 3 * n[o + 6 + c];
    to.push(at(0), at(1));
  }
  return { from, to };
}

export function makeKit() {
  return {
    morph: morphPoints(), body: BODY.map(svg), flame: FLAME.map(svg), plain: fill('#FFFFFF'),
    outer: linear(170, 30, ['rgba(139,92,246,0.6)', 'rgba(216,180,254,0.06)']), mid: linear(170, 30, ['rgba(139,92,246,0.8)', 'rgba(216,180,254,0.1)']), inner: linear(170, 30, ['rgba(255,255,255,0.9)', 'rgba(216,180,254,0.55)', 'rgba(216,180,254,0)']),
    violet: halo([[0, 'rgba(196,176,255,0.85)'], [0.3, 'rgba(155,123,255,0.42)'], [0.65, 'rgba(124,82,255,0.12)'], [1, 'rgba(124,82,255,0)']]),
    white: halo([[0, 'rgba(255,253,246,1)'], [0.25, 'rgba(236,226,255,0.7)'], [0.6, 'rgba(190,165,255,0.18)'], [1, 'rgba(170,140,255,0)']]),
    bodyFill: halo([[0, '#2A0E5C'], [0.7, '#8B5CF6'], [1, '#D8B4FE']], 100, 128, 43),
    hot: halo([[0, '#FFFDF8'], [0.45, '#F3EBFF'], [1, '#A98BFF']], 100, 120, 46),
    rim: (() => { const p = linear(86, 158, ['rgba(255,255,255,0.95)', 'rgba(216,180,254,0.15)', 'rgba(216,180,254,0.35)']); p.setStyle(PaintStyle.Stroke); p.setStrokeWidth(1.6); return p; })(),
  };
}
export type Kit = ReturnType<typeof makeKit>;

// ───────── Olos (fil d'interface) ─────────
const glow = (c: SkCanvas, p: SkPaint, x: number, y: number, r: number, a: number) => {
  'worklet';
  if (a <= 0.004 || r <= 0) return;
  p.setAlphaf(Math.min(1, a)); c.save(); c.translate(x, y); c.scale(r, r); c.drawCircle(0, 0, 1, p); c.restore();
};
const alpha = (p: SkPaint, a: number) => { 'worklet'; p.setAlphaf(cl(a)); return p; };

const cycle = (A: SkPath[], p: number, o: number) => { 'worklet'; const q = (p - Math.floor(p)) * 3, i = Math.floor(q), k = q - i, w = k * k * (3 - 2 * k); const a = A[(i + o) % 3]; return a.interpolate(A[(i + 1 + o) % 3], 1 - w) ?? a; };
/** Contour en cours de transformation : le bas fond d'abord, la pointe en dernier. */
const melting = (K: Kit, m: number, t: number) => {
  'worklet';
  const s = OS / 200, { from, to } = K.morph, X: number[] = [], Y: number[] = [];
  for (let i = 0; i < N; i++) {
    const fy = from[2 * i + 1], h = (34 - fy) / 68, k = io(seg(m, 0.42 * h, 0.58 + 0.42 * h)), w = Math.sin(Math.PI * k) * 2.2 * Math.sin(i * 0.39 + t * 9) * cl(m * 8);
    X.push(mix(100 + (from[2 * i] * 1.05) / s, to[2 * i], k) + w); Y.push(mix(122 + (fy * 1.05 - 4) / s, to[2 * i + 1], k) + w * 0.6);
  }
  const b = Skia.PathBuilder.Make(); b.moveTo((X[0] + X[1]) / 2, (Y[0] + Y[1]) / 2);
  for (let i = 1; i <= N; i++) { const a = i % N, n = (i + 1) % N; b.quadTo(X[a], Y[a], (X[a] + X[n]) / 2, (Y[a] + Y[n]) / 2); }
  b.close(); return b.detach();
};

/** Olos à l'instant `t`, dans un canevas de `px` points par unité du dessin. Sa place, sa taille et son halo sont donnés par Stage. */
export function drawOlos(c: SkCanvas, K: Kit, t: number, px: number) {
  'worklet';
  const M = t - BIRTH, m = seg(M, 0.35, 1.45), fl = out(seg(M, 0.75, 1.75)), fy = fl * (1 + 0.12 * bump(M, 1.2, 1.9)), heat = 0.95 * (1 - io(seg(M, 1.05, 1.75)));
  const eyes = seg(t, 7, 7.3) * Math.min(cl(Math.abs(t - 7.5) / 0.09), cl(Math.abs(t - 8.35) / 0.09)), look = 0.9 * bump(t, 7.36, 7.6) - 0.8 * seg(t, 7.6, 7.75) * (1 - io(seg(t, 7.65, 8.5)));
  c.save(); c.scale(px, px); c.translate(-BOX.x, -BOX.y);
  if (fl > 0) {
    const fa = cl(fl * 1.6);
    c.save(); c.translate(100, 158); c.scale(mix(0.55, 1, fl), Math.max(0.05, fy)); c.translate(-100, -158);
    c.drawPath(cycle(K.flame, t / 3.4, 0), alpha(K.outer, fa));
    c.save(); c.translate(100, 156); c.scale(0.8, 0.8); c.translate(-100, -156); c.drawPath(cycle(K.flame, t / 3.4, 2), alpha(K.mid, fa)); c.restore();
    c.translate(100, 136); c.scale(0.52, 0.52); c.translate(-100, -136); c.drawPath(cycle(K.flame, t / 3.4, 1), alpha(K.inner, fa)); c.restore();
  }
  const b = m < 1 ? melting(K, m, t) : cycle(K.body, t / 6, 0);
  c.drawPath(b, K.bodyFill);
  if (heat < 0.94) {
    c.save(); c.clipPath(b, ClipOp.Intersect, true);
    glow(c, K.violet, 104 - 8 * Math.sin(t * 0.6), 138, 24, 0.9); glow(c, K.violet, 90 + 10 * Math.sin(t * 0.9), 122 - 8 * Math.sin(t * 1.8), 22, 0.8);
    glow(c, K.white, 112 - 11 * Math.sin(t * 0.7), 118 + 8 * Math.cos(t * 0.7), 17, 0.45); glow(c, K.white, 92, 108, 36, 0.5);
    c.restore();
  }
  if (heat > 0) c.drawPath(b, alpha(K.hot, heat));
  c.drawPath(b, K.rim);
  K.plain.setColor(Float32Array.of(1, 1, 1, 0.55 * (1 - heat)));
  c.save(); c.translate(86, 101); c.rotate(-32, 0, 0); c.drawOval(Skia.XYWHRect(-8, -3.8, 16, 7.6), K.plain); c.restore();
  if (eyes > 0) {
    const h = 16 * Math.max(0.09, eyes); K.plain.setColor(Float32Array.of(1, 1, 1, cl(eyes * 4)));
    c.drawOval(Skia.XYWHRect(84.5 + look * 7, 124 - h / 2, 11, h), K.plain); c.drawOval(Skia.XYWHRect(104.5 + look * 7, 124 - h / 2, 11, h), K.plain);
  }
  c.restore();
}
