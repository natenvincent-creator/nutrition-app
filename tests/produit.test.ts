import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/services/vision', () => ({ claudeJson: async () => ({}) }));
import { analyse } from '../src/services/productAnalysis';

const nutella = { code: '3017620422003', product_name: 'Nutella', brands: 'Ferrero', nutriscore_grade: 'e', nova_group: 4, additives_tags: ['en:e322', 'en:e471'], nutriments: { 'energy-kcal_100g': 539, sugars_100g: 56.3, 'saturated-fat_100g': 10.6, salt_100g: 0.11, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9, fiber_100g: 0 } };
describe('analyse produit', () => {
  it('note faible pour un produit Nutri-Score E ultra-transformé', () => {
    const a = analyse(nutella, 3200)!;
    expect(a.score).toBeLessThan(35);
    expect(a.maxDaily.text).toMatch(/Occasionnel/);
    expect(a.negatives.length).toBeGreaterThan(1);
  });
  it('bonne note pour un produit brut', () => {
    const a = analyse({ code: '1', product_name: 'Skyr', nutriscore_grade: 'a', nova_group: 3, additives_tags: [], nutriments: { 'energy-kcal_100g': 63, sugars_100g: 3.5, 'saturated-fat_100g': 0.1, salt_100g: 0.1, proteins_100g: 11, carbohydrates_100g: 4, fat_100g: 0.2 } })!;
    expect(a.score).toBeGreaterThan(75);
  });
  it('un additif à éviter plafonne à 49', () => {
    expect(analyse({ ...nutella, nutriscore_grade: 'a', nova_group: 1, additives_tags: ['en:e250'] })!.score).toBeLessThanOrEqual(49);
  });
});
