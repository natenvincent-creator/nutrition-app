import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/foodIcons', () => ({ foodCategory: (n: string) => (/yaourt|skyr/i.test(n) ? 'yaourt' : 'defaut') }));
import { discoveries } from '../src/lib/discoveries';
import { dayShift } from '../src/lib/progress';
import { MealEntry, Session } from '../src/types';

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
import { trajectories, versus } from '../src/lib/versus';
describe('versus', () => {
  const ex = (kg: number, reps = 8) => [{ exerciseId: 'bench', name: 'Développé couché', sets: [{ weightKg: kg, reps }, { weightKg: kg, reps }] }];
  const s = (date: string, kg: number): Session => ({ id: date, date, title: 'Pecs', minutes: 50, kcal: 300, exercises: ex(kg) }) as Session;
  it('compare à la séance d\'il y a 4 semaines', () => {
    const v = versus([s('2026-11-24', 80)], { title: 'Pecs', date: '2026-12-22', exercises: ex(82.5) })!;
    expect(v.wins).toBe(1); expect(v.rounds[0].delta).toBe('+2,5 kg'); expect(v.pct).toBe(3);
  });
  it('rien si la séance est trop récente', () => expect(versus([s('2026-12-15', 80)], { title: 'Pecs', date: '2026-12-22', exercises: ex(82.5) })).toBeNull());
  it('trajectoire avec au moins 3 points', () => {
    const t = trajectories([s('2026-10-20', 70), s('2026-11-10', 75), s('2026-11-24', 80)], { date: '2026-12-22', exercises: ex(82.5) });
    expect(t[0].pts.length).toBe(4); expect(t[0].delta).toBeGreaterThan(0);
  });
});
import { smartSwap } from '../src/lib/swap';
describe('swap', () => {
  const f = (id: string, name: string, kcal: number, protein: number) => ({ id, name, kcal, protein, carbs: 10, fat: 2, per100g: true, source: 'ciqual' }) as any;
  it('propose le laitage plus protéiné à calories égales', () => {
    const r = smartSwap(f('a', 'Yaourt aux fruits', 96, 3.2), 125, [f('b', 'Skyr nature', 63, 11), f('c', 'Yaourt sucré', 100, 3)]);
    expect(r?.food.id).toBe('b'); expect(r!.dProtein).toBeGreaterThan(4);
  });
  it('rien si le gain est faible', () => expect(smartSwap(f('a', 'Skyr nature', 63, 11), 150, [f('c', 'Yaourt nature', 60, 4)])).toBeNull());
});
import { PRICES, costFor20g } from '../src/data/proteinPrices';
describe('prix des protéines', () => {
  it('les œufs coûtent moins que la whey pour 20 g', () => {
    const c = (id: string) => costFor20g(PRICES.find((p) => p.id === id)!);
    expect(c('oeufs')).toBeLessThan(c('whey')); expect(c('whey')).toBeCloseTo(0.8, 1); expect(c('oeufs')).toBeCloseTo(0.79, 1);
  });
});
describe('swap exotiques', () => {
  const g = (id: string, name: string, kcal: number, protein: number) => ({ id, name, kcal, protein, carbs: 1, fat: 2, per100g: true, source: 'ciqual' }) as any;
  it('ne propose jamais des œufs de cabillaud pour des œufs', () => {
    expect(smartSwap(g('a', 'Œufs', 140, 12), 100, [g('b', 'Oeufs de cabillaud fumés', 140, 30)])).toBeNull();
  });
});
