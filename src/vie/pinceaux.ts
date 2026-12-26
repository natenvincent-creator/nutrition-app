import { BlendMode, PaintStyle, Skia, SkCanvas, SkColor, SkPaint, StrokeCap, StrokeJoin, TileMode } from '@shopify/react-native-skia';
import { MECHES, YEUX } from '../orb/vivant';
import { RGB, clamp } from './moteur';

/** Pinceaux communs à Olos (`peinture.ts`) et à ce qui l'entoure pendant ses scènes (`accessoires.ts`). */
export const svg = (d: string) => Skia.Path.MakeFromSVGString(d)!;
export const WHITE: RGB = [255, 255, 255];
export const col = (a: RGB, al = 1): SkColor => Float32Array.of(a[0] / 255, a[1] / 255, a[2] / 255, clamp(al, 0, 1)) as SkColor;

/** Outils créés une seule fois, à la première scène. */
export function makeTools() {
  const fill = Skia.Paint(), line = Skia.Paint(), out = Skia.Paint(), layer = Skia.Paint(); [fill, line, out].forEach((p) => p.setAntiAlias(true));
  line.setStyle(PaintStyle.Stroke); line.setStrokeCap(StrokeCap.Round); line.setStrokeJoin(StrokeJoin.Round); out.setBlendMode(BlendMode.DstOut);
  return { fill, line, out, layer, meches: MECHES.map(svg), yeux: { sad: YEUX.sad.map(svg), firm: YEUX.firm.map(svg) }, band: svg('M52 80 Q100 68 148 80 L151 93 Q100 82 49 93 Z'), stripe: svg('M51 87 Q100 76 149 87'), tail1: svg('M154 84 Q170 82 184 70 L187 80 Q172 90 155 90 Z'), tail2: svg('M154 89 Q168 95 178 110 L170 114 Q163 101 153 93 Z') };
}
export type Tools = ReturnType<typeof makeTools>;

export const radial = (x: number, y: number, r: number, cs: SkColor[], pos: number[] | null = null) => Skia.Shader.MakeRadialGradient({ x, y }, r, cs, pos, TileMode.Clamp);
export const linear = (y0: number, y1: number, cs: SkColor[]) => Skia.Shader.MakeLinearGradient({ x: 0, y: y0 }, { x: 0, y: y1 }, cs, null, TileMode.Clamp);
/** Peinture pleine, remise à neuf à chaque usage. */
export function flat(p: SkPaint, a: RGB, al = 1, mode = BlendMode.SrcOver) { p.setShader(null); p.setColor(col(a, al)); p.setBlendMode(mode); return p; }
export function shade(p: SkPaint, s: ReturnType<typeof radial>, al = 1, mode = BlendMode.SrcOver) { p.setColor(col(WHITE, al)); p.setShader(s); p.setBlendMode(mode); return p; }
export const blob = (c: SkCanvas, t: Tools, x: number, y: number, r: number, a: RGB, al: number, mode = BlendMode.SrcOver) => { if (r > 0.5) c.drawCircle(x, y, r, shade(t.fill, radial(x, y, r, [col(a, al), col(a, 0)]), 1, mode)); };
