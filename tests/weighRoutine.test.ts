import { describe, expect, it } from 'vitest';
import { weightTrend } from '../src/lib/progress';
import { buildReview } from '../src/lib/weeklyReview';
import { isStandard, makeWeighIn, weighWeeks } from '../src/lib/weighRoutine';

const w = (date: string, kg: number, std?: boolean) => ({ id: date, date, weightKg: kg, ...(std === undefined ? {} : { std }) });
describe('rendez-vous de pesée', () => {
  it('vendredi 21 h : bon jour et heure à ±2 h', () => {
    const s = { weighDay: 5, weighHour: 21 };
    expect(isStandard(s, new Date(2026, 11, 25, 20, 30))).toBe(true);
    expect(isStandard(s, new Date(2026, 11, 25, 9, 0))).toBe(false);
    expect(isStandard(s, new Date(2026, 11, 24, 21, 0))).toBe(false);
    expect(isStandard({}, new Date())).toBeUndefined();
    expect(makeWeighIn('a', '2026-12-25', 80, {}, new Date()).std).toBeUndefined();
  });
  it('les pesées d\'avant le réglage restent comptées, les hors rendez-vous sortent', () => {
    const old = [w('2026-12-01', 73), w('2026-12-08', 73.4), w('2026-12-15', 73.8)];
    const base = weightTrend(old);
    expect(weightTrend([...old, w('2026-12-22', 73.9, true)]).series.length).toBe(4);
    const off = weightTrend([...old, w('2026-12-20', 76, false)]);
    expect(off.series.map((p) => p.t)).toEqual(base.series.map((p) => p.t));
    expect(weightTrend([w('a1', 70, false), w('a2', 71, false)]).series.length).toBe(2);
  });
  it('le bilan suit la même tendance', () => {
    const ws = [w('2026-12-01', 73), w('2026-12-08', 73.4), w('2026-12-15', 73.8), w('2026-12-20', 78, false)];
    const rv = buildReview('2026-12-21', { profile: { age: 18, sex: 'm', weightKg: 73, heightCm: 184, targetKg: 85, gainKgPerWeek: 0.5 } as any, meals: [], sessions: [], workouts: [], weighIns: ws, checkins: [] });
    expect(rv.weight.ratePerWeek).toBeCloseTo(weightTrend(ws).ratePerWeek!, 6);
  });
  it('4 semaines de pastilles', () => {
    expect(weighWeeks([w('2026-12-25', 80, true), w('2026-12-11', 79, true), w('2026-12-18', 79.5, false)], '2026-12-25')).toEqual([false, true, false, true]);
  });
});
