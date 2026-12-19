import { describe, expect, it } from 'vitest';
import { labelOk, parseLabel } from '../src/lib/label';

describe('étiquette nutritionnelle', () => {
  it('lit un tableau classique', () => {
    const v = parseLabel(['Valeurs nutritionnelles pour 100 g', 'Énergie 1570 kJ / 373 kcal', 'Matières grasses 7,1 g', 'dont acides gras saturés 1,3 g', 'Glucides 59 g', 'dont sucres 1,1 g', 'Fibres alimentaires 10 g', 'Protéines 13 g', 'Sel 0,02 g']);
    expect(v).toEqual({ kcal: 373, fat: 7.1, saturated: 1.3, carbs: 59, sugars: 1.1, fiber: 10, protein: 13, salt: 0.02 });
    expect(labelOk(v)).toBe(true);
  });
  it('lit les valeurs sur la ligne suivante et les kJ seuls', () => {
    const v = parseLabel('Energie\n2100 kJ\nLipides\n30 g\nGlucides\n50g\nProtéines\n8 g');
    expect(v.kcal).toBe(Math.round(2100 / 4.184));
    expect(v.fat).toBe(30); expect(v.carbs).toBe(50); expect(v.protein).toBe(8);
  });
  it('gère « < 0,5 g » comme zéro', () => {
    expect(parseLabel('Sel <0,01 g\nProtéines 3 g').salt).toBe(0);
  });
});
