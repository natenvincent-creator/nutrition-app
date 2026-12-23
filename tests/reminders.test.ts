import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/foodIcons', () => ({ foodCategory: (n: string) => (/lait|whey/i.test(n) ? 'lait' : /banane|skyr|pomme|yaourt/i.test(n) ? 'banane' : 'plat') }));
import { isOn, learnedMinute, planReminders, RemindInput, timeOf } from '../src/lib/reminders';
import { DEFAULT_SETTINGS } from '../src/types';

const slots = [{ id: 'breakfast', name: 'Petit-déjeuner' }, { id: 'lunch', name: 'Déjeuner' }, { id: 'snack', name: 'Collation' }, { id: 'dinner', name: 'Dîner' }];
const at = (day: string, h: number, m = 0) => new Date(`${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`);
let k = 0;
const meal = (day: string, slot: string, name: string, h: number, m = 0, kcal = 400) => ({ id: `x${k++}` + at(day, h, m).getTime().toString(36), date: day, meal: slot, name, grams: 100, kcal, protein: 26, carbs: 40, fat: 8 });
const lunches = ['2026-12-20', '2026-12-21', '2026-12-22'].flatMap((d, i) => [meal(d, 'lunch', 'Poulet', 12, 35 + i * 5), meal(d, 'lunch', 'Riz', 12, 50)]);
const profile: any = { age: 18, sex: 'male', weightKg: 73, heightCm: 184, targetKg: 85, activity: 1.5, gainKgPerWeek: 0.5 };
const day = '2026-12-23';
const input = (o: Partial<RemindInput> = {}): RemindInput => ({ now: at(day, 9), meals: lunches, slots, sessions: [], programs: [], profile, burned: 0, settings: { ...DEFAULT_SETTINGS }, ...o });
const of = (r: ReturnType<typeof planReminders>, d = day) => r.filter((x) => x.data.date === d).map((x) => x.key);

describe('rappels', () => {
  it('apprend l\'heure des repas, ignore les saisies faites un autre jour', () => {
    expect(learnedMinute(lunches, 'lunch', day)).toBe(760);
    expect(timeOf('lunch', input(), day).minute).toBe(770);
    expect(learnedMinute(lunches.map((m) => ({ ...m, date: '2026-12-19' })), 'lunch', day)).toBeNull();
    expect(timeOf('dinner', input(), day)).toMatchObject({ minute: 1230, from: 'default' });
  });
  it('propose le repas habituel et prépare les jours suivants', () => {
    const r = planReminders(input());
    const l = r.find((x) => x.key === 'lunch')!;
    expect(l.title).toBe('Ton déjeuner habituel ?'); expect(l.data.entries).toHaveLength(2); expect(l.data.entries![0]).not.toHaveProperty('id');
    expect(of(r, '2026-12-26')).toEqual(['lunch', 'dinner']);
    expect(new Set(r.map((x) => x.id)).size).toBe(r.length);
  });
  it('se tait quand le repas est noté ou l\'heure passée', () => {
    expect(of(planReminders(input({ meals: [...lunches, meal(day, 'lunch', 'Pâtes', 12)], now: at(day, 12, 5) })))).not.toContain('lunch');
    expect(of(planReminders(input({ now: at(day, 14) })))).toEqual(['dinner']);
  });
  it('calcule un en-cas quand on est loin de la cible, à noter dans la collation', () => {
    const r = planReminders(input({ meals: [...lunches, meal(day, 'lunch', 'Pâtes', 12)], now: at(day, 13) }));
    const g = r.find((x) => x.key === 'gap')!;
    expect(g.at.getHours()).toBe(17); expect(g.data.entries!.every((e) => e.meal === 'snack')).toBe(true);
    const night = planReminders(input({ meals: [...lunches, meal(day, 'lunch', 'Pâtes', 12), meal(day, 'dinner', 'Riz', 20)], now: at(day, 20, 30) }));
    expect(night.find((x) => x.key === 'gap')!.at.getHours()).toBe(21);
  });
  it('respecte le maximum du jour, rappels déjà partis compris', () => {
    const meals = [...lunches, meal(day, 'breakfast', 'Œufs', 8)];
    for (const [mode, max] of [['calm', 2], ['tap', 3], ['guide', 5]] as const) expect(of(planReminders(input({ meals, now: at(day, 7), settings: { ...DEFAULT_SETTINGS, remind: { mode } } }))).length).toBeLessThanOrEqual(max);
    expect(of(planReminders(input({ meals, now: at(day, 18), sent: { date: day, keys: ['lunch', 'gap'] } })))).toEqual(['dinner']);
    expect(of(planReminders(input({ meals, now: at(day, 18), sent: { date: day, keys: ['lunch', 'gap', 'pre'] } })))).toEqual([]);
  });
  it('mode discret : du texte, sans repas prêt à noter', () => {
    expect(planReminders(input({ settings: { ...DEFAULT_SETTINGS, remind: { mode: 'calm' } } })).every((x) => !x.data.entries)).toBe(true);
  });
  it('reprend les anciens interrupteurs, puis les nouveaux', () => {
    const old = { ...DEFAULT_SETTINGS, notifications: { ...DEFAULT_SETTINGS.notifications, missedMeal: false } };
    expect(isOn('lunch', old)).toBe(false); expect(isOn('lunch', { ...old, remind: { off: ['dinner'] } })).toBe(true);
    expect(planReminders(input({ settings: old }))).toEqual([]);
  });
  it('en perte de poids, ne pousse pas à finir ses calories', () => {
    const loss = { ...profile, weightKg: 85, targetKg: 78, gainKgPerWeek: -0.5 };
    const g = planReminders(input({ profile: loss, meals: [...lunches, meal(day, 'lunch', 'Pâtes', 12)], now: at(day, 13) })).find((x) => x.key === 'gap')!;
    expect(g.body).toBe('Garde un vrai dîner, avec des protéines.'); expect(g.data.entries).toBeUndefined();
    const full = (kcal: number, protein: number) => of(planReminders(input({ profile: loss, meals: [...lunches, { ...meal(day, 'dinner', 'Poulet', 20), kcal, protein }], now: at(day, 20, 30) })));
    expect(full(1900, 180)).not.toContain('gap'); expect(full(1000, 60)).toContain('gap');
  });
});
