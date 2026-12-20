import { describe, expect, it } from 'vitest';
import { buildReview, lastReviewDate, reviewDue } from '../src/lib/weeklyReview';
import { dailyTargets } from '../src/lib/nutrition';
import { DEFAULT_SETTINGS, Profile } from '../src/types';

const profile: Profile = { age: 18, sex: 'male', weightKg: 73, heightCm: 184, targetKg: 85, activity: 1.4, gainKgPerWeek: 0.5 };
const days = (end: string, n: number) => Array.from({ length: n }, (_, i) => { const d = new Date(end + 'T12:00:00'); d.setDate(d.getDate() - i); return d.toISOString().slice(0, 10); });
const end = '2026-12-20'; // dimanche
const meals = (kcal: number, n = 7) => days(end, n).map((date, i) => ({ id: String(i), date, meal: 'lunch', name: 'x', grams: 100, kcal, protein: 150, carbs: 300, fat: 80 }));
const w = (kg0: number[]) => kg0.map((weightKg, i) => ({ id: String(i), date: days(end, 29)[28 - i * 7], weightKg })).concat([{ id: 'e', date: end, weightKg: kg0[kg0.length - 1] }]);

describe('bilan hebdo', () => {
  it('dimanche 19 h : avant 19 h on retombe sur le dimanche précédent', () => {
    expect(lastReviewDate({}, new Date('2026-12-20T20:00:00'))).toBe('2026-12-20');
    expect(lastReviewDate({}, new Date('2026-12-20T10:00:00'))).toBe('2026-12-13');
    expect(lastReviewDate({}, new Date('2026-12-23T10:00:00'))).toBe('2026-12-20');
  });
  it('à faire tant que non traité', () => {
    const now = new Date('2026-12-20T20:00:00');
    expect(reviewDue(DEFAULT_SETTINGS, meals(3000), now)).toBe(end);
    expect(reviewDue({ ...DEFAULT_SETTINGS, reviewDone: end }, meals(3000), now)).toBeNull();
    expect(reviewDue(DEFAULT_SETTINGS, [], now)).toBeNull();
  });
  it('poids qui stagne : ajoute des calories (plafonné à 300)', () => {
    const r = buildReview(end, { profile, meals: meals(3000), sessions: [], workouts: [], weighIns: w([73, 73, 73, 73]), checkins: [] });
    expect(r.proposal.state).toBe('change');
    expect(r.proposal.deltaKcal).toBeGreaterThan(0);
    expect(r.proposal.deltaKcal).toBeLessThanOrEqual(300);
    expect(r.proposal.next.kcal).toBe(dailyTargets({ ...profile, kcalAdjust: r.proposal.deltaKcal }).kcal);
  });
  it('pas assez de repas : aucune proposition', () => {
    const r = buildReview(end, { profile, meals: meals(3000, 2), sessions: [], workouts: [], weighIns: w([73, 73, 73, 73]), checkins: [] });
    expect(r.proposal.state).toBe('insufficient');
  });
});
