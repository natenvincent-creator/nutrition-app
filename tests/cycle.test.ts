import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/foodIcons', () => ({ foodCategory: () => 'plat' }));
import { WEEKS, causes, cycleAt, cyclePrograms, fixOf, forecast, liftOf, monday, newCycle, weekExercises, weekSets, withBoost } from '../src/lib/cycle';
import { lastPerf } from '../src/lib/training';
import { makeItem } from '../src/sport/live';
import { Program, Session } from '../src/types';

const D = '2026-12-23';
const E = (id: string, sets = 3) => ({ exerciseId: id, name: id, sets, reps: 8, weightKg: 60 });
const S = (date: string, id: string, kg: number, reps = 8, eased = false): Session => ({ id: date + id, date, title: 'Push', minutes: 60, kcal: 300, exercises: [{ exerciseId: id, name: id, sets: [1, 2, 3].map(() => ({ reps, weightKg: kg })), ...(eased ? { eased } : {}) }] });
const P: Program = { id: 'p', name: 'Push', exercises: [E('conc-curl'), E('bench'), E('squat'), E('row-bar')] };

describe('programme de six semaines', () => {
  it('semaines et enchaînement des cycles', () => {
    expect(monday('2026-12-27')).toBe('2026-12-21'); expect(monday('2026-12-21')).toBe('2026-12-21');
    const cy = newCycle(D);
    expect(cycleAt(cy, D)).toMatchObject({ week: 0, round: 1 }); expect(cycleAt(cy, '2027-01-31')).toMatchObject({ week: 5, round: 1 }); expect(cycleAt(cy, '2027-02-01')).toMatchObject({ week: 0, round: 2, start: '2027-02-01' });
  });
  it('les gros exercices gagnent les séries en premier, la semaine légère divise par deux', () => {
    expect(weekExercises(P.exercises, 0)).toBe(P.exercises);
    expect(weekExercises(P.exercises, 4).map((e) => e.sets)).toEqual([3, 4, 4, 4]);
    expect(weekExercises(P.exercises, 5).map((e) => [e.sets, e.deload])).toEqual(Array(4).fill([2, 0.85]));
    expect(WEEKS.map((_, i) => weekSets([P], i, 4))).toEqual([48, 48, 52, 56, 60, 32]);
  });
  it('sans programme démarré, seuls les déblocages changent la séance', () => {
    expect(cyclePrograms([P], {}, [], D)[0]).toBe(P);
    expect(cyclePrograms([P], { cycle: withBoost(undefined, 'bench', 60, D) }, [], D)[0].exercises.map((e) => [e.sets, e.startKg])).toEqual([[3, undefined], [4, 60], [3, undefined], [3, undefined]]);
  });
  it('une séance allégée ne fait pas baisser la suivante', () => {
    const ss = [S('2026-12-10', 'bench', 60, 7), S('2026-12-17', 'bench', 50, 8, true)];
    expect(makeItem(E('bench'), ss).sets[0].kg).toBe(60);
    const light = makeItem({ ...E('bench'), deload: 0.85 }, ss); expect(light.sets[0].kg).toBe(50); expect(light.eased).toBe(true);
    expect(makeItem({ ...E('bench'), lighter: 0.8, deload: 0.85 }, ss).sets[0].kg).toBe(47.5);
    expect(lastPerf(ss, 'bench')).toMatchObject({ kg: 60 });
  });
  it('repère un exercice bloqué, pas un exercice qui monte', () => {
    const flat = ['2026-11-25', '2026-12-02', '2026-12-09', '2026-12-16', '2026-12-21'].map((d) => S(d, 'bench', 62.5, 8));
    expect(liftOf(flat, 'bench', 'x', D)).toMatchObject({ state: 'stuck', kg: 62.5, weeks: 4 });
    const up = ['2026-11-25', '2026-12-02', '2026-12-09', '2026-12-16'].map((d, i) => S(d, 'bench', 60 + i * 2.5)); expect(liftOf(up, 'bench', 'x', D)).toMatchObject({ state: 'up', rate: 2.5 });
    expect(liftOf(up.slice(0, 2), 'bench', 'x', D)!.state).toBe('new');
    // arrêté depuis longtemps : pas « bloqué »
    expect(liftOf(flat.slice(0, 4).map((s, i) => ({ ...s, date: `2026-10-0${i * 2 + 1}` })), 'bench', 'x', D)!.state).not.toBe('stuck');
  });
  it('déblocage : charge baissée une fois, puis progression habituelle, puis tout redevient normal', () => {
    const cy = withBoost(newCycle('2026-12-07'), 'bench', 60, D), ses = [S('2026-12-21', 'bench', 62.5)];
    const now = cyclePrograms([P], { cycle: cy }, ses, D)[0].exercises[1];
    expect(now).toMatchObject({ startKg: 60, sets: 4 }); expect(makeItem(now, ses).sets.map((s) => s.kg)).toEqual([60, 60, 60, 60]);
    const after = [...ses, { ...S('2026-12-24', 'bench', 60), exercises: [{ exerciseId: 'bench', name: 'b', sets: [1, 2, 3, 4].map(() => ({ reps: 8, weightKg: 60 })) }] }];
    const next = cyclePrograms([P], { cycle: cy }, after, '2026-12-28')[0].exercises[1]; expect(next.startKg).toBeUndefined(); expect(makeItem(next, after).sets[0].kg).toBe(62.5);
    expect(P.exercises[1]).toMatchObject({ sets: 3 }); expect(cyclePrograms([P], { cycle: cy }, after, '2027-01-06')[0].exercises[1].sets).toBe(3 + (cycleAt(cy, '2027-01-06')!.week === 4 ? 1 : 0));
  });
  it('prévisions : la semaine légère baisse, un exercice bloqué ne monte pas tout seul', () => {
    const cy = newCycle(D), up = liftOf(['2026-11-25', '2026-12-02', '2026-12-09', '2026-12-16'].map((d, i) => S(d, 'bench', 60 + i * 2.5)), 'bench', 'x', D)!;
    const f = [0, 1, 2, 3, 4, 5].map((n) => forecast(up, cy, n, D)); expect(f.slice(0, 5)).toEqual([67.5, 70, 72.5, 75, 77.5]); expect(f[5]).toBeLessThan(f[4]);
    const st = { ...up, state: 'stuck' as const, rate: 0 }; expect(forecast(st, cy, 3, D)).toBe(67.5); expect(forecast(st, withBoost(cy, 'bench', 65, D), 3, D)).toBeGreaterThan(67.5);
  });
  it('causes : ce qui manque de données ne s\'affirme pas', () => {
    const profile: any = { age: 18, sex: 'male', weightKg: 75, heightCm: 184, targetKg: 85, activity: 1.5, gainKgPerWeek: 0.5 }, l = liftOf([S('2026-12-21', 'bench', 62.5)], 'bench', 'x', D)!;
    const none = causes(l, { sessions: [], checkins: [], meals: [], profile }, D); expect(none.map((x) => x.bad)).toEqual([null, null, true]);
    const bad = causes(l, { sessions: [], meals: [], profile, checkins: ['20', '21', '22'].map((d) => ({ id: d, date: `2026-12-${d}`, bed: 60, wake: 430 })) }, D); expect(bad[0]).toMatchObject({ bad: true, value: '6 h 10' });
    const eats = (rate: number) => causes(l, { sessions: [], checkins: [], profile: { ...profile, age: 25, gainKgPerWeek: rate }, meals: ['19', '20', '21'].map((d) => ({ id: d, date: `2026-12-${d}`, meal: 'lunch', name: 'x', grams: 1, kcal: 4000, protein: 1, carbs: 1, fat: 1 })) as any }, D)[1].sub;
    expect(eats(0.5)).toContain('pour progresser'); expect(eats(-0.5)).toContain('perte de poids');
    expect(fixOf(l, bad)).toMatchObject({ kg: 60, bed: true, eat: false });
  });
});
