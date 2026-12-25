import { describe, expect, it } from 'vitest';
import { cycle, gaze, lids, pose, wave } from '../src/orb/vivant';
const F = 1 / 30, run = (f: (t: number) => void, s = 600) => { for (let t = 0; t < s; t += F) f(t); };
describe('Olos au repos', () => {
  it('bouge en continu, sans à-coup, dans son cadre', () => {
    let p = pose(0), still = 0, worst = 0;
    run((t) => { const q = pose(t), d = Math.abs(q.sy - p.sy) + Math.abs(q.up - p.up) / 50 + Math.abs(q.rot - p.rot); still = d < 1e-5 ? still + 1 : 0; worst = Math.max(worst, still); expect(Math.abs(q.sy - p.sy)).toBeLessThan(0.05); expect(Math.abs(q.up - p.up)).toBeLessThan(3.5); expect(q.up).toBeLessThanOrEqual(9.01); expect(q.sy).toBeGreaterThan(0.85); p = q; });
    expect(worst).toBeLessThan(3);
  });
  it('regarde ailleurs puis revient, et cligne plusieurs fois par minute', () => {
    let center = 0, side = 0, blinks = 0, shut = false;
    run((t) => { const [x, y] = gaze(t); expect(Math.abs(x)).toBeLessThan(4.5); expect(Math.abs(y)).toBeLessThan(2.5); if (Math.hypot(x, y) < 0.1) center++; else side++; const s = lids(t) < 0.5; if (s && !shut) blinks++; shut = s; });
    expect(center).toBeGreaterThan(2000); expect(side).toBeGreaterThan(2000); expect(blinks).toBeGreaterThan(120); expect(blinks).toBeLessThan(300);
  });
  it('garde toute son amplitude après des heures (il finissait figé après plusieurs pauses)', () => {
    let lo = 1, hi = 0; for (let t = 36000; t < 36010; t += F) { lo = Math.min(lo, cycle(t, 3.4), wave(t, 1.6)); hi = Math.max(hi, cycle(t, 3.4)); } expect(lo).toBeLessThan(0.02); expect(hi).toBeGreaterThan(0.98);
  });
});
