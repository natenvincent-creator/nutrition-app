import { describe, expect, it } from 'vitest';
import { avgDays, dayShift, lastDays, macroAvg, weekToDate } from '../src/lib/progress';
import { today } from '../src/lib/nutrition';

const meal = (date: string, kcal: number) => ({ id: date, date, kcal, protein: 0, carbs: 0, fat: 0 }) as any;

describe('mêmes chiffres partout', () => {
  it("la moyenne ne compte jamais la journée en cours, d'où qu'on l'appelle", () => {
    const t = today(), meals = [meal(dayShift(t, -1), 2000), meal(dayShift(t, -2), 1000), meal(t, 200)];
    const a = macroAvg(meals, lastDays(7));
    expect(a.kcal).toBe(1500);
    expect(a.days).toBe(2);
    expect(a.span).toBe(6);
    expect(avgDays(lastDays(7))).not.toContain(t);
  });
  it('une période passée garde ses 7 jours', () => {
    expect(macroAvg([], lastDays(7, dayShift(today(), -3))).span).toBe(7);
  });
  it('« cette semaine » commence le lundi et finit à la date donnée', () => {
    const w = weekToDate('2026-12-30'); // mercredi
    expect(w).toEqual(['2026-12-28', '2026-12-29', '2026-12-30']);
    expect(weekToDate('2026-12-27')).toHaveLength(7); // dimanche
  });
});
