import { BlendMode, ClipOp, FilterMode, MipmapMode, PaintStyle, SkCanvas, SkImage, SkPaint, SkPath, Skia, StrokeCap, TileMode, vec } from '@shopify/react-native-skia';
import { DETAILS, FEUILLAGE, FLOU, STEMS, Sprite } from './art';

/**
 * L'intro « La descente dans la jungle », dessinée image par image dans un seul canevas (validée par Nathan le 24/12).
 * L'éclat traverse la jungle, se pose dans la cloche, devient Olos ; O-L-O-S sortent de HOLMOS et le réveillent.
 * Chaque image ne dépend que de `t` (secondes). Tout ce qui est fixe (couleurs, dégradés, contours, planches) est
 * préparé une fois par makeKit ; drawFrame ne fait que poser, sur le fil d'interface.
 */
export const END = 9.2;
/** Version courte (« Intro rapide ») : Olos est déjà là, il rejoint sa place. */
export const SHORT_FROM = 7.3;
/** L'accueil est montré à partir d'ici, sous le canevas qui s'efface. */
export const REVEAL = 8.3;
export const FADE = 8.45;

const CX = 195, CY = 234, OS = 150, DEPTH = 1500;
const NAME_Y = 575, AB = 4.95; // ligne du nom ; instant où H et M s'effacent

// ───────── petites fonctions ─────────
const cl = (x: number) => { 'worklet'; return x < 0 ? 0 : x > 1 ? 1 : x; };
const seg = (t: number, a: number, b: number) => { 'worklet'; return cl((t - a) / (b - a)); };
const mix = (a: number, b: number, k: number) => { 'worklet'; return a + (b - a) * k; };
const out = (x: number) => { 'worklet'; return 1 - (1 - x) ** 3; };
const io = (x: number) => { 'worklet'; return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
const back = (x: number) => { 'worklet'; return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };
const bump = (t: number, a: number, b: number) => { 'worklet'; return Math.sin(Math.PI * seg(t, a, b)); };

// ───────── préparation (une fois, fil JavaScript) ─────────
const svg = (d: string) => Skia.Path.MakeFromSVGString(d)!;
const fill = (color?: string) => { const p = Skia.Paint(); p.setAntiAlias(true); if (color) p.setColor(Skia.Color(color)); return p; };
const line = (color: string, w: number) => { const p = fill(color); p.setStyle(PaintStyle.Stroke); p.setStrokeWidth(w); p.setStrokeCap(StrokeCap.Round); return p; };
const linear = (y0: number, y1: number, cols: string[], pos: number[] | null = null) => { const p = fill(); p.setShader(Skia.Shader.MakeLinearGradient(vec(0, y0), vec(0, y1), cols.map((k) => Skia.Color(k)), pos, TileMode.Clamp)); return p; };
/** Lueur : un disque de rayon 1, mis à l'échelle au moment de poser. */
const halo = (stops: [number, string][], x = 0, y = 0, r = 1) => { const p = fill(); p.setShader(Skia.Shader.MakeRadialGradient(vec(x, y), r, stops.map((s) => Skia.Color(s[1])), stops.map((s) => s[0]), TileMode.Clamp)); return p; };
const sprites = (o: Record<string, Sprite>) => Object.fromEntries(Object.entries(o).map(([k, s]) => [k, { ...s, ox: s.ox ?? s.w / 2, oy: s.oy ?? s.h / 2, x: s.x ?? 0, y: s.y ?? 0, a: s.a ?? 0, d: s.d ?? 0, f: !!s.f, src: Skia.XYWHRect(s.r[0], s.r[1], s.r[2], s.r[3]), dst: Skia.XYWHRect(-(s.ox ?? s.w / 2), -(s.oy ?? s.h / 2), s.w, s.h) }]));
type Spr = ReturnType<typeof sprites>[string];

// Olos : le dessin d'OlosArt (repère 200 x 200)
const BODY = ['M100 87 C121 86 135 102 135 122 C135 142 120 157 100 157 C80 157 65 142 65 122 C65 102 79 88 100 87 Z', 'M101 86 C123 88 136 104 134 123 C132 143 119 156 99 157 C79 156 64 141 66 121 C68 102 80 85 101 86 Z', 'M99 88 C120 85 134 101 136 121 C137 142 121 158 101 156 C81 158 64 143 64 123 C64 103 78 90 99 88 Z'];
const FLAME = ['M100 34 C114 60 148 86 148 122 A48 48 0 0 1 52 122 C52 94 72 80 82 60 C88 70 94 74 98 72 C96 58 96 46 100 34 Z', 'M106 31 C117 62 145 88 148 122 A48 48 0 0 1 52 122 C52 97 70 82 80 65 C86 72 92 76 98 74 C100 60 101 45 106 31 Z', 'M95 37 C112 58 150 84 148 122 A48 48 0 0 1 52 122 C52 92 74 78 85 57 C90 68 96 72 100 70 C97 57 92 48 95 37 Z'];

// Cristal : un solide à six pans. Contour vu de face, et anneaux [hauteur, rayon].
const HULL = [[0, -34], [13.5, -7], [9.5, 21], [0, 34], [-9.5, 21], [-13.5, -7]];
const PHI = 0.26; // pose de l'accueil (scripts/intro/art.js)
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

export interface FilmImages { jungle: SkImage; canopee: SkImage; canopeeLit: SkImage; socle: SkImage; verre: SkImage; details: SkImage; feuillage: SkImage; flou: SkImage }
/** Géométrie de l'écran : `top` = position de la cloche mesurée sur l'accueil. */
export interface Frame { W: number; H: number; top: number; x: number; y: number; size: number }

export function makeKit(img: FilmImages) {
  const rect = (i: SkImage, y: number, h: number) => ({ src: Skia.XYWHRect(0, 0, i.width(), i.height()), dst: Skia.XYWHRect(0, y, 390, h) });
  const letters = (word: string) => { const d = DETAILS as Record<string, Sprite>, a = [...word]; const total = a.reduce((s, ch) => s + d[ch].adv! + 8, -8); let x = CX - total / 2; return a.map((ch) => { const c = x + d[ch].adv! / 2; x += d[ch].adv! + 8; return c; }); };
  const det = sprites(DETAILS), dive = sprites(FEUILLAGE), near = sprites(FLOU);
  const outer = linear(170, 30, ['rgba(139,92,246,0.6)', 'rgba(216,180,254,0.06)']), mid = linear(170, 30, ['rgba(139,92,246,0.8)', 'rgba(216,180,254,0.1)']), inner = linear(170, 30, ['rgba(255,255,255,0.9)', 'rgba(216,180,254,0.55)', 'rgba(216,180,254,0)']);
  return {
    img, morph: morphPoints(), xH: letters('HOLMOS'), xO: letters('OLOS'),
    r: { jungle: rect(img.jungle, 0, 844), canopee: rect(img.canopee, -150, 450), canopeeLit: rect(img.canopeeLit, -150, 450), socle: rect(img.socle, 380, 384), verre: rect(img.verre, 80, 330) },
    plants: Object.keys(det).filter((k) => /^p\d/.test(k)).map((k) => det[k]), dive: Object.values(dive), near: Object.values(near),
    HOLMOS: [...'HOLMOS'].map((c) => det[c]), HOLMOSg: [...'HOLMOS'].map((c) => det[c + 'g']), tag: det.tag,
    image: fill(), plain: fill('#FFFFFF'), black: fill('#020203'),
    violet: halo([[0, 'rgba(196,176,255,0.85)'], [0.3, 'rgba(155,123,255,0.42)'], [0.65, 'rgba(124,82,255,0.12)'], [1, 'rgba(124,82,255,0)']]),
    white: halo([[0, 'rgba(255,253,246,1)'], [0.25, 'rgba(236,226,255,0.7)'], [0.6, 'rgba(190,165,255,0.18)'], [1, 'rgba(170,140,255,0)']]),
    sky: linear(0, 1, ['#0B0A1A', '#0B1018', '#08110F', '#040607'], [0, 0.35, 0.62, 1]),
    stem: line('#1B5A44', 1.8), vine: line('#16352C', 3), ring: line('#F3ECFF', 1.8), rib: line('#F3ECFF', 0.9), edge: line('#F6F1FF', 0.35),
    trail: linear(0, 1, ['rgba(155,123,255,0)', 'rgba(255,246,230,0.7)']),
    dome: svg('M60 406 L60 264 C60 162 122 98 195 98 C268 98 330 162 330 264 L330 406'),
    ribs: [[105, 140], [150, 170], [240, 220], [285, 250]].map(([a, b]) => svg(`M${a} 406 L${a} ${Math.round(264 - Math.abs(195 - a) * 0.25)} C${a} 184 ${b} 114 195 98`)),
    body: BODY.map(svg), flame: FLAME.map(svg), outer, mid, inner,
    bodyFill: halo([[0, '#2A0E5C'], [0.7, '#8B5CF6'], [1, '#D8B4FE']], 100, 128, 43),
    hot: halo([[0, '#FFFDF8'], [0.45, '#F3EBFF'], [1, '#A98BFF']], 100, 120, 46),
    rim: (() => { const p = linear(86, 158, ['rgba(255,255,255,0.95)', 'rgba(216,180,254,0.15)', 'rgba(216,180,254,0.35)']); p.setStyle(PaintStyle.Stroke); p.setStrokeWidth(1.6); return p; })(),
  };
}
export type Kit = ReturnType<typeof makeKit>;

// ───────── briques de dessin (fil d'interface) ─────────
const LIN = FilterMode.Linear, NOMIP = MipmapMode.None;
const pic = (c: SkCanvas, K: Kit, i: SkImage, r: { src: any; dst: any }, a: number) => { 'worklet'; if (a <= 0) return; K.image.setAlphaf(Math.min(1, a)); c.drawImageRectOptions(i, r.src, r.dst, LIN, NOMIP, K.image); };
const put = (c: SkCanvas, K: Kit, i: SkImage, s: Spr, x: number, y: number, ang: number, k: number, a: number, shade = 0) => {
  'worklet';
  if (a <= 0 || k <= 0) return;
  if (shade > 0) K.image.setColorFilter(Skia.ColorFilter.MakeBlend(Float32Array.of(0.012, 0.035, 0.035, shade), BlendMode.SrcATop));
  c.save(); c.translate(x, y); c.rotate(ang, 0, 0); c.scale(k, s.f ? -k : k); pic(c, K, i, s, a); c.restore();
  if (shade > 0) K.image.setColorFilter(null);
};
const glow = (c: SkCanvas, p: SkPaint, x: number, y: number, r: number, a: number) => {
  'worklet';
  if (a <= 0.004 || r <= 0) return;
  p.setAlphaf(Math.min(1, a)); c.save(); c.translate(x, y); c.scale(r, r); c.drawCircle(0, 0, 1, p); c.restore();
};
const alpha = (p: SkPaint, a: number) => { 'worklet'; p.setAlphaf(cl(a)); return p; };

/** Cristal en volume : `phi` tourne sur lui-même, `tilt` l'incline (degrés), `heat` le chauffe à blanc. */
const crystal = (c: SkCanvas, K: Kit, x: number, y: number, s: number, phi: number, tilt: number, a: number, heat: number) => {
  'worklet';
  if (a <= 0 || s <= 0) return;
  glow(c, K.violet, x, y, 70 * s, 0.42 * a); glow(c, K.white, x, y, 26 * s, 0.35 * a);
  c.save(); c.translate(x, y); c.rotate(tilt, 0, 0); c.scale(s, s);
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 6; i++) {
    const p = phi + (i * Math.PI) / 3, q = p + Math.PI / 3;
    const ax = Math.sin(p) * 13.5, az = Math.cos(p) * 13.5, bx = Math.sin(q) * 13.5, bz = Math.cos(q) * 13.5;
    const dx = Math.sin(p) * 9.5, dz = Math.cos(p) * 9.5, ex = Math.sin(q) * 9.5, ez = Math.cos(q) * 9.5;
    for (let f = 0; f < 3; f++) {
      const P = f === 0 ? [0, -34, 0, ax, -7, az, bx, -7, bz] : f === 1 ? [ax, -7, az, dx, 21, dz, ex, 21, ez, bx, -7, bz] : [dx, 21, dz, 0, 34, 0, ex, 21, ez];
      const ux = P[3] - P[0], uy = P[4] - P[1], uz = P[5] - P[2], wx = P[6] - P[0], wy = P[7] - P[1], wz = P[8] - P[2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      if ((nz > 0 ? 1 : 0) !== pass) continue;
      const v = cl(0.42 - nx * 0.38 - ny * 0.55 + cl(nz) ** 8 * 0.12), lo = v < 0.5, k = lo ? v * 2 : v * 2 - 1;
      const col = Float32Array.of(mix(lo ? 0.29 : 0.604, lo ? 0.604 : 0.965, k), mix(lo ? 0.169 : 0.482, lo ? 0.482 : 0.945, k), mix(lo ? 0.722 : 1, 1, k), a * (pass ? 0.88 : 1));
      const b = Skia.PathBuilder.Make(); b.moveTo(P[0], P[1]); for (let j = 3; j < P.length; j += 3) b.lineTo(P[j], P[j + 1]); b.close();
      const face = b.detach(); K.plain.setColor(col); c.drawPath(face, K.plain); if (pass) c.drawPath(face, alpha(K.edge, 0.55 * a));
    }
  }
  glow(c, K.white, 0, 1, 17, 0.6 * a);
  if (heat > 0) { const b = Skia.PathBuilder.Make(); b.moveTo(0, -34); b.lineTo(13.5, -7); b.lineTo(9.5, 21); b.lineTo(0, 34); b.lineTo(-9.5, 21); b.lineTo(-13.5, -7); b.close(); K.plain.setColor(Float32Array.of(1, 0.99, 0.97, heat * a)); c.drawPath(b.detach(), K.plain); }
  c.restore();
};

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
interface OlosPose { fl: number; fy: number; heat: number; eyes: number; look: number; pulse: number; lean: number; shape: SkPath | null }
const olos = (c: SkCanvas, K: Kit, x: number, y: number, size: number, t: number, o: OlosPose) => {
  'worklet';
  const s = size / 200;
  c.save(); c.translate(x, y); c.rotate(o.lean, 0, 0); c.scale(s, s); c.translate(-100, -122);
  glow(c, K.violet, 100, 120, (88 + 4 * Math.sin(t * 2)) * (1 + 0.25 * o.pulse), 0.6 + 0.35 * o.pulse);
  if (o.fl > 0) {
    const fa = cl(o.fl * 1.6);
    c.save(); c.translate(100, 158); c.scale(mix(0.55, 1, o.fl), Math.max(0.05, o.fy)); c.translate(-100, -158);
    c.drawPath(cycle(K.flame, t / 3.4, 0), alpha(K.outer, fa));
    c.save(); c.translate(100, 156); c.scale(0.8, 0.8); c.translate(-100, -156); c.drawPath(cycle(K.flame, t / 3.4, 2), alpha(K.mid, fa)); c.restore();
    c.translate(100, 136); c.scale(0.52, 0.52); c.translate(-100, -136); c.drawPath(cycle(K.flame, t / 3.4, 1), alpha(K.inner, fa)); c.restore();
  }
  const b = o.shape ?? cycle(K.body, t / 6, 0);
  c.drawPath(b, K.bodyFill);
  c.save(); c.clipPath(b, ClipOp.Intersect, true);
  glow(c, K.violet, 104 - 8 * Math.sin(t * 0.6), 138, 24, 0.9); glow(c, K.violet, 90 + 10 * Math.sin(t * 0.9), 122 - 8 * Math.sin(t * 1.8), 22, 0.8);
  glow(c, K.white, 112 - 11 * Math.sin(t * 0.7), 118 + 8 * Math.cos(t * 0.7), 17, 0.45); glow(c, K.white, 92, 108, 36, 0.5);
  c.restore();
  if (o.heat > 0) c.drawPath(b, alpha(K.hot, o.heat));
  c.drawPath(b, K.rim);
  K.plain.setColor(Float32Array.of(1, 1, 1, 0.55 * (1 - o.heat)));
  c.save(); c.translate(86, 101); c.rotate(-32, 0, 0); c.drawOval(Skia.XYWHRect(-8, -3.8, 16, 7.6), K.plain); c.restore();
  if (o.eyes > 0) {
    const h = 16 * Math.max(0.09, o.eyes); K.plain.setColor(Float32Array.of(1, 1, 1, cl(o.eyes * 4)));
    c.drawOval(Skia.XYWHRect(84.5 + o.look * 7, 124 - h / 2, 11, h), K.plain); c.drawOval(Skia.XYWHRect(104.5 + o.look * 7, 124 - h / 2, 11, h), K.plain);
  }
  c.restore();
};

// ───────── une image du film ─────────
export function drawFrame(c: SkCanvas, K: Kit, t: number, g: Frame, start: number) {
  'worklet';
  const { W, H } = g, k = W / 390, full = Skia.XYWHRect(0, 0, W, H), sy = g.top - 80 * k; // repère de la cloche : écran = (x·k, y·k + sy)
  const cover = Math.max(W / 390, H / 844), ox = (W - 390 * cover) / 2, oy = (H - 844 * cover) / 2; // même cadrage que le décor de l'accueil
  const dy = DEPTH * (1 - io(seg(t, 0.1, 2.05)));
  const zoom = 1 + 0.05 * (1 - out(seg(t, 1.2, 2.6))) + 0.26 * (io(seg(t, 4.9, 6.1)) - io(seg(t, 7.35, 8.4)));
  const pivot = (CY + 30) * k + sy;

  c.save(); c.scale(1, H); c.drawRect(Skia.XYWHRect(0, 0, W, 1), K.sky); c.restore();
  c.save(); c.translate(W / 2, pivot); c.scale(zoom, zoom); c.translate(-W / 2, -pivot);

  // 1. fond : la jungle lointaine défile moins vite que le premier plan
  const seen = io(seg(t, 1.5, 2.4));
  c.save(); c.translate(ox, oy + dy * 0.42 * k); c.scale(cover, cover); pic(c, K, K.img.jungle, K.r.jungle, mix(0.22, 1, seen)); c.restore();

  c.save(); c.translate(0, sy); c.scale(k, k);
  glow(c, K.violet, CX, CY, 330, 0.3 * seen);

  // l'éclat : suivi par la caméra pendant la chute, puis posé
  const u = t - 2, lead = bump(t, 0.1, 2.05);
  const x = CX + (1 - out(seg(t, 0.2, 2))) * 70 * Math.cos(t * 2.1), y = mix(-70 - sy / k, CY, out(seg(t, 0.15, 0.9))) + 70 * lead;
  const phi = PHI + Math.PI * 3 * (1 - out(seg(t, 0.2, 3.4)));
  const tilt = 28 * (1 - io(seg(t, 0.9, 2))) + (u > 0 ? 7.4 * Math.exp(-2.6 * u) * Math.sin(6.5 * u) : 0);

  // 2. socle, plantes, et la cloche déposée par un anneau de lumière qui monte
  c.save(); c.translate(0, dy);
  pic(c, K, K.img.socle, K.r.socle, 1);
  const grow = seg(t, 2.15, 3.55);
  if (grow > 0) {
    for (let i = 0; i < K.plants.length; i++) {
      const s = K.plants[i], st = i === 5 ? 0 : i === 6 ? 1 : -1;
      if (st >= 0) { const q = STEMS[st], e = out(cl((grow - q[4]) / 0.5)); if (e > 0) { const b = Skia.PathBuilder.Make(); b.moveTo(q[0], q[1]); b.quadTo(q[0], mix(q[1], q[3], 0.5 * e), mix(q[0], q[2], e), mix(q[1], q[3], e)); c.drawPath(b.detach(), K.stem); } }
      const v = cl((grow - s.d) / 0.6), e = back(v); if (v <= 0) continue;
      put(c, K, K.img.details, s, s.x, s.y + (s.y < 390 ? (403 - s.y) * (1 - out(v)) : 0), s.a + (s.f ? -1 : 1) * (1 - e) * 26, Math.max(0.02, e), cl(v * 5));
    }
  }
  const up = io(seg(t, 2.2, 3.15));
  if (up > 0) {
    const ly = mix(408, 97, up), lit = 0.75 * (1 - seg(t, 2.9, 3.6));
    c.save(); if (up < 1) c.clipRect(Skia.XYWHRect(0, ly, 390, 420), ClipOp.Intersect, false);
    pic(c, K, K.img.verre, K.r.verre, 1);
    if (lit > 0) { c.drawPath(K.dome, alpha(K.ring, lit)); for (let i = 0; i < 4; i++) c.drawPath(K.ribs[i], alpha(K.rib, lit * 0.55)); }
    c.restore();
    if (up < 1) { const hw = ly > 264 ? 135 : 135 * Math.sqrt(Math.max(0, 1 - ((264 - ly) / 167) ** 2)), hh = Math.max(1, hw * 0.075); c.drawOval(Skia.XYWHRect(CX - hw, ly - hh, 2 * hw, 2 * hh), alpha(K.ring, 0.5 + 0.5 * Math.sin(Math.PI * up))); }
  }
  c.restore(); c.restore();

  // 3. feuilles du haut de l'écran, éclairées au passage de l'éclat
  c.save(); c.translate(ox, oy + dy * k); c.scale(cover, cover);
  if (dy > 0) for (let i = 0; i < 2; i++) { const vx = i ? 330 : 66, b = Skia.PathBuilder.Make(); b.moveTo(vx, -58); b.quadTo(vx + 30, -460, vx - 20, -1600); c.drawPath(b.detach(), K.vine); }
  pic(c, K, K.img.canopee, K.r.canopee, 1); pic(c, K, K.img.canopeeLit, K.r.canopeeLit, 0.5 * (1 - seg(t, 1.4, 2.8)));
  c.restore();

  c.save(); c.translate(0, sy); c.scale(k, k);
  const y0 = -sy / k, y1 = (H - sy) / k; // bords de l'écran dans le repère de la cloche
  if (t < 2.1) for (let i = 0; i < K.dive.length; i++) {
    const s = K.dive[i], z = 0.8 + ((i * 0.37) % 1) * 0.35, Y = s.y + (dy - DEPTH) * z + (i % 4) * 90;
    if (Y < y0 - 340 || Y > y1 + 340) continue;
    const near = cl(1 - Math.hypot((s.x - x) * 0.6, Y - y) / 400) ** 1.2;
    put(c, K, K.img.feuillage, s, s.x, Y, s.a + 4 * Math.sin(t * 2 + i), 1, 1, 0.86 * (1 - near));
  }

  // 4. l'éclat, puis un seul contour qui fond du bas vers la pointe et prend la forme d'Olos
  const M = t - 5.1, m = seg(M, 0.35, 1.45), hot = io(seg(M, 0, 0.6));
  glow(c, K.white, CX, CY, 50 + 110 * out(seg(t, 2, 2.9)), u > 0 ? (1 - seg(t, 2, 2.9)) * 0.35 : 0);
  if (m <= 0) {
    const tr = 1 - seg(t, 1.3, 2.1);
    if (tr > 0) {
      const ty = y - 260 * lead - 40, tx = x + 1.6 * tilt * lead;
      c.save(); c.translate(0, ty); c.scale(1, y - ty); const b = Skia.PathBuilder.Make(); b.moveTo(tx, 0); b.lineTo(x + 4, 1); b.lineTo(x - 4, 1); b.close(); c.drawPath(b.detach(), alpha(K.trail, tr * 0.6)); c.restore();
    }
    crystal(c, K, x, y, mix(1.25, 1, io(seg(t, 1, 2))) * (1 + 0.05 * hot), phi, tilt, 1, hot * 0.92);
    glow(c, K.white, x, y, 80, hot * 0.5);
  } else {
    let pulse = 0; for (let i = 0; i < 4; i++) pulse += 0.55 * bump(t, 7.02 + i * 0.1, 7.32 + i * 0.1);
    pulse = Math.min(1, pulse);
    const f = seg(t, 7.65, 8.5), go = io(f), X = (g.x - W / 2) / k + CX, Y = (g.y - sy) / k;
    const size = mix(OS, g.size / k, go), fl = out(seg(M, 0.75, 1.75));
    const lid = Math.min(cl(Math.abs(t - 7.5) / 0.09), cl(Math.abs(t - 8.35) / 0.09));
    glow(c, K.white, CX, CY + 4, 80, 0.5 * (1 - seg(m, 0, 0.45)));
    // il laisse un éclat de sa lumière, qui recristallise : c'est le cristal de l'accueil
    const re = seg(t, 7.5, 8.4); if (re > 0) crystal(c, K, CX, CY, Math.max(0.01, back(re)), PHI + Math.PI * (1 - out(re)), 0, cl(re * 3), 0);
    olos(c, K, mix(CX, X, go) - 46 * Math.sin(Math.PI * go), mix(CY + 4, Y, go) - 34 * Math.sin(Math.PI * Math.min(1, go * 1.4)) + 3 * Math.sin(t * 1.8) * seg(t, 6.6, 7) * (1 - go), size * (1 + 0.08 * pulse), t, {
      fl, fy: fl * (1 + 0.12 * bump(M, 1.2, 1.9)), heat: 0.95 * (1 - io(seg(M, 1.05, 1.75))), pulse, lean: -20 * Math.sin(Math.PI * f), shape: m < 1 ? melting(K, m, t) : null,
      eyes: seg(t, 7, 7.3) * lid, look: 0.9 * bump(t, 7.36, 7.6) - 0.8 * seg(t, 7.6, 7.75) * (1 - go),
    });
  }

  // 5. premier plan flou
  const bottom = (H - sy) / k - 844;
  for (let i = 0; i < K.near.length; i++) {
    const s = K.near[i];
    if (i < 2) put(c, K, K.img.flou, s, s.x + (s.f ? 40 : -40) * seg(t, 4.9, 8), s.y + bottom + dy * (1.5 + 0.2 * i), s.a + 1.2 * Math.sin(t * 0.7), 1, 0.9 * (1 - seg(t, 7.6, 8.3)));
    else if (t < 2.1) { const Y = s.y + (dy - DEPTH) * 1.9 + (i - 2) * 380 + 200; if (Y > y0 - 500 && Y < y1 + 500) put(c, K, K.img.flou, s, s.x, Y, s.a, 1, 0.96); }
  }
  c.restore(); c.restore();

  // 6. le nom : gravé par un reflet, tenu, puis O-L-O-S montent entourer Olos et le réveillent
  if (t > 3.15 && t < 7.6) {
    c.save(); c.translate(0, sy); c.scale(k, k);
    const sweep = mix(K.xH[0] - 60, K.xH[5] + 90, io(seg(t, 3.2, 4)));
    for (let i = 0; i < 6; i++) {
      const q = (sweep - K.xH[i]) / 60, a = cl(q), shine = q > 0 ? 0.8 * Math.exp(-(((q - 0.7) * 1.1) ** 2)) : 0, keep = i === 0 || i === 3 ? -1 : i < 3 ? i - 1 : i - 2;
      if (keep < 0) { const o = seg(t, AB, AB + 0.6); put(c, K, K.img.details, K.HOLMOS[i], K.xH[i], NAME_Y - 17 + 8 * o ** 3, 0, 1, a * (1 - o)); if (o === 0) put(c, K, K.img.details, K.HOLMOSg[i], K.xH[i], NAME_Y - 17, 0, 1, a * shine); continue; }
      const go = io(seg(t, AB + 0.3 + keep * 0.04, AB + 1.25 + keep * 0.04)), an = ((90 + (1.5 - keep) * 20.5) * Math.PI) / 180;
      const j = seg(t, 6.75 + keep * 0.1, 7.12 + keep * 0.1) ** 3;
      const lx = mix(mix(K.xH[i], CX + Math.cos(an) * 104, go), CX, j), ly = mix(mix(NAME_Y - 17, CY - 2 + Math.sin(an) * 104, go) + 6 * Math.sin(Math.PI * go), CY, j);
      const s = mix(1, 0.86, go) * (1 - 0.78 * j), al = a * (1 - seg(j, 0.85, 1)), ro = (1.5 - keep) * 20.5 * go;
      put(c, K, K.img.details, K.HOLMOS[i], lx, ly, ro, s, al);
      put(c, K, K.img.details, K.HOLMOSg[i], lx, ly, ro, s, al * Math.max(shine, 0.75 * seg(t, AB, AB + 0.5)));
    }
    put(c, K, K.img.details, K.tag, CX, NAME_Y + 20, 0, 1, seg(t, 3.95, 4.4) * (1 - seg(t, 4.8, 5.15)));
    c.restore();
  }
  const dark = 1 - seg(t, start, start + 0.35);
  if (dark > 0) c.drawRect(full, alpha(K.black, dark));
}
/** Première image : chaque planche est posée une fois, invisible sous le noir, pour être déjà chargée quand le film part. */
export function warmUp(c: SkCanvas, K: Kit, g: Frame) {
  'worklet';
  const r = Skia.XYWHRect(0, 0, 8, 8), all = [K.img.jungle, K.img.canopee, K.img.canopeeLit, K.img.socle, K.img.verre, K.img.details, K.img.feuillage, K.img.flou];
  for (let i = 0; i < all.length; i++) c.drawImageRectOptions(all[i], Skia.XYWHRect(0, 0, all[i].width(), all[i].height()), r, LIN, NOMIP, null);
  c.drawRect(Skia.XYWHRect(0, 0, g.W, g.H), alpha(K.black, 1));
}
