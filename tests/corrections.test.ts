import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/lib/portions', () => ({ foodById: () => undefined, unitsFor: () => [], describeQty: () => '', qtyFromGrams: () => 0 }));
import { habitsFor } from '../src/lib/habits';
import { dayPlan } from '../src/lib/plan';
import { etaText } from '../src/lib/recovery';
import { gapTip, goalInfo, weekLook } from '../src/lib/suivi';

const slots = [{ id: 'breakfast', name: 'Petit-déjeuner' }, { id: 'lunch', name: 'Déjeuner' }, { id: 'snack', name: 'Collation' }, { id: 'dinner', name: 'Dîner' }] as any[];
const at = (h: number) => { const d = new Date(); d.setHours(h, 0, 0, 0); return d; };
const plan = (h: number, meals: string[], eaten: number) => dayPlan({
  now: at(h), slots, todays: meals.map((meal) => ({ meal, kcal: 0, protein: 0, carbs: 0, fat: 0 })) as any, target: { kcal: 3200, protein: 150 }, eaten: { kcal: eaten, protein: 0 },
  programs: [], sessions: [], rec: { muscles: [] } as any, profile: { weightKg: 73 } as any, weekCount: 0,
});
const kcal = (p: ReturnType<typeof plan>, id: string) => parseInt(p.steps.find((s) => s.slotId === id)?.right ?? '0', 10) || 0;

describe('plan du jour', () => {
  it('répartit toute la cible le matin', () => {
    const p = plan(7, [], 0);
    expect(slots.reduce((a, s) => a + kcal(p, s.id), 0)).toBeGreaterThan(3150);
    expect(kcal(p, 'snack')).toBeLessThan(450);
  });
  it('ne propose jamais une collation énorme, et le dit', () => {
    const p = plan(15, ['breakfast', 'lunch'], 500);
    expect(kcal(p, 'snack')).toBeLessThanOrEqual(520);
    expect(kcal(p, 'dinner')).toBeLessThanOrEqual(1300);
    expect(p.why).toContain('inutile de tout rattraper');
  });
  it('un repas oublié ne reçoit plus de calories', () => {
    expect(plan(19, ['lunch'], 1000).steps.find((s) => s.slotId === 'breakfast')).toMatchObject({ right: 'Noter', late: true });
  });
});

it('récupération : pas d\'heure en pleine nuit', () => {
  const now = new Date(2026, 11, 23, 20).getTime();
  expect(etaText(6, now)).toBe('Prêt demain matin');
  expect(etaText(1, now)).toBe('Prêt ce soir');
  expect(etaText(46, now)).toBe('Prêt vendredi soir');
});

it('conseil de calories réaliste', () => {
  expect(gapTip(2900, 3200)).toContain('collation de 300 kcal');
  expect(gapTip(2500, 3200)).toContain('chacun de tes 3 repas');
  expect(gapTip(1700, 3200)).not.toContain('1500');
});

it('« bonne semaine » exige des calories correctes', () => {
  const parts = (got: number) => [{ label: 'Calories', got, max: 25 }];
  expect(weekLook({ total: 65, parts: parts(0) }).label).toBe('Calories à revoir');
  expect(weekLook({ total: 65, parts: parts(20) }).label).toBe('Bonne semaine');
});

it('+0,3 kg par semaine pour 0,5 visé est « un peu lent »', () => {
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
  const w = [28, 21, 14, 7, 0].map((n, i) => ({ date: day(n), weightKg: 73 + i * 0.3 })) as any;
  expect(goalInfo({ weightKg: 74, targetKg: 85, gainKgPerWeek: 0.5 } as any, w).onTrack).toBe('slow');
});

it('pas de riz proposé au petit-déjeuner', () => {
  const m = (name: string, meal: string, date: string) => ({ id: name + date, name, meal, date, grams: 100, kcal: 100, protein: 1, carbs: 1, fat: 1 });
  const meals = ['2026-12-20', '2026-12-21'].flatMap((d) => [m('Riz', 'lunch', d), m('Flocons', 'breakfast', d), m('Skyr', 'snack', d)]) as any;
  expect(habitsFor(meals, 'breakfast').map((h) => h.name)).toEqual(['Flocons', 'Skyr']);
});
