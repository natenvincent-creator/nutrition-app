import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/foodIcons', () => ({ foodCategory: (n: string) => (/lait|whey/i.test(n) ? 'lait' : /banane|skyr|barre|pomme|fromage blanc|yaourt/i.test(n) ? 'banane' : 'plat') }));
import { clockText, focusNow, momentAt, olosLine, preSnack, spanText, usualSessionHour } from '../src/lib/moment';
import { candidates } from '../src/lib/gadgets';
import { DayPlan, PlanStep } from '../src/lib/plan';

const slots = [{ id: 'breakfast', name: 'Petit-déjeuner' }, { id: 'lunch', name: 'Déjeuner' }, { id: 'snack', name: 'Collation' }, { id: 'dinner', name: 'Dîner' }];
const AT: Record<string, number> = { breakfast: 8, lunch: 12.5, snack: 16, dinner: 20 };
const meal = (m: string, name: string, kcal: number, protein: number, carbs: number, date = 'J', grams = 100) => ({ id: `${date}${m}${name}`, date, meal: m, name, grams, kcal, protein, carbs, fat: 5 });
/** Plan simplifié : repas notés, séance à 18 h ou non. */
const planOf = (done: string[], o: { session?: number; sessionDone?: boolean; clock?: number } = {}): DayPlan => {
  const steps: PlanStep[] = slots.map((s) => ({ key: s.id, slotId: s.id, kind: 'meal', time: '', at: AT[s.id], title: s.name, sub: '', goal: { kcal: 800, protein: 40 }, done: done.includes(s.id), late: !done.includes(s.id) && (o.clock ?? 0) > AT[s.id] + 3 }));
  if (o.session) steps.push({ key: 'session', kind: 'session', time: '', at: o.session, title: 'Push', sub: '5 exercices, environ 45 min', done: false });
  return { steps: steps.sort((a, b) => a.at - b.at), trainingDay: !!o.session, sessionDone: !!o.sessionDone, restPct: 0.96, why: '', estKcal: 330, program: o.session ? ({ name: 'Push' } as any) : undefined };
};
const input = (clock: number, done: string[], left: { kcal: number; protein: number }, o: any = {}) => {
  const history = ['A', 'B', 'C'].flatMap((d) => [meal('breakfast', 'Flocons', 300, 10, 48, d), meal('breakfast', 'Banane', 107, 1, 24, d), meal('dinner', 'Skyr', 95, 16, 6, d)]);
  const todays = done.map((d) => meal(d, 'Repas', 700, 35, d === 'snack' ? 80 : 60)), meals = [...history, ...todays];
  const slotNow = clock < 10 ? 'breakfast' : clock < 15 ? 'lunch' : clock < 18 ? 'snack' : 'dinner';
  return { clock, plan: planOf(done, { ...o, clock }), slots, meals, day: 'J', todays, weightKg: 75, left, cands: candidates(meals, slotNow), slotNow };
};

describe('la chose à faire maintenant', () => {
  it('matin : le petit-déjeuner habituel', () => {
    const f = focusNow(input(7.6, [], { kcal: 3500, protein: 150 }));
    expect(f).toMatchObject({ kind: 'meal', eyebrow: 'Maintenant', title: 'Petit-déjeuner', slotId: 'breakfast' });
    expect(f.sub).toContain('800 kcal'); expect(f.items[0].entries).toHaveLength(2); expect(f.items[0].entries[0]).not.toHaveProperty('id');
  });
  it('entre deux repas : annonce le prochain avec son heure', () => {
    expect(focusNow(input(10.5, ['breakfast'], { kcal: 2800, protein: 120 }))).toMatchObject({ title: 'Déjeuner', eyebrow: 'À 12 h 30' });
  });
  it('avant la séance : des glucides, puis la séance une fois mangé', () => {
    const pre = focusNow(input(16.5, ['breakfast', 'lunch'], { kcal: 1800, protein: 70 }, { session: 18 }));
    expect(pre.kind).toBe('pre'); expect(pre.slotId).toBe('snack'); expect(pre.sub).toContain('18 h');
    expect(focusNow(input(16.5, ['breakfast', 'lunch', 'snack'], { kcal: 1100, protein: 40 }, { session: 18 })).kind).toBe('session');
    expect(focusNow(input(17.8, ['breakfast', 'lunch'], { kcal: 1800, protein: 70 }, { session: 18 })).kind).toBe('session');
  });
  it('soir : complète les protéines sans dépasser les calories', () => {
    const f = focusNow(input(21.2, ['breakfast', 'lunch', 'snack', 'dinner'], { kcal: 640, protein: 38 }));
    expect(f).toMatchObject({ kind: 'rescue', title: 'Sauve ma journée', slotId: 'dinner' });
    const kcal = f.items.flatMap((x) => x.entries).reduce((a, e) => a + e.kcal, 0);
    expect(kcal).toBeLessThanOrEqual(640); expect(kcal).toBeGreaterThan(350); expect(f.items.length).toBeLessThanOrEqual(3);
  });
  it('objectif atteint : rien à faire', () => {
    expect(focusNow(input(21.5, ['breakfast', 'lunch', 'snack', 'dinner'], { kcal: 20, protein: 0 })).kind).toBe('done');
  });
  it('dîner pas encore noté à 20 h : le dîner passe avant le rattrapage', () => {
    expect(focusNow(input(20.2, ['breakfast', 'lunch'], { kcal: 1500, protein: 70 })).title).toBe('Dîner');
  });
  it('journée vide le soir : reste utilisable', () => {
    for (let h = 0; h < 24; h += 0.5) { const f = focusNow(input(h, [], { kcal: 3500, protein: 150 })); expect(f.title.length).toBeGreaterThan(2); }
  });
});

it('en-cas d’avant séance : adapté au temps restant', () => {
  expect(preSnack(75, 1.5).items).toHaveLength(2); expect(Math.abs(preSnack(75, 1.5).carbs - 75)).toBeLessThan(8);
  expect(preSnack(75, 0.6).items).toHaveLength(1);
});
it('phrase d’Olos', () => {
  const i = input(16.5, ['breakfast', 'lunch'], { kcal: 1800, protein: 70 }, { session: 18 }), rec: any = { score: 82, headline: 'Prêt pour tout le corps' };
  const say = (x: any, night?: any) => olosLine({ clock: x.clock, moment: momentAt(x.clock, x.plan.sessionDone), plan: x.plan, rec, night, left: x.left, focus: focusNow(x), eaten: 0 });
  expect(say(i)).toBe("Séance dans 1 h 30. Mange maintenant pour avoir de l'énergie.");
  expect(say(input(7.6, [], { kcal: 3500, protein: 150 }), { date: 'J', bed: 1420, wake: 435 })).toBe('7 h 35 de sommeil, corps bien reposé. Bonne base pour la journée.');
  expect(say(input(21.2, ['breakfast', 'lunch', 'snack', 'dinner'], { kcal: 640, protein: 38 }, { sessionDone: true }))).toBe('Belle séance. Il te manque 38 g de protéines pour finir la journée.');
});
it('moments et durées', () => {
  expect([3, 7, 12, 17, 21].map((h) => momentAt(h, false))).toEqual(['soir', 'matin', 'journee', 'journee', 'soir']); expect(momentAt(18.5, true)).toBe('soir');
  expect(clockText(17.99999)).toBe('18 h'); expect(clockText(7.5)).toBe('7 h 30'); expect(spanText(0.76)).toBe('45 min'); expect(spanText(1.99)).toBe('2 h');
});
it('heure habituelle de séance', () => {
  const s = (start?: number, i = 0) => ({ id: `${i}`, date: `2026-12-${10 + i}`, title: '', minutes: 60, kcal: 0, exercises: [], start });
  expect(usualSessionHour([s(1000)])).toBeNull(); expect(usualSessionHour([s(), s(), s(1010, 2)])).toBeNull();
  expect(usualSessionHour([s(1035, 1), s(1050, 2), s(420, 3)])).toBe(17.5);
});
