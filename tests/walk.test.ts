import { describe, expect, it } from 'vitest';
import { baselineSteps, extraKcal, mergeWalks, walkKcal } from '../src/lib/walk';

const p = { age: 18, sex: 'm', weightKg: 80, heightCm: 184, targetKg: 85, activity: 1.375, gainKgPerWeek: 0.5 } as any;
const day = (date: string, steps: number) => ({ date, steps, meters: steps * 0.75, walks: [{ start: 0, end: 30 * 60000, steps: 3300, meters: 2400 }] });

describe('marche', () => {
  it('ne compte que les pas au-dessus de la base du profil', () => {
    expect(baselineSteps(1.375)).toBe(6500);
    expect(extraKcal(6000, p)).toBe(0);
    expect(extraKcal(16500, p)).toBe(Math.round(10000 * 0.00045 * 80));
  });
  it('estime une marche selon la cadence', () => {
    expect(walkKcal({ start: 0, end: 60 * 60000, steps: 6000, meters: 4500 }, 80)).toBe(200);
  });
  it('remplace les entrées Marche des jours lus sans toucher au reste', () => {
    const w = [{ id: 'x', date: '2026-12-18', exerciseId: 'run', name: 'Course', minutes: 30, kcal: 300 }, { id: 'walk-2026-12-18', date: '2026-12-18', exerciseId: 'walk', name: 'Marche', minutes: 10, kcal: 5 }];
    const out = mergeWalks(w, [day('2026-12-18', 12000), day('2026-12-19', 3000)], p)!;
    expect(out.find((x) => x.id === 'x')).toBeTruthy();
    expect(out.find((x) => x.id === 'walk-2026-12-18')!.kcal).toBe(extraKcal(12000, p));
    expect(out.find((x) => x.id === 'walk-2026-12-19')).toBeUndefined();
    expect(mergeWalks(out, [day('2026-12-18', 12000), day('2026-12-19', 3000)], p)).toBeNull();
  });
});
