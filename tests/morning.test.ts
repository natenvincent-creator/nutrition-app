import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
vi.mock('../src/foodIcons', () => ({ foodCategory: () => 'plat' }));
import { DayInput, planFor } from '../src/lib/dayEdits';
import { applyBrief, morningBrief, proteinCatchUp, trimSets, undoBrief } from '../src/lib/morning';
import { todayPrograms } from '../src/lib/pain';
import { CheckIn, DEFAULT_SETTINGS } from '../src/types';

const D = '2026-12-24', Y = '2026-12-23';
beforeAll(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${D}T07:05:00`)); });
afterAll(() => { vi.useRealTimers(); });
const ex = (id: string, name: string, sets = 3) => ({ exerciseId: id, name, sets, reps: 10, restSec: 120 });
const push = { id: 'p1', name: 'Push', exercises: [ex('bench', 'Développé couché', 4), ex('ohp', 'Développé militaire'), ex('dips', 'Dips'), ex('lat-raise', 'Élévations latérales'), ex('tri-ext', 'Extension triceps', 2)] };
const meal = (date: string, slot: string, kcal: number, protein: number) => ({ id: date + slot, date, meal: slot, name: 'Riz et poulet', grams: 300, kcal, protein, carbs: 60, fat: 10 });
const nights = (last: [number, number] | null): CheckIn[] => [...['2026-12-20', '2026-12-21', '2026-12-22', Y].map((date) => ({ id: date, date, bed: 1410, wake: 420 })), ...(last ? [{ id: D, date: D, bed: last[0], wake: last[1] }] : [])] as CheckIn[];
const input = (o: Partial<DayInput> = {}): DayInput => ({
  now: new Date(), waterMl: 0, lastKg: 75, workouts: [], sessions: [], programs: [push], rec: { muscles: [], factors: [] } as any,
  profile: { age: 18, sex: 'male', weightKg: 75, heightCm: 184, targetKg: 85, activity: 1.4, gainKgPerWeek: 0.5, about: { sessionsPerWeek: 4 } },
  slots: [{ id: 'breakfast', name: 'Petit-déjeuner' }, { id: 'lunch', name: 'Déjeuner' }, { id: 'snack', name: 'Collation' }, { id: 'dinner', name: 'Dîner' }],
  meals: [meal(Y, 'breakfast', 700, 22), meal(Y, 'lunch', 1100, 41), meal(Y, 'dinner', 1200, 57)], settings: DEFAULT_SETTINGS, ...o } as DayInput);
const node = (b: ReturnType<typeof morningBrief>, k: string) => b.nodes.find((n) => n.key === k)!;

describe('point du matin', () => {
  it('nuit courte : mêmes exercices, une série en moins sur trois, séance type intacte', () => {
    const o = input(), b = morningBrief(o, nights([80, 420]));
    expect(node(b, 'night').value).toBe('5 h 40'); expect(node(b, 'session')).toMatchObject({ value: '12 séries', unit: 'au lieu de 15', change: 'trim' });
    expect(b.trim!.exercises!.map((e) => e.sets)).toEqual([4, 2, 2, 2, 2]); expect(push.exercises.map((e) => e.sets)).toEqual([4, 3, 3, 3, 2]);
    const e = applyBrief(b, []); expect(todayPrograms([push], { dayEdits: e }, [])[0].exercises).toHaveLength(5);
    // une fois appliqué, le point ne retire pas de séries une deuxième fois
    const again = morningBrief(input({ settings: { ...DEFAULT_SETTINGS, dayEdits: e } }), nights([80, 420])); expect(again.trim).toBeUndefined(); expect(again.boost).toBeUndefined(); expect(node(again, 'session').value).toBe('12 séries');
  });
  it('6 h pile compte comme une nuit courte, 7 h non', () => { expect(morningBrief(input(), nights([60, 420])).trim).toBeTruthy(); expect(morningBrief(input(), nights([0, 420])).trim).toBeUndefined(); });
  it('nuit non notée : dit qu\'elle manque et ne change pas la séance', () => { const b = morningBrief(input(), nights(null)); expect(b.trim).toBeUndefined(); expect(node(b, 'night').go?.page).toBe('ProgSommeil'); });
  it('protéines d\'hier : une partie avancée sur le prochain repas, total du jour inchangé', () => {
    const o = input(), b = morningBrief(o, nights([1380, 420])), before = planFor(o).plan.steps, e = applyBrief(b, []), after = planFor(o, e).plan.steps;
    const g = (s: any[], id: string) => s.find((x) => x.slotId === id).goal.protein, total = (s: any[]) => ['breakfast', 'lunch', 'snack', 'dinner'].reduce((a, id) => a + g(s, id), 0);
    expect(b.boost!.protein).toBeGreaterThan(g(before, 'breakfast')); expect(b.boost!.protein).toBeLessThanOrEqual(45); expect(g(after, 'breakfast')).toBe(b.boost!.protein); expect(g(after, 'dinner')).toBeLessThan(g(before, 'dinner')); expect(Math.abs(total(after) - total(before))).toBeLessThanOrEqual(3);
  });
  it('hier mal noté : aucun conseil tiré de rien', () => { const b = morningBrief(input({ meals: [meal(Y, 'lunch', 500, 20)] }), nights([1380, 420])); expect(b.boost).toBeUndefined(); expect(node(b, 'food').why).toContain('pas assez notée'); expect(proteinCatchUp({ eaten: { kcal: 3000, protein: 140 }, meals: 3, target: { kcal: 3200, protein: 150 } }).extra).toBe(0); });
  it('chaque changement peut être refusé, et le reste de la journée est gardé', () => {
    const o = input({ settings: { ...DEFAULT_SETTINGS, dayEdits: { date: D, hour: 19 } } }), b = morningBrief(o, nights([80, 420]));
    expect(applyBrief(b, ['trim', 'boost'], o.settings.dayEdits)).toEqual({ date: D, hour: 19 }); expect(applyBrief(b, ['trim'], o.settings.dayEdits)).toMatchObject({ hour: 19, boost: b.boost }); expect(applyBrief(b, [], o.settings.dayEdits)).toMatchObject({ hour: 19, programId: 'p1' });
    expect(applyBrief(b, ['trim', 'boost'], { date: Y, skip: true })).toBeUndefined();
  });
  it('annuler retire le point du matin, pas ce qui a été changé depuis', () => {
    const was = { date: D, hour: 19 }, o = input({ settings: { ...DEFAULT_SETTINGS, dayEdits: was } }), brief = morningBrief(o, nights([80, 420])), e = applyBrief(brief, [], was)!, m = { date: D, brief, off: [], was };
    expect(undoBrief(m, e)).toEqual(was); const b0 = morningBrief(input(), nights([80, 420])); expect(undoBrief({ date: D, brief: b0, off: [] }, applyBrief(b0, []))).toBeUndefined();
    expect(undoBrief(m, { ...e, hour: 20, out: 'dinner' })).toEqual({ date: D, hour: 20, out: 'dinner' });
    const mine = [ex('squat', 'Squat')]; expect(undoBrief(m, { ...e, programId: 'p2', exercises: mine })).toMatchObject({ programId: 'p2', exercises: mine });
  });
  it('coucher : heures affichées cohérentes', () => { const n = node(morningBrief(input(), nights([80, 420])), 'bed'); expect(n.value).toMatch(/^\d\d h \d\d$/); expect(n.text).toContain('07 h 00'); expect(node(morningBrief(input(), []), 'bed').change).toBeUndefined(); });
  it('sans séance ni repas notés : pas d\'erreur', () => { const b = morningBrief(input({ programs: [], meals: [] }), []); expect(b.nodes).toHaveLength(4); expect(node(b, 'session').go?.page).toBe('SportComplet'); });
  it('n\'enlève rien pendant une semaine allégée, ni sous deux séries, ni sur un superset', () => {
    expect(trimSets([{ ...ex('bench', 'A', 4), deload: 0.85 }]).names).toEqual([]); expect(trimSets([ex('bench', 'A', 2)]).names).toEqual([]); expect(trimSets([{ ...ex('bench', 'A', 4), superset: 's' }]).names).toEqual([]);
  });
});
