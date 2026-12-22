import { describe, expect, it } from 'vitest';
import { discoveries } from '../src/lib/discoveries';
import { forecast } from '../src/lib/forecast';
import { dayShift } from '../src/lib/progress';
import { MealEntry, Profile, Session } from '../src/types';

const END = '2026-12-22';
const meal = (date: string, protein: number): MealEntry => ({ id: date, date, meal: 'd', name: 'x', grams: 100, kcal: 2500, protein, carbs: 0, fat: 0 });
describe('discoveries', () => {
  const days = Array.from({ length: 28 }, (_, i) => dayShift(END, -i));
  it('trouve l\'écart de protéines séance / repos', () => {
    const sessions = days.filter((_, i) => i % 2 === 0).map((d) => ({ id: d, date: d, title: 'A', minutes: 60, kcal: 300, exercises: [] }) as Session);
    const meals = days.map((d, i) => meal(d, i % 2 === 0 ? 150 : 110));
    const r = discoveries(meals, sessions, [], END);
    expect(r[0].id).toBe('prot-seance');
    expect(r[0].text).toContain('en plus');
  });
  it('ne dit rien sans assez de jours', () => expect(discoveries(days.slice(0, 4).map((d) => meal(d, 100)), [], [], END)).toEqual([]));
  it('ne dit rien si l\'écart est faible', () => {
    const sessions = days.filter((_, i) => i % 2 === 0).map((d) => ({ id: d, date: d, title: 'A', minutes: 1, kcal: 1, exercises: [] }) as Session);
    expect(discoveries(days.map((d) => meal(d, 120)), sessions, [], END).find((x) => x.id === 'prot-seance')).toBeUndefined();
  });
});
describe('forecast', () => {
  const p = { gainKgPerWeek: 0.5, targetKg: 85 } as Profile;
  const ws = (n: number, slope: number) => Array.from({ length: n }, (_, i) => ({ id: String(i), date: dayShift(END, -(n - 1 - i) * 7), weightKg: 73 + slope * i }));
  it('projette 1, 3 et 6 mois', () => { const f = forecast(p, ws(6, 0.45), new Date(END))!; expect(f.cards.map((c) => c.months)).toEqual([1, 3, 6]); expect(f.cards[2].kg).toBeGreaterThan(f.cards[0].kg); });
  it('pas de prévision avec moins de 3 pesées', () => expect(forecast(p, ws(2, 0.4), new Date(END))).toBeNull());
  it('signale un poids stable', () => expect(forecast(p, ws(6, 0), new Date(END))!.cards[0].tone).toBe('warn'));
});
