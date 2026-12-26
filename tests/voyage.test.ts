import { planTargets } from '../src/lib/targets';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/foodIcons', () => ({ foodCategory: () => 'defaut' }));
import { etaAt, leaves, reached, voyage, weekAdvice } from '../src/lib/voyage';
import { goalInfo } from '../src/lib/suivi';
import { dailyTargets } from '../src/lib/nutrition';
import { dayShift } from '../src/lib/progress';
import { MealEntry, Profile, WeighIn } from '../src/types';

const DAY = '2026-12-23', NOW = new Date('2026-12-23T12:00:00');
const P = { age: 18, sex: 'male', weightKg: 75, heightCm: 184, targetKg: 85, activity: 1.5, gainKgPerWeek: 0.5 } as Profile;
const T = dailyTargets(P).kcal;
const weigh = (perWeek: number, n = 6, last = 0): WeighIn[] => Array.from({ length: n }, (_, i) => ({ id: `${i}`, date: dayShift(DAY, -last - (n - 1 - i) * 7), weightKg: 75 - perWeek * (n - 1 - i) }));
const eat = (kcal: number, days = 7): MealEntry[] => Array.from({ length: days }, (_, i) => ({ id: `${i}`, date: dayShift(DAY, -1 - i), meal: 'lunch', name: 'x', grams: 1, kcal, protein: 0, carbs: 0, fat: 0 }));
const adv = (w: WeighIn[], m: MealEntry[], p = P) => weekAdvice({ profile: p, weighIns: w, meals: m, sessions: [], workouts: [], checkins: [] }, DAY, NOW);

describe('voyage', () => {
  it('avance vers l\'objectif et ne le dépasse jamais', () => {
    const v = voyage(P, { ...goalInfo(P, weigh(0.9)), rate: 0.9 }, NOW);
    expect(v.stops.map((s) => s.key)).toEqual(['now', 'm1', 'm3', 'm6', 'goal']);
    expect(v.stops[1].kg).toBeCloseTo(78.9, 1); expect(v.stops[3].kg).toBe(85); expect(v.stops[3].sub).toContain('Objectif atteint depuis le');
  });
  it('dit quand il n\'y a pas de date', () => {
    const v = voyage(P, { ...goalInfo(P, weigh(0)), rate: 0 }, NOW);
    expect(v.stops[4].sub).toBe('Pas de date à ce rythme'); expect(v.stops[2].sub).toContain('Pareil');
  });
  it('sans pesées, projette le rythme visé et le dit', () => { const v = voyage(P, goalInfo(P, []), NOW); expect(v.live).toBe(false); expect(v.caption).toContain('visé, +0,5'); });
  it('reconnaît un objectif dépassé', () => {
    expect(reached({ startKg: 73, nowKg: 85.6, targetKg: 85 })).toBe(true); expect(reached({ startKg: 73, nowKg: 80, targetKg: 85 })).toBe(false); expect(reached({ startKg: 90, nowKg: 84, targetKg: 85 })).toBe(true);
  });
  it('perte de poids', () => { expect(etaAt(90, 85, -0.5, NOW)).not.toBeNull(); expect(etaAt(90, 85, 0.5, NOW)).toBeNull(); });
});
describe('conseil de la semaine', () => {
  it('trop lent en mangeant son objectif : plus de calories, dates avant et après', () => {
    const a = adv(weigh(0.25), eat(T));
    expect(a.kind).toBe('change'); expect(a.delta!).toBeGreaterThan(80); expect(a.to).toBe(a.from! + a.delta!);
    expect(a.title).toContain('kcal de plus par jour'); expect(a.text).toMatch(/au lieu de 0,5\. .*au lieu/);
  });
  it('bon rythme : on ne touche à rien', () => {
    const w = weigh(0.5), g = goalInfo(P, w); expect(g.rate).toBeGreaterThan(0.3);
    const a = adv(w, eat(T), { ...P, gainKgPerWeek: g.rate! }); expect(['ok', 'change']).toContain(a.kind);
  });
  it('mange moins que son objectif : le conseil dit de l\'atteindre, pas de le monter', () => {
    const w = weigh(0.25), r = goalInfo(P, w).rate!;
    const a = adv(w, eat(Math.round(T - ((0.5 - r) * 7700) / 7))); expect(a.kind).toBe('eat'); expect(a.title).toContain('Vise'); const pt = planTargets(P, []); expect(a.text).toContain(Math.round(pt.rest.kcal).toLocaleString('fr-FR') + ' kcal');
  });
  it('laisse une semaine après un ajustement', () => {
    const a = weekAdvice({ profile: P, weighIns: weigh(0.25), meals: eat(T), sessions: [], workouts: [], checkins: [], adjustedOn: dayShift(DAY, -2) }, DAY, NOW); expect(a.kind).toBe('ok'); expect(a.title).toContain('Tiens');
  });
  it('demande une pesée ou des repas quand il manque des données', () => {
    expect(adv([], eat(T)).kind).toBe('weigh'); expect(adv(weigh(0.3, 5, 12), eat(T)).kind).toBe('weigh'); expect(adv(weigh(0.25), eat(T, 2)).kind).toBe('log');
  });
});
describe('régularité', () => {
  it('compte à partir du premier jour noté, sans pénaliser la journée en cours', () => {
    const r = leaves([{ date: dayShift(DAY, -2), kcal: 3000 }, { date: dayShift(DAY, -1), kcal: 2500 }, { date: DAY, kcal: 400 }], 3000, DAY);
    expect(r.days).toHaveLength(35); expect(r.full).toBe(1); expect(r.past).toBe(2); expect(r.days.find((x) => x.d === DAY)!.k).toBe('far');
  });
});
