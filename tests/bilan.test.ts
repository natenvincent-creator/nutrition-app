import { expect, it } from 'vitest';
import { buildReview } from '../src/lib/weeklyReview';

const profile: any = { age: 18, sex: 'male', weightKg: 75, heightCm: 184, targetKg: 85, activity: 1.5, gainKgPerWeek: 0.5 };
const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
const week = (kcal: number, perWeek: number) => buildReview(day(20), {
  profile, sessions: [], workouts: [], checkins: [],
  meals: [14, 15, 16, 17, 18, 19, 20].map((n) => ({ id: `${n}`, date: day(n), meal: 'lunch', name: 'x', grams: 1, kcal, protein: 150, carbs: 300, fat: 80 })) as any,
  weighIns: [1, 7, 13, 20].map((n) => ({ id: `${n}`, date: day(n), weightKg: 74 + (perWeek * (n - 1)) / 7 })) as any,
});
it('jamais une baisse proposée à quelqu\'un qui mange trop peu et grossit trop lentement', () => {
  const r = week(2330, 0.15);
  expect(r.proposal.state).toBe('keep'); expect(r.proposal.reason).toContain('Atteins d\'abord');
});
it('la cible suit le poids : hausse si trop lent, baisse si trop rapide', () => {
  const t = week(3000, 0.5).target.kcal;
  const slow = week(t, 0), fast = week(t, 1.6);
  expect(slow.proposal.deltaKcal).toBeGreaterThan(0); expect(fast.proposal.deltaKcal).toBeLessThan(0);
});
