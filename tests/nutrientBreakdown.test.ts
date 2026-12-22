import { describe, expect, it } from 'vitest';
import { breakdown, statusOf } from '../src/lib/nutrientBreakdown';
import { MealEntry } from '../src/types';

const slots = [{ id: 'lunch', name: 'Déjeuner' }];
const e = (id: string, micros: MealEntry['micros'], protein = 10): MealEntry => ({ id, date: '2026-12-22', meal: 'lunch', name: id, grams: 100, kcal: 100, protein, carbs: 0, fat: 0, micros });
describe('détail des nutriments', () => {
  it('compte les aliments sans donnée à part, jamais comme zéro', () => {
    const b = breakdown([e('a', { potassium: 400 }), e('b', { fiber: 2 }), e('c', undefined)], 'potassium', slots);
    expect(b.total).toBe(400);
    expect(b.unknown.map((x) => x.id)).toEqual(['b', 'c']);
    expect(b.sources).toHaveLength(1);
  });
  it('trie les sources et calcule les macros', () => {
    const b = breakdown([e('a', {}, 5), e('b', {}, 30)], 'protein', slots);
    expect(b.sources[0].id).toBe('b'); expect(b.total).toBe(35); expect(b.unknown).toHaveLength(0);
  });
  it('ne dit pas « à compléter » en début de journée', () => {
    const b = breakdown([e('a', { magnesium: 50 })], 'magnesium', slots);
    expect(statusOf('magnesium', b, 400, 0.2, 1)).toBe('ongoing');
    expect(statusOf('magnesium', b, 400, 0.8, 1)).toBe('low');
  });
  it('peu de données si la moitié des aliments n\'a pas la valeur', () => {
    const b = breakdown([e('a', { zinc: 1 }), e('b', undefined), e('c', undefined)], 'zinc', slots);
    expect(statusOf('zinc', b, 11, 0.9, 3)).toBe('sparse');
  });
  it('sodium : plafond', () => {
    const b = breakdown([e('a', { sodium: 2500 })], 'sodium', slots);
    expect(statusOf('sodium', b, 2300, 0.9, 1)).toBe('over');
  });
});

describe('états', () => {
  const e2 = (id: string, kcal: number, micros: MealEntry['micros']): MealEntry => ({ id, date: 'd', meal: 'lunch', name: id, grams: 100, kcal, protein: 0, carbs: 0, fat: 0, micros });
  it('objectif dépassé : « atteint », même avec des données partielles', () => {
    const b = breakdown([e2('a', 100, { potassium: 5000 }), e2('b', 600, undefined)], 'potassium', slots);
    expect(statusOf('potassium', b, 3500, 0.9, 2)).toBe('reached');
  });
  it('l\'eau ou le café ne comptent pas comme manque de donnée', () => {
    const b = breakdown([e2('a', 300, { zinc: 3 }), e2('eau', 0, undefined)], 'zinc', slots);
    expect(b.unknown).toHaveLength(0); expect(b.coverage).toBe(1);
  });
  it('couverture pondérée par les calories', () => {
    const b = breakdown([e2('a', 100, { zinc: 1 }), e2('b', 900, undefined)], 'zinc', slots);
    expect(b.coverage).toBeCloseTo(0.1);
  });
});
