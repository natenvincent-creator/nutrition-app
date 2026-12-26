import { BlendMode, ClipOp, PaintStyle, Skia, SkCanvas, SkColor, SkPaint, SkPath, StrokeCap, StrokeJoin, TileMode, createPicture } from '@shopify/react-native-skia';
import type { Encre } from './doigt';
import { MECHES, YEUX, allure, cycle, gaze, horloge, lids as paupieres, pose, wave, yeux } from '../orb/vivant';
import { E, RGB, TAU, Vie, clamp, lerp } from './moteur';

/**
 * Une fenêtre de dessin : coin haut gauche à l'écran, taille, et finesse. Un canevas plein écran redessiné à chaque image
 * saccadait sur le téléphone (voir docs/DECISIONS.md) : bande du bas à pleine finesse pour ses jeux, plein écran à demi-finesse contre la vitre.
 */
export interface Fenetre { x: number; y: number; w: number; h: number; s: number }
export const VIDE = () => createPicture(() => {});

/** Dessine Olos pendant ses scènes. Mêmes formes et mêmes couleurs que OlosArt.tsx, avec l'élan et la flamme qui traîne. */
const num = (s: string) => s.match(/-?[\d.]+/g)!.map(Number);
const FL = ['M100 34 C114 60 148 86 148 122 C52 94 72 80 82 60 C88 70 94 74 98 72 C96 58 96 46 100 34', 'M106 31 C117 62 145 88 148 122 C52 97 70 82 80 65 C86 72 92 76 98 74 C100 60 101 45 106 31', 'M95 37 C112 58 150 84 148 122 C52 92 74 78 85 57 C90 68 96 72 100 70 C97 57 92 48 95 37'].map(num);
const BO = ['M100 87 C121 86 135 102 135 122 C135 142 120 157 100 157 C80 157 65 142 65 122 C65 102 79 88 100 87', 'M101 86 C123 88 136 104 134 123 C132 143 119 156 99 157 C79 156 64 141 66 121 C68 102 80 85 101 86', 'M99 88 C120 85 134 101 136 121 C137 142 121 158 101 156 C81 158 64 143 64 123 C64 103 78 90 99 88'].map(num);
const mix3 = (S: number[][], q: number) => { const p = (((q % 1) + 1) % 1) * 3, i = Math.floor(p), k = p - i, a = S[i % 3], b = S[(i + 1) % 3]; return a.map((n, j) => lerp(n, b[j], k)); };
const svg = (d: string) => Skia.Path.MakeFromSVGString(d)!;
const WHITE: RGB = [255, 255, 255];
const TREAT: RGB[] = [[255, 176, 92], [232, 96, 138], [122, 66, 40], [255, 214, 150]];
const col = (a: RGB, al = 1): SkColor => Float32Array.of(a[0] / 255, a[1] / 255, a[2] / 255, clamp(al, 0, 1)) as SkColor;
const dark = (a: RGB, k: number) => a.map((q) => q * k) as RGB;

/** Outils créés une seule fois, à la première scène. */
export function makeTools() {
  const fill = Skia.Paint(), line = Skia.Paint(), out = Skia.Paint(), layer = Skia.Paint(); [fill, line, out].forEach((p) => p.setAntiAlias(true));
  line.setStyle(PaintStyle.Stroke); line.setStrokeCap(StrokeCap.Round); line.setStrokeJoin(StrokeJoin.Round); out.setBlendMode(BlendMode.DstOut);
  return { fill, line, out, layer, meches: MECHES.map(svg), yeux: { sad: YEUX.sad.map(svg), firm: YEUX.firm.map(svg) }, band: svg('M52 80 Q100 68 148 80 L151 93 Q100 82 49 93 Z'), stripe: svg('M51 87 Q100 76 149 87'), tail1: svg('M154 84 Q170 82 184 70 L187 80 Q172 90 155 90 Z'), tail2: svg('M154 89 Q168 95 178 110 L170 114 Q163 101 153 93 Z') };
}
export type Tools = ReturnType<typeof makeTools>;

const radial = (x: number, y: number, r: number, cs: SkColor[], pos: number[] | null = null) => Skia.Shader.MakeRadialGradient({ x, y }, r, cs, pos, TileMode.Clamp);
const linear = (y0: number, y1: number, cs: SkColor[]) => Skia.Shader.MakeLinearGradient({ x: 0, y: y0 }, { x: 0, y: y1 }, cs, null, TileMode.Clamp);
/** Peinture pleine, remise à neuf à chaque usage. */
function flat(p: SkPaint, a: RGB, al = 1, mode = BlendMode.SrcOver) { p.setShader(null); p.setColor(col(a, al)); p.setBlendMode(mode); return p; }
function shade(p: SkPaint, s: ReturnType<typeof radial>, al = 1, mode = BlendMode.SrcOver) { p.setColor(col(WHITE, al)); p.setShader(s); p.setBlendMode(mode); return p; }
const blob = (c: SkCanvas, t: Tools, x: number, y: number, r: number, a: RGB, al: number, mode = BlendMode.SrcOver) => { if (r > 0.5) c.drawCircle(x, y, r, shade(t.fill, radial(x, y, r, [col(a, al), col(a, 0)]), 1, mode)); };

function flame(o: Vie, ph: number, ns: number, h: number) {
  const n = mix3(FL, ph), act = 1 - o.repos, lx = o.v('lx') * 30 * act, ly = 1 + o.v('ly') * 0.3 * act, b = Skia.PathBuilder.Make();
  const q = (x: number, y: number): [number, number] => { const k = clamp((122 - y) / 88, 0, 1); return [x + (lx + Math.sin(o.T * 4.6 + ns - k * 3) * 3.4 * act) * k * k, y < 122 ? 122 - (122 - y) * h * ly : y]; };
  const C = (i: number) => b.cubicTo(...q(n[i], n[i + 1]), ...q(n[i + 2], n[i + 3]), ...q(n[i + 4], n[i + 5]));
  b.moveTo(...q(n[0], n[1])); C(2); b.cubicTo(148, 148.5, 126.5, 170, 100, 170); b.cubicTo(73.5, 170, 52, 148.5, 52, 122); C(8); C(14); C(20);
  return b.close().build();
}

function eye(c: SkCanvas, t: Tools, o: Vie, side: number, Tw: number, fade: number) {
  const rp = o.repos, act = 1 - rp, [gx, gy] = gaze(Tw), a = (o.v('yaw') + o.v('ex') * 0.42) * act + side * 0.29, z = Math.cos(a); if (z < 0.08) return; // tourné de l'autre côté
  const pitch = (o.v('pitch') + o.v('ey') * 0.42) * act, cx = 100 + Math.sin(a) * 34.8 + gx * rp, cy = 124 + Math.sin(pitch) * 22 + (1 - z) * 1.5 * act + gy * rp;
  const sm = clamp(Math.max(o.v('smile'), side > 0 ? o.v('winkR') : 0), 0, 1.1), op = lerp(Math.max(0.05, o.v('open') * (o.blinkP < 1 ? Math.abs(o.blinkP * 2 - 1) : 1)), paupieres(Tw), rp);
  const w = 5.5 * (0.35 + 0.65 * z) * (1 + (o.v('open') - 1) * 0.35), h = 8 * lerp(op, 1, Math.min(1, sm)), low = clamp(o.v('low'), 0, 1), lH = clamp(o.v('lidH'), 0, 1), lA = o.v('lidA'), N = 12;
  const shut = clamp(1 - op * 2.2, 0, 1) * (1 - Math.min(1, sm)), lids = Math.abs(lA) > 0.02 || lH > 0.01, top: [number, number][] = [], bot: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * 2 - 1, s = Math.sqrt(Math.max(0, 1 - u * u)); let y0 = -h * s, y1 = lerp(h * s, y0 + 5 * Math.pow(s, 0.6), sm);
    if (lids) y0 = Math.max(y0, -h + lH * 2 * h - lA * u * side * h * 0.75);
    y1 = Math.max(Math.min(y1, h - low * 1.3 * h), y0 + 1.1 * s); const cu = shut * (1 - u * u) * 2.4 - shut, x = cx + u * w * (1 + sm * 0.25);
    top.push([x, cy + y0 + cu + sm * 1.5]); bot.push([x, cy + y1 + cu + shut * 0.8 * s + sm * 1.5]);
  }
  const b = Skia.PathBuilder.Make(); top.forEach((p, i) => (i ? b.lineTo(...p) : b.moveTo(...p))); bot.reverse().forEach((p) => b.lineTo(...p)); const p = b.close().build(), al = (0.55 + 0.45 * Math.min(1, o.v('dim'))) * fade;
  c.drawPath(p, flat(t.fill, WHITE, al)); t.line.setStrokeWidth(1.3); c.drawPath(p, flat(t.line, WHITE, al));
}

function olos(c: SkCanvas, t: Tools, o: Vie) {
  const r = Math.max(4, o.v('r')), T = o.T, Tw = horloge(), rp = o.repos, act = 1 - rp, ha = o.halo, br = wave(Tw, 1.6), ph = cycle(Tw, allure(o.base, o.bandana)), tr = o.v('trem') * r * 0.035, X = o.v('x') + Math.sin(T * 61) * tr, Y = o.v('y') + Math.cos(T * 53) * tr;
  const [deep, main, light] = o.pal, dim = clamp(o.v('dim'), 0, 1.4), glow = o.v('glow') + o.talk * 0.35, d1 = Math.min(1, dim);
  // sa lumière tombe sur la page
  blob(c, t, X, Y, Math.min(r * 5.2, Math.max(120, r * 2.2)), main, 0.2 * dim * glow * act, BlendMode.Plus); blob(c, t, X, Y, r * 2.7, main, 0.42 * dim * glow * act, BlendMode.Plus);
  blob(c, t, X, Y - (2 * r) / 35, ((70 + 4 * br) * r) / 35, main, 0.6 * (0.85 + 0.15 * br) * rp * ha);
  c.save(); c.translate(X, Y); c.rotate((o.v('roll') * 180) / Math.PI, 0, 0);
  const sq = clamp(o.v('sq'), -0.4, 0.5) * act, pu = 1 + (o.v('puff') * 0.14 + br * 0.012) * act; c.translate(0, r); c.scale((1 + sq * 0.75) * pu, (1 - sq) * pu); c.translate(0, -r);
  const st = clamp((Math.hypot(o.pvx, o.pvy) / r) * 0.022, 0, 0.34) * act;
  if (st > 0.01) { const a = ((Math.atan2(o.pvy, o.pvx) - o.v('roll')) * 180) / Math.PI; c.rotate(a, 0, 0); c.scale(1 + st, 1 - st * 0.55); c.rotate(-a, 0, 0); }
  c.scale(r / 35, r / 35); c.translate(-100, -122);
  const po = pose(Tw); c.translate(100, 158 - po.up * rp); c.rotate((po.rot * rp * 180) / Math.PI, 0, 0); c.scale(1 + (po.sx - 1) * rp, 1 + (po.sy - 1) * rp); c.translate(-100, -158);
  // flamme : trois couches
  const fh = Math.max(0.42, o.v('flame') + o.talk * 0.05), y1 = lerp(122 - 88 * fh, 30, rp), fa = (0.35 + 0.65 * d1) * ha, md = { ok: 0, late: 1, angry: 2 }[o.base] * rp;
  c.save(); c.translate(100, 160); c.rotate((-0.1 * md * 180) / Math.PI, 0, 0); c.scale(1 - 0.07 * md, 1 - 0.15 * md); c.translate(-100, -160);
  t.meches.forEach((m, i) => c.drawPath(m, shade(t.fill, linear(i ? 106 : 110, i ? 78 : 76, [col(main, 0.87), col(light, 0.1)]), fa * rp * (0.35 + 0.45 * wave(Tw, 1.3)))));
  c.drawPath(flame(o, ph, 0, fh), shade(t.fill, linear(170, y1, [col(main, 0.6), col(light, 0.07)]), fa));
  c.save(); c.translate(100, 156); c.scale(0.8, 0.8); c.translate(-100, -156); c.drawPath(flame(o, ph + 0.66, 1.7, fh), shade(t.fill, linear(170, y1, [col(main, 0.87), col(light, 0.1)]), fa * 0.8)); c.restore();
  c.save(); c.translate(100, 136); c.scale(0.52, 0.52); c.translate(-100, -136); c.drawPath(flame(o, ph + 0.33, 3.4, fh * 1.06), shade(t.fill, linear(170, y1, [col(WHITE, 0.9), col(light, 0.55), col(light, 0)]), fa)); c.restore(); c.restore();
  // corps
  const n = mix3(BO, Tw / 6), b = Skia.PathBuilder.Make().moveTo(n[0], n[1]); for (let i = 2; i < 26; i += 6) b.cubicTo(n[i], n[i + 1], n[i + 2], n[i + 3], n[i + 4], n[i + 5]);
  const body = b.close().build(), dk = 0.45 + 0.55 * d1, turn = Math.sin(o.v('yaw')) * 14 * act, hx = 93 - Math.sin(o.v('yaw') + o.v('ex') * 0.42) * 9 * act, co = (0.65 + 0.35 * br + o.talk * 0.5) * dim, q = (d: number) => cycle(Tw, d) * TAU;
  c.drawPath(body, shade(t.fill, radial(100, 128, 43, [col(dark(deep, dk)), col(dark(main, dk)), col(dark(light, dk))], [0, 0.7, 1])));
  c.save(); c.clipPath(body, ClipOp.Intersect, true);
  c.drawCircle(hx, 112, 38, shade(t.fill, radial(hx, 112, 38, [col(WHITE, 0.6 * co), col(WHITE, 0.13 * co), col(WHITE, 0)], [0, 0.45, 1])));
  const s11 = 0.5 - 0.5 * Math.cos(q(11));
  blob(c, t, 104 - 10 * s11 + turn, 140 - 10 * s11, 19, main, 0.8 * d1); blob(c, t, 90 + 10 * Math.sin(q(7)) + turn, 122 - 9 * Math.sin(2 * q(7)), 18, light, 0.55 * d1); blob(c, t, 112 - 11 * Math.sin(q(9)) + turn, 112 + 12 * (0.5 - 0.5 * Math.cos(q(9))), 14, WHITE, 0.4 * d1);
  if (o.belly > 0.01) TREAT.forEach((k, i) => { const a = T * 1.6 + (i / TREAT.length) * TAU; blob(c, t, 100 + Math.cos(a) * 15, 128 + Math.sin(a) * 13, 21, k, 0.72 * o.belly); });
  c.restore();
  t.line.setStrokeWidth(1.6); c.drawPath(body, shade(t.line, linear(86, 158, [col(WHITE, 0.95 * dk), col(light, 0.15), col(light, 0.33)])));
  c.save(); c.translate(86, 101); c.rotate(-32, 0, 0); c.scale(8, 3.8); c.drawCircle(0, 0, 1, flat(t.fill, WHITE, 0.55 * dk)); c.restore();
  const ym = yeux(o.base, o.bandana), mi = ym === 'round' ? 0 : rp; if (mi < 1) { eye(c, t, o, -1, Tw, 1 - mi); eye(c, t, o, 1, Tw, 1 - mi); }
  if (ym !== 'round' && mi > 0) { const [gx, gy] = gaze(Tw); c.save(); c.translate(gx, 124 + gy); c.scale(1, paupieres(Tw)); c.translate(0, -124); t.line.setStrokeWidth(1.5); t.yeux[ym].forEach((p) => { c.drawPath(p, flat(t.fill, WHITE, mi)); c.drawPath(p, flat(t.line, WHITE, mi)); }); c.restore(); }
  const bd = clamp(o.v('band'), 0, 1);
  if (bd > 0.02) {
    c.save(); c.translate(100, 121); c.scale(0.7, 0.7); c.translate(-100, -100); c.drawPath(t.band, flat(t.fill, [245, 243, 255], bd)); t.line.setStrokeWidth(3); c.drawPath(t.stripe, flat(t.line, main, bd)); c.drawCircle(151, 86, 6.5, flat(t.fill, [221, 214, 254], bd));
    c.rotate(lerp(-8 + 7 * Math.sin(T * 7) + o.v('lx') * 28 - o.v('ly') * 34, (-0.3 * wave(Tw, 0.45) * 180) / Math.PI, rp), 154, 87); c.drawPath(t.tail1, flat(t.fill, [245, 243, 255], bd)); c.drawPath(t.tail2, flat(t.fill, [221, 214, 254], bd)); c.restore();
  }
  c.restore();
}

/** Les traits du doigt, rangés par épaisseur (trois chemins au lieu de centaines de traits). Gardés une fois la phrase finie. */
const LEVELS = 4, finis = new WeakMap<Encre, { p: SkPath; w: number }[]>();
function traits(e: Encre, k: number) {
  const ready = finis.get(e); if (ready) return ready;
  let lo = Infinity, hi = 0; for (const b of e.bouts) { lo = Math.min(lo, b.w); hi = Math.max(hi, b.w); }
  const step = (hi - lo) / (LEVELS - 1) || 1, bs = Array.from({ length: LEVELS }, () => Skia.PathBuilder.Make());
  for (const b of e.bouts) { if (b.at > k) break; bs[Math.round((b.w - lo) / step)].moveTo(b.x0, b.y0).lineTo(b.x1, b.y1); }
  const r = bs.map((b, i) => ({ p: b.build(), w: lo + step * i })); if (k >= 1) finis.set(e, r); return r;
}
function ecriture(c: SkCanvas, t: Tools, o: Vie) {
  const { encre, k, fin } = o.word; if (!encre || k <= 0) return; const ps = traits(encre, k);
  // l'eau poussée sur les bords du trait, puis la vitre essuyée, un peu voilée sur les bords
  for (const { p, w } of ps) { t.line.setStrokeWidth(w + 5); c.drawPath(p, flat(t.line, [226, 222, 246], 0.16)); }
  t.out.setStyle(PaintStyle.Stroke); t.out.setStrokeCap(StrokeCap.Round);
  t.out.setColor(col(WHITE, 0.5)); for (const { p, w } of ps) { t.out.setStrokeWidth(w + 1.5); c.drawPath(p, t.out); }
  t.out.setColor(col(WHITE, 0.85)); for (const { p, w } of ps) { t.out.setStrokeWidth(w * 0.72); c.drawPath(p, t.out); }
  if (fin) for (const g of encre.gouttes) {
    const q = clamp((o.T - fin - g.at) / g.dur, 0, 1); if (q <= 0) continue;
    // elle avance par à-coups, comme une vraie goutte sur une vitre
    const e = clamp(E.out(q) + 0.05 * Math.sin(q * 15) * (1 - q), 0, 1), y1 = g.y + g.len * e, x1 = g.x + g.bend * e;
    t.out.setColor(col(WHITE, 0.8)); t.out.setStrokeWidth(g.w * 1.5); c.drawPath(Skia.PathBuilder.Make().moveTo(g.x, g.y).quadTo(g.x - g.bend, (g.y + y1) / 2, x1, y1).build(), t.out);
    t.out.setStyle(PaintStyle.Fill); c.drawCircle(x1, y1, g.w * 1.5, t.out); t.out.setStyle(PaintStyle.Stroke);
    c.drawCircle(x1 - g.w * 0.3, y1 + g.w * 0.2, g.w * 0.75, flat(t.fill, WHITE, 0.6));
  }
  t.out.setColor(col(WHITE));
}

/** La buée sur la vitre, le mot tracé dedans et les coups de doigt : tout est gommé dans un même calque. */
function fog(c: SkCanvas, t: Tools, o: Vie, W: number, H: number) {
  const op = clamp(o.v('fog'), 0, 1); if (!o.puffs.length || op < 0.01 || o.clear >= 1) return;
  t.layer.setAlphaf(op); c.saveLayer(t.layer);
  for (const p of o.puffs) { const k = E.out(clamp((o.T - p.at) / 0.8, 0, 1)); blob(c, t, p.x, p.y, p.r * (0.6 + 0.4 * k), [204, 198, 231], p.a * k); }
  t.out.setColor(col(WHITE));
  ecriture(c, t, o);
  if (o.wipes.length) { const b = Skia.PathBuilder.Make(); o.wipes.forEach((q) => b.moveTo(q.x0, q.y0).lineTo(q.x1, q.y1)); t.out.setStyle(PaintStyle.Stroke); t.out.setStrokeWidth(34); t.out.setStrokeCap(StrokeCap.Round); c.drawPath(b.build(), t.out); }
  if (o.clear > 0) { t.out.setStyle(PaintStyle.Fill); c.drawCircle(o.v('x'), o.v('y'), Math.hypot(W, H) * o.clear, t.out); }
  c.restore();
}

export function peindre(o: Vie, t: Tools, f: Fenetre) {
  const { W, H } = o.lieu;
  return createPicture((c) => {
    const sh = o.v('shake'); c.scale(f.s, f.s); c.translate(-f.x, -f.y); c.save(); if (Math.abs(sh) > 0.05) c.translate(Math.sin(o.T * 71) * sh, Math.cos(o.T * 83) * sh);
    for (const q of o.rings) { const k = q.l / q.m, e = E.out(k); t.line.setStrokeWidth(q.w * (1 - k * 0.6)); const R = Math.max(0.5, q.r * e); c.save(); c.translate(q.x, q.y); c.scale(1, q.fy); c.drawCircle(0, 0, R, flat(t.line, o.pal[2], q.a * (1 - k))); c.restore(); }
    // étincelles derrière lui : devant, elles passaient pour un troisième œil
    for (const p of o.sparks) { const a = 1 - p.l / p.m; c.drawCircle(p.x, p.y, p.r * (0.5 + 0.5 * a), flat(t.fill, p.col ?? o.pal[2], a * 0.9 * o.halo, BlendMode.Plus)); }
    olos(c, t, o);
    if (o.fly) { const a = 0.6 + 0.4 * Math.sin(o.T * 7); blob(c, t, o.fly.x, o.fly.y, 26, [190, 255, 190], 0.5 * a, BlendMode.Plus); blob(c, t, o.fly.x, o.fly.y, 5, WHITE, 1, BlendMode.Plus); }
    if (o.flash > 0) c.drawRect(Skia.XYWHRect(-30, -30, W + 60, H + 60), flat(t.fill, o.pal[2], o.flash * 0.5));
    c.restore(); fog(c, t, o, W, H);
  }, Skia.XYWHRect(0, 0, f.w * f.s, f.h * f.s));
}
