import { describe, expect, it } from 'vitest';
import { dayImpact, glance } from '../src/lib/produitJour';

const t = { kcal: 3000, protein: 150, carbs: 400, fat: 85 };
const food = { kcal: 540, protein: 6, carbs: 57, fat: 31 };
describe('dayImpact', () => {
  it('journée vide : tient, calories restantes', () => {
    const r = dayImpact(food, 30, [], t, 56);
    expect(r.verdict.tone).toBe('ok');
    expect(r.kcalLeft).toBe(3000 - 162);
    expect(r.lines.find((l) => l.key === 'sugar')!.add).toBeCloseTo(16.8, 1);
  });
  it('plafond de sucres dépassé', () => {
    const meals = [{ kcal: 500, protein: 10, carbs: 90, fat: 5, micros: { sugar: 90 } }];
    expect(dayImpact(food, 30, meals, t, 56).verdict.tone).toBe('bad');
  });
  it('sucre inconnu sur un repas : « au moins »', () => {
    const meals = [{ kcal: 500, protein: 10, carbs: 90, fat: 5 }];
    expect(dayImpact(food, 30, meals, t, 56).lines.find((l) => l.key === 'sugar')!.atLeast).toBe(true);
  });
  it('sans sucres connus, pas de ligne sucres', () => {
    expect(dayImpact(food, 30, [], t).lines.some((l) => l.key === 'sugar')).toBe(false);
  });
  it('dépasse la cible calorique', () => {
    const meals = [{ kcal: 2950, protein: 10, carbs: 90, fat: 5 }];
    expect(dayImpact(food, 100, meals, t).verdict.tone).toBe('warn');
  });
});
describe('glance', () => {
  const p = (text: string, level: any) => ({ text, level });
  it('garde un point fort et au plus n lignes', () => {
    const r = glance([p('a', 'good'), p('b', 'good')], [p('c', 'warn'), p('d', 'bad'), p('e', 'bad'), p('f', 'warn')]);
    expect(r).toHaveLength(4);
    expect(r.some((x) => x.good)).toBe(true);
    expect(r[0].p.level).toBe('bad');
  });
  it('rien à dire', () => expect(glance([], [])).toEqual([]));
});
