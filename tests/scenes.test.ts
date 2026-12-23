import { describe, expect, it } from 'vitest';
import { gradScale, onScale, plateLoad } from '../src/lib/scenes';

describe('scènes des sous-pages', () => {
  it('charge la barre au plus près sans dépasser', () => {
    expect(plateLoad(100)).toEqual([25, 15]);
    expect(plateLoad(123)).toEqual([25, 25, 1.25]);
    expect(plateLoad(20)).toEqual([]);
    expect(plateLoad(12)).toEqual([]);
    for (const kg of [47, 88.5, 162, 240]) { const t = 20 + 2 * plateLoad(kg).reduce((a, b) => a + b, 0); expect(t).toBeLessThanOrEqual(kg); expect(kg - t).toBeLessThan(2.5); }
  });
  it('gradue la colonne pour prendre, perdre ou maintenir', () => {
    for (const v of [[73.2, 74.9, 85], [92, 88.4, 75], [70, 70, 70], [140, 131, 80]]) {
      const s = gradScale(v);
      expect(s.ticks.length).toBeLessThanOrEqual(14);
      for (const x of v) { expect(x).toBeGreaterThanOrEqual(s.lo); expect(x).toBeLessThanOrEqual(s.hi); expect(onScale(s, x)).toBeGreaterThan(0); }
    }
  });
});
