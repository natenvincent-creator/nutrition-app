import { describe, expect, it } from 'vitest';
import { retro } from '../src/lib/retro';
import { MealEntry, Profile, Session } from '../src/types';

const profile = { weightKg: 73, heightCm: 184, age: 18, sex: 'male', activity: 1.55, gainKgPerWeek: 0.5, targetKg: 85 } as unknown as Profile;
const meal = (date: string, kcal: number): MealEntry => ({ id: date, date, meal: 'd', name: 'x', grams: 100, kcal, protein: 100, carbs: 0, fat: 0 });
const sess = (date: string, kg: number): Session => ({ id: date, date, title: 'A', minutes: 50, kcal: 300, exercises: [{ exerciseId: 'bench', name: 'Développé couché', sets: [{ weightKg: kg, reps: 8 }] }] }) as Session;
describe('retro', () => {
  const meals = Array.from({ length: 20 }, (_, i) => meal(`2026-12-${String(i + 1).padStart(2, '0')}`, 3000));
  it('calcule calories, séances et records du mois', () => {
    const r = retro('2026-12', { meals, sessions: [sess('2026-11-10', 75), sess('2026-12-05', 80), sess('2026-12-19', 82.5)], weighIns: [], profile });
    expect(r.kcal!.avg).toBe(3000); expect(r.sessions!.count).toBe(2); expect(r.records!.count).toBe(1); expect(r.records!.best).toContain('82,5');
    expect(r.weight).toBeNull();
  });
  it('saute les écrans sans données', () => {
    const r = retro('2026-12', { meals: meals.slice(0, 3), sessions: [], weighIns: [], profile });
    expect(r.kcal).toBeNull(); expect(r.sessions).toBeNull(); expect(r.regular).toBeNull();
  });
});
