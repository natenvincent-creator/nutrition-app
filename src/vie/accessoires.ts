import { BlendMode, Skia, SkCanvas } from '@shopify/react-native-skia';
import { E, Icone, RGB, TAU, Vie, clamp, lerp } from './moteur';
import { Tools, WHITE, blob, col, flat, linear, svg } from './pinceaux';

/** Ce qui entoure Olos pendant ses scènes : barre, lueurs, souvenirs, neige, gâteau, assiette. Rien n'est dessiné hors d'une scène. */
const ICONES: Record<Icone, string[]> = {
  haltere: ['M-34 0 L34 0', 'M-34 -20 L-34 20 M-43 -13 L-43 13', 'M34 -20 L34 20 M43 -13 L43 13'],
  bol: ['M-36 -2 L36 -2 C35 22 18 32 0 32 C-18 32 -35 22 -36 -2 Z', 'M-22 -2 C-22 -20 -4 -22 0 -8 C5 -24 24 -20 22 -2', 'M-10 -28 C-14 -34 -6 -38 -10 -44 M8 -28 C4 -34 12 -38 8 -44'],
  barre: ['M-46 6 L46 6', 'M-34 -16 L-34 28 M-26 -10 L-26 22', 'M34 -16 L34 28 M26 -10 L26 22', 'M-9 -22 L0 -34 L9 -22'],
  lune: ['M12 -32 C-14 -30 -32 -12 -28 10 C-24 30 -2 38 18 28 C-6 20 -10 -14 12 -32 Z', 'M26 -20 L26 -12 M22 -16 L30 -16', 'M36 2 L36 8 M33 5 L39 5'],
};
const paths = new Map<Icone, ReturnType<typeof svg>[]>();
const icone = (id: Icone) => { let p = paths.get(id); if (!p) paths.set(id, (p = ICONES[id].map(svg))); return p; };
const LILAS: RGB = [214, 206, 238];

export function derriere(c: SkCanvas, t: Tools, o: Vie) {
  const { lueurs, icone: ic, grains, mois, gateau, souffle, reflet, barre } = o.deco, T = o.T, [, main, light] = o.pal, X = o.v('x'), Y = o.v('y'), r = o.v('r');
  if (lueurs) lueurs.pts.forEach((s, i) => {
    const a = (i / lueurs.pts.length) * TAU + (T - lueurs.t0) * 1.1, R = r * 1.9 * (1 - lueurs.fin), x = lerp(s.x, X + Math.cos(a) * R, lueurs.k), y = lerp(s.y, Y + Math.sin(a) * R * 0.86, lueurs.k);
    if (s.on) { blob(c, t, x, y, 30, main, 0.55, BlendMode.Plus); blob(c, t, x, y, 8, WHITE, 1, BlendMode.Plus); }
    t.line.setStrokeWidth(1.4); c.drawCircle(x, y, 7, flat(t.line, s.on ? WHITE : LILAS, s.on ? 0.8 : 0.35));
  });
  if (grains) for (const g of grains) { const k = E.io(clamp((T - g.at) / 0.95, 0, 1)); if (T < g.at || k >= 1) continue; const x = lerp(g.x, X, k) + Math.sin(k * Math.PI) * g.b, y = lerp(g.y, Y, k); blob(c, t, x, y, 13, light, 0.55, BlendMode.Plus); blob(c, t, x, y, 4, WHITE, 1, BlendMode.Plus); }
  if (ic && ic.k > 0) {
    const y = lerp(ic.y + Math.sin(T * 1.7) * 4, Y, ic.fin), s = 1.25 * (1 - ic.fin * 0.9), ps = icone(ic.id);
    blob(c, t, ic.x, y, 120 * s, main, 0.3 * ic.k, BlendMode.Plus); c.save(); c.translate(ic.x, y); c.scale(s, s);
    ps.forEach((p, i) => { const f = clamp(ic.k * ps.length - i, 0, 1); if (!f) return; const dash = f < 1 ? Skia.PathEffect.MakeDash([260 * f, 400], 0) : null; t.line.setPathEffect(dash); t.line.setStrokeWidth(7); c.drawPath(p, flat(t.line, main, 0.5, BlendMode.Plus)); t.line.setStrokeWidth(1.9); c.drawPath(p, flat(t.line, [248, 244, 255], 0.95)); });
    t.line.setPathEffect(null); c.restore();
  }
  if (mois) for (let i = 0; i < 30; i++) { const a = -Math.PI / 2 + (i / 30) * TAU, x = mois.x + Math.cos(a) * mois.r, y = mois.y + Math.sin(a) * mois.r; if (i < mois.n) { blob(c, t, x, y, 14, main, 0.7, BlendMode.Plus); blob(c, t, x, y, 4, WHITE, 1, BlendMode.Plus); } else c.drawCircle(x, y, 1.8, flat(t.fill, LILAS, 0.35)); }
  if (gateau && gateau.k > 0) {
    c.save(); c.translate(gateau.x, gateau.y); c.scale(1, clamp(gateau.k, 0, 1.2)); const b = Skia.RRectXY(Skia.XYWHRect(-78, -50, 156, 50), 7, 7);
    t.fill.setBlendMode(BlendMode.SrcOver); t.fill.setColor(col(WHITE)); t.fill.setShader(linear(-50, 0, [col([109, 92, 156]), col([43, 35, 68])])); c.drawRRect(b, t.fill);
    t.line.setStrokeWidth(1.3); c.drawRRect(b, flat(t.line, [230, 222, 250], 0.7)); const g = Skia.PathBuilder.Make().moveTo(-78, -34); for (let i = 0; i < 6; i++) g.quadTo(-65 + i * 26, -14, -52 + i * 26, -34); c.drawPath(g.build(), flat(t.line, [230, 222, 250], 0.7)); c.restore();
  }
  if (souffle) { t.line.setStrokeWidth(1); c.drawCircle(souffle.x, souffle.y, 167, flat(t.line, light, 0.25)); t.line.setStrokeWidth(2); c.drawCircle(souffle.x, souffle.y, 105 + souffle.k * 62, flat(t.line, light, 0.85)); }
  if (reflet && reflet.k > 0) { // son double dans la vitre, simplifié
    const x = 2 * reflet.x - X, e = r * 0.28, k = reflet.k; blob(c, t, x, Y, r * 1.5, main, 0.22 * k); t.line.setStrokeWidth(1.4); c.drawCircle(x, Y, r, flat(t.line, light, 0.5 * k)); c.drawCircle(x, Y, r, flat(t.fill, main, 0.16 * k));
    const h = Math.max(0.6, r * 0.2 * o.v('open') * Math.abs(o.blinkP * 2 - 1)); for (const s of [-1, 1]) { const ex = x + s * e - o.v('ex') * r * 0.25; c.drawOval(Skia.XYWHRect(ex - r * 0.12, Y - h, r * 0.24, h * 2), flat(t.fill, WHITE, 0.55 * k)); }
    const f = Skia.PathBuilder.Make().moveTo(x - r * 0.6, Y - r * 0.8).quadTo(x - r * 0.25, Y - r * 1.4, x - Math.sin(T * 3) * 3, Y - r * 1.95 * o.v('flame')).quadTo(x + r * 0.35, Y - r * 1.4, x + r * 0.6, Y - r * 0.8); c.drawPath(f.build(), flat(t.line, light, 0.28 * k));
  }
  if (barre && barre.prise > 0) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { // des filets de lumière pour mains
    const x1 = barre.x + s * (62 + j * 5), w = Math.sin(T * 8 + j * 2) * 7, p = Skia.PathBuilder.Make().moveTo(X + s * r * 0.85, Y).cubicTo(X + s * (r * 1.9 + w), Y + 10, x1 + s * (16 + w), lerp(Y, barre.y, 0.5), x1, lerp(Y, barre.y, barre.prise)).build();
    t.line.setStrokeWidth(j ? 1.6 : 8); c.drawPath(p, flat(t.line, j ? light : main, j ? 0.55 : 0.4, BlendMode.Plus));
  }
}

export function devant(c: SkCanvas, t: Tools, o: Vie) {
  const { barre, neige, assiette } = o.deco, [, main, light] = o.pal;
  if (barre) {
    c.save(); c.translate(barre.x, barre.y); if (barre.glow) for (const s of [-140, 140]) blob(c, t, s, 0, 70, main, 0.4 * barre.glow, BlendMode.Plus);
    const yb = (x: number) => barre.bend * (x / 160) ** 2, rod = Skia.PathBuilder.Make().moveTo(-178, yb(178)).quadTo(0, -yb(160), 178, yb(178)).build();
    t.line.setStrokeWidth(6); c.drawPath(rod, flat(t.line, [74, 70, 96])); t.line.setStrokeWidth(2); c.drawPath(rod, flat(t.line, [217, 212, 234]));
    for (const s of [-1, 1]) for (const [x, h, w] of [[122, 44, 11], [135, 44, 11], [147, 30, 8]]) {
      const y = yb(x), b = Skia.RRectXY(Skia.XYWHRect(s * x - w / 2, y - h, w, h * 2), 4, 4); t.fill.setBlendMode(BlendMode.SrcOver); t.fill.setColor(col(WHITE)); t.fill.setShader(linear(y - h, y + h, [col([109, 102, 144]), col([42, 37, 64]), col([20, 17, 31])])); c.drawRRect(b, t.fill);
      t.line.setStrokeWidth(1); c.drawRRect(b, flat(t.line, barre.glow ? light : [180, 170, 215], barre.glow ? 0.8 : 0.55));
    }
    c.restore();
  }
  if (assiette) {
    const { x, k, mets } = assiette, y = assiette.y + (1 - k) * 90, al = clamp(k, 0, 1), oval = (w: number, h: number) => Skia.XYWHRect(x - w, y - h, w * 2, h * 2);
    c.drawOval(oval(62, 17), flat(t.fill, [20, 16, 34], 0.94 * al)); t.line.setStrokeWidth(1.4); c.drawOval(oval(62, 17), flat(t.line, LILAS, 0.8 * al)); t.line.setStrokeWidth(1); c.drawOval(oval(47, 12), flat(t.line, LILAS, 0.3 * al));
    for (const f of mets) { if (f.k >= 1) continue; const px = x + Math.cos(f.a) * 28, py = y - 5 + Math.sin(f.a) * 6, X = lerp(px, o.v('x'), f.k), Y = lerp(py, o.v('y'), f.k) - Math.sin(f.k * Math.PI) * 30, r = 9.5 * (1 - f.k * 0.6); blob(c, t, X, Y, r * 2, f.col, 0.35 * al); c.drawCircle(X, Y, r, flat(t.fill, f.col, al)); c.drawCircle(X - r * 0.3, Y - r * 0.35, r * 0.28, flat(t.fill, WHITE, 0.5 * al)); }
  }
  if (neige) for (const q of neige) c.drawCircle(q.x, q.y, q.r, flat(t.fill, [240, 244, 255], 0.85));
}
/** La neige qui s'est posée sur lui, à la place d'un bonnet. */
export function bonnet(c: SkCanvas, t: Tools, o: Vie) {
  const k = o.deco.bonnet ?? 0; if (k <= 0) return; const r = o.v('r'), h = k * r * 0.34, p = Skia.PathBuilder.Make();
  c.save(); c.translate(o.v('x'), o.v('y')); p.moveTo(-r * 0.77, -r * 0.67); for (let i = 1; i <= 10; i++) { const a = -Math.PI / 2 - 0.85 + (i / 10) * 1.7; p.lineTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02); }
  p.quadTo(r * 0.42, -r * 0.72 - h * 1.5, 0, -r * 0.92 - h).quadTo(-r * 0.42, -r * 0.72 - h * 1.5, -r * 0.77, -r * 0.67); c.drawPath(p.close().build(), flat(t.fill, [244, 246, 255], Math.min(1, k * 4))); c.restore();
}
