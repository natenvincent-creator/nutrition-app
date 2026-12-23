import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
vi.mock('../src/services/vision', () => ({ claudeText: vi.fn(), claudeJson: vi.fn(), resolveFood: vi.fn() }));
vi.mock('../src/foodIcons', () => ({ foodCategory: () => 'plat' }));
import { DayInput, planFor, propose, quickAsks, shorten } from '../src/lib/dayEdits';
import { todayPrograms } from '../src/lib/pain';
import { readReply, toActs } from '../src/services/olosActs';
import { estMinutes } from '../src/sport/live';
import { DEFAULT_SETTINGS } from '../src/types';

const D = '2026-12-23', Y = '2026-12-22';
beforeAll(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${D}T15:20:00`)); });
afterAll(() => { vi.useRealTimers(); });
const ex = (id: string, name: string, sets = 3) => ({ exerciseId: id, name, sets, reps: 10, restSec: 120 });
const pull = { id: 'p1', name: 'Pull', exercises: [ex('deadlift', 'Soulevé de terre', 4), ex('pullup', 'Tractions', 4), ex('row', 'Rowing barre'), ex('facepull', 'Face pull'), ex('curl', 'Curl barre')] };
const meal = (date: string, slot: string, kcal: number, protein: number, name = 'Riz et poulet') => ({ id: date + slot, date, meal: slot, name, grams: 300, kcal, protein, carbs: 60, fat: 10 });
const input = (o: Partial<DayInput> = {}): DayInput => ({
  now: new Date(), waterMl: 1000, lastKg: 75, workouts: [], sessions: [], programs: [pull], rec: { muscles: [] } as any,
  profile: { age: 18, sex: 'male', weightKg: 75, heightCm: 184, targetKg: 85, activity: 1.4, gainKgPerWeek: 0.5, about: { sessionsPerWeek: 4 } },
  slots: [{ id: 'breakfast', name: 'Petit-déjeuner' }, { id: 'lunch', name: 'Déjeuner' }, { id: 'snack', name: 'Collation' }, { id: 'dinner', name: 'Dîner' }],
  meals: [meal(D, 'breakfast', 765, 16), meal(D, 'lunch', 803, 52), meal(Y, 'snack', 211, 8, 'Amandes'), meal(Y, 'dinner', 900, 50)], settings: DEFAULT_SETTINGS, ...o });
const row = (p: { rows: any[] }, key: string) => p.rows.find((r) => r.key === key);

describe('Olos agit sur la journée', () => {
  it('raccourcit la séance sans toucher à la séance type', () => {
    const o = input(), was = estMinutes(pull.exercises), p = propose(o, [{ type: 'shorten', minutes: 35 }]);
    expect(p.ok).toBe(true); expect(estMinutes(p.edits!.exercises!)).toBeLessThanOrEqual(35);
    expect(p.edits!.exercises![0].exerciseId).toBe('deadlift'); expect(pull.exercises).toHaveLength(5); expect(estMinutes(pull.exercises)).toBe(was);
    expect(row(p, 'session')).toMatchObject({ changed: true, old: `${was} min` }); expect(row(p, 'm-breakfast').changed).toBe(false);
    expect(todayPrograms([pull], { dayEdits: p.edits }, [])[0].exercises).toEqual(p.edits!.exercises);
    expect(todayPrograms([pull], { dayEdits: { ...p.edits!, date: Y } }, [])[0]).toBe(pull);
  });
  it('ne prétend pas raccourcir une séance déjà courte', () => { const p = propose(input(), [{ type: 'shorten', minutes: 90 }]); expect(p.ok).toBe(false); expect(p.why[0]).toContain('rien à enlever'); });
  it('raccourcir garde toujours au moins un exercice', () => { expect(shorten(pull.exercises, 1).length).toBeGreaterThan(0); });
  it('restaurant : marge gardée, protéines avancées', () => {
    const o = input(), before = planFor(o).plan.steps, p = propose(o, [{ type: 'out', slot: 'dinner' }]), after = planFor(o, p.edits).plan.steps, g = (s: any[], id: string) => s.find((x) => x.slotId === id).goal;
    expect(g(after, 'dinner').kcal).toBeGreaterThanOrEqual(g(before, 'dinner').kcal); expect(g(after, 'snack').protein).toBeGreaterThan(g(before, 'snack').protein);
    expect(row(p, 'm-dinner').title).toBe('Dîner au restaurant');
  });
  it('restaurant pour un repas déjà noté : refusé', () => { expect(propose(input(), [{ type: 'out', slot: 'lunch' }]).ok).toBe(false); });
  it('remet un repas d\'hier à la date du jour', () => {
    const p = propose(input(), [{ type: 'copy', slot: 'snack', from: Y }]);
    expect(p.add).toHaveLength(1); expect(p.add[0]).toMatchObject({ date: D, meal: 'snack', kcal: 211 }); expect(p.add[0]).not.toHaveProperty('id');
    expect(row(p, 'm-snack')).toMatchObject({ changed: true, val: '211 kcal' }); expect(p.edits).toBeUndefined();
  });
  it('sans séance : objectif d\'un jour de repos, ligne barrée', () => {
    const o = input(), p = propose(o, [{ type: 'skip' }]);
    expect(planFor(o, p.edits).target.kcal).toBeLessThan(planFor(o).target.kcal); expect(row(p, 'session')).toMatchObject({ off: true, changed: true });
    expect(p.rows.map((r) => r.key)).not.toContain('pre');
    const back = propose({ ...o, settings: { ...DEFAULT_SETTINGS, dayEdits: p.edits } }, [{ type: 'hour', hour: 19 }]);
    expect(row(back, 'session')).toMatchObject({ time: '19 h' }); expect(row(back, 'session').off).toBeFalsy();
  });
  it('déplace la séance et ses repas', () => { const p = propose(input(), [{ type: 'hour', hour: 20 }]); expect(row(p, 'session').time).toBe('20 h'); expect(row(p, 'pre').time).toBe('18 h 30'); });
  it('plusieurs demandes ensemble', () => { const p = propose(input(), [{ type: 'shorten', minutes: 35 }, { type: 'hour', hour: 19 }, { type: 'water', ml: 500 }]); expect(p.edits).toMatchObject({ hour: 19 }); expect(p.edits!.exercises).toBeTruthy(); expect(p.water).toBe(500); expect(p.extras).toHaveLength(1); });
  it('séance déjà faite : rien à changer', () => { const s = { id: 's', date: D, title: 'Pull', minutes: 50, kcal: 300, exercises: [] }; expect(propose(input({ sessions: [s] }), [{ type: 'shorten', minutes: 30 }]).ok).toBe(false); });
  it('les demandes rapides suivent la journée', () => { const l = quickAsks(input()).map((x) => x.label); expect(l).toContain('Dîner au resto'); expect(l).toContain('Collation d\'hier'); expect(quickAsks(input({ programs: [] })).some((x) => /Séance/.test(x.label))).toBe(false); });
});

describe('réponse de l\'IA', () => {
  it('distingue action et question', () => {
    expect(readReply('Mange plus de riz.')).toEqual({ text: 'Mange plus de riz.' });
    expect(readReply('```json\n{"actions":[{"type":"skip"}]}\n```')).toEqual({ acts: [{ type: 'skip' }] });
    expect(readReply('{"actions":[{"type":}]}')).toHaveProperty('text');
  });
  it('ignore ce qui est inconnu ou impossible', async () => {
    const a = await toActs([{ type: 'delete' }, { type: 'out', slot: 'xx' }, { type: 'copy', slot: 'snack', from: '2099-01-01' }, { type: 'water', ml: 'abc' }, null, { type: 'shorten', minutes: '40' }], input());
    expect(a).toEqual([{ type: 'shorten', minutes: 40 }]);
  });
  it('aliments : fiches des bases, les introuvables sont signalés', async () => {
    const find = async (n: string) => (n === 'œuf' ? { id: 'o', name: 'Œuf', kcal: 140, protein: 12, carbs: 1, fat: 10, per100g: true as const, source: 'ciqual' as const } : null);
    const [a] = await toActs([{ type: 'add', slot: 'dinner', items: [{ name: 'œuf', grams: 120 }, { name: 'zzz', grams: 50 }] }], input(), find) as any[];
    expect(a.entries[0]).toMatchObject({ date: D, meal: 'dinner', grams: 120, kcal: 168 }); expect(a.missing).toEqual(['zzz']);
  });
});
