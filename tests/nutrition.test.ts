import { describe, expect, it } from 'vitest';
import { bmr, dailyTargets, e1rm, gramStep, matchFood, parseSets, proposeKcal, restFor, scale, surplus, tdee, trend, workoutKcal } from '../src/lib/nutrition';
import { weightTrend, streak } from '../src/lib/progress';
import { DEFAULT_PROFILE } from '../src/db';
import { Profile } from '../src/types';

const p: Profile = { age: 18, sex: 'male', weightKg: 73, heightCm: 184, targetKg: 85, activity: 1.5, gainKgPerWeek: 0.5 };
describe('énergie', () => {
  it('BMR Mifflin-St Jeor', () => expect(bmr(p)).toBeCloseTo(10 * 73 + 6.25 * 184 - 5 * 18 + 5, 5));
  it('BMR femme', () => expect(bmr({ ...p, sex: 'female' })).toBeCloseTo(10 * 73 + 6.25 * 184 - 90 - 161, 5));
  it('TDEE = BMR × activité', () => expect(tdee(p)).toBeCloseTo(bmr(p) * 1.5, 5));
  it('surplus +0,5 kg/sem ≈ 550 kcal', () => expect(surplus(p)).toBe(550));
  it('cibles du jour cohérentes', () => {
    const t = dailyTargets(p);
    expect(t.kcal).toBe(Math.round(tdee(p) + 550));
    expect(t.protein).toBe(146);
    expect(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcal)).toBeLessThan(12);
  });
  it('le sport et l\'ajustement s\'ajoutent', () => {
    expect(dailyTargets(p, 300).kcal).toBe(dailyTargets(p).kcal + 300);
    expect(dailyTargets({ ...p, kcalAdjust: -100 }).kcal).toBe(dailyTargets(p).kcal - 100);
  });
  it('MET : 6 × 73 kg × 1 h = 438', () => expect(workoutKcal(6, 73, 60)).toBe(438));
});
describe('portions', () => {
  it('pas du curseur proportionnel', () => { expect(gramStep(200)).toBe(10); expect(gramStep(50)).toBe(2); expect(gramStep(30)).toBe(1); expect(gramStep(500)).toBe(25); });
  it('scale /100 g', () => expect(scale({ kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 }, 200)).toEqual({ kcal: 260, protein: 5.4, carbs: 56, fat: 0.6 }));
});
describe('poids', () => {
  it('tendance EMA lisse les pesées', () => { const t = trend([73, 74, 73.5]); expect(t[0]).toBe(73); expect(t[1]).toBeCloseTo(73.3, 5); });
  it('rythme hebdo estimé', () => {
    const r = weightTrend([{ id: '1', date: '2026-01-01', weightKg: 73 }, { id: '2', date: '2026-01-15', weightKg: 74 }]);
    expect(r.ratePerWeek).toBeGreaterThan(0); expect(r.latest).toBe(74);
  });
  it('proposition : en retard sur le rythme -> plus de kcal', () => expect(proposeKcal(3200, 0.25, 0.5)).toBe(3200 + Math.round((0.25 * 7700) / 7)));
});
describe('musculation', () => {
  it('1RM Epley', () => expect(e1rm(100, 3)).toBe(110));
  it('saisie rapide 3x8@60', () => expect(parseSets('3x8@60')).toEqual([{ reps: 8, weightKg: 60 }, { reps: 8, weightKg: 60 }, { reps: 8, weightKg: 60 }]));
  it('saisie rapide charge x reps', () => expect(parseSets('60x8 62,5x6')).toEqual([{ weightKg: 60, reps: 8 }, { weightKg: 62.5, reps: 6 }]));
  it('repos plus long pour le lourd', () => expect(restFor(4)).toBeGreaterThan(restFor(12)));
});
describe('recherche aliments', () => {
  const foods = [{ name: 'Riz blanc cuit' }, { name: 'Blanc de poulet cuit' }, { name: 'Pâtes cuites' }];
  it('accents et mots vides', () => { expect(matchFood('pates', foods)?.name).toBe('Pâtes cuites'); expect(matchFood('poulet', foods)?.name).toBe('Blanc de poulet cuit'); });
  it('aucun résultat bidon', () => expect(matchFood('licorne', foods)).toBeNull());
});
describe('série', () => {
  it('0 sans repas', () => expect(streak([], DEFAULT_PROFILE)).toBe(0));
});

import { QUICK, describeQty, foodById, gramsOf, qtyFromGrams, unitsFor } from '../src/lib/portions';
describe('portions naturelles', () => {
  it('tous les quick specs pointent vers des aliments existants', () => {
    for (const s of QUICK) { expect(foodById(s.foodId), s.id).toBeTruthy(); s.questions?.forEach((q) => q.options.forEach((o) => o.foodId && expect(foodById(o.foodId), o.foodId).toBeTruthy())); }
  });
  it('2 œufs moyens ≈ 116 g', () => expect(gramsOf(2, unitsFor(foodById('uf-entier')!)[0])).toBe(116));
  it('libellés pluriels', () => { const u = unitsFor(foodById('pain-complet')!)[0]; expect(describeQty(1, u)).toBe('1 tranche'); expect(describeQty(2.5, u)).toBe('2,5 tranches'); });
  it('retrouve le nombre d’unités depuis des grammes (photo)', () => expect(qtyFromGrams(72, unitsFor(foodById('pain-complet')!)[0])).toBe(2));
  it('aliment sans spec : repli sur ses portions', () => expect(unitsFor(foodById('mozzarella')!)[0].grams).toBe(125));
});

import { bodyFatPct } from '../src/lib/bodyfat';
describe('composition corporelle', () => {
  it('Marine : homme 184 cm, taille 80, cou 37 ≈ 11 %', () => {
    const v = bodyFatPct({ sex: 'male', heightCm: 184 }, { waistCm: 80, neckCm: 37 })!;
    expect(v).toBeGreaterThan(8); expect(v).toBeLessThan(15);
  });
  it('mesures incomplètes -> null', () => expect(bodyFatPct({ sex: 'male', heightCm: 184 }, { waistCm: 80 })).toBeNull());
});
