import { describe, expect, it } from 'vitest';
import { cyclesBetween, idealBedtime } from '../src/lib/bedtime';
const ci = (d: number, bed: number, wake: number) => ({ id: String(d), date: `2026-12-${String(d).padStart(2, '0')}`, bed, wake });
describe('heure de coucher idéale', () => {
  it('7 h de réveil et nuits de 8 h : 5 cycles, coucher vers 23 h 15', () => {
    const r = idealBedtime([ci(18, 1380, 420), ci(19, 1380, 420), ci(20, 1380, 420), ci(21, 1380, 420)], '2026-12-21')!;
    expect(r.wake).toBe(420); expect(r.cycles).toBe(5); expect(r.bed).toBe(1380 + 15 - 0 >= 1440 ? 15 : 1395 - 0);
  });
  it('plus de marge quand la dette est grande', () => {
    const r = idealBedtime([ci(18, 60, 420), ci(19, 60, 420), ci(20, 60, 420)], '2026-12-21')!;
    expect(r.debtMin).toBeGreaterThan(60); expect(r.cycles).toBe(6);
  });
  it('30 min de dette ne font pas passer à 9 h au lit', () => {
    const r = idealBedtime([ci(18, 1410, 420), ci(19, 1410, 420), ci(20, 1410, 420)], '2026-12-21')!;
    expect(r.debtMin).toBe(30); expect(r.cycles).toBe(5);
  });
  it('ne conseille jamais de se coucher à 2 h 30', () => {
    const r = idealBedtime([ci(18, 180, 660), ci(19, 180, 660), ci(20, 180, 660)], '2026-12-21')!;
    expect(r.capped).toBe(true); expect(r.bed).toBe(0);
  });
  it('rien sans 3 nuits', () => expect(idealBedtime([ci(20, 1380, 420)], '2026-12-21')).toBeNull());
  it('compte les cycles', () => expect(cyclesBetween(1380, 420)).toBe(5));
});
