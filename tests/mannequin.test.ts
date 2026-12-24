import { describe, expect, it } from 'vitest';
import { ANIMS, BASE } from '../src/sport/mannequin/anims';
import { KEY_T, shapes, sidesOf } from '../src/sport/mannequin/engine';

// Skia n'interpole que des tracés de même structure. Un arc SVG est découpé selon l'arrondi : la forme se fige et le matériel se sépare.
describe('animations du mannequin', () => {
  it('chaque forme garde la même structure du début à la fin, sans arc', () => {
    const bad = new Set<string>();
    Object.entries({ ...ANIMS, ...BASE }).forEach(([id, a]) => (['h', 'f'] as const).forEach((sex) => {
      const S = KEY_T.map((t) => shapes(a, t, sidesOf(a, sex))).map((s) => [s.near.join(''), s.arm.join(''), s.far.join(''), s.mus, s.mus2, s.fist, s.detail, ...s.gear.flatMap((g) => [g.d, g.d2 ?? '', g.d3 ?? ''])].map((d) => d.replace(/[^A-Za-z]/g, '')).join('|'));
      if (S.some((x) => x !== S[0] || /a/i.test(x))) bad.add(id);
    }));
    expect([...bad]).toEqual([]);
  });
});
