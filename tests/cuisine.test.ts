import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
import { DISHES } from '../src/data/recipes';
import { PANTRY } from '../src/data/pantry';
import { adapt, amount, banned, dish, entryOf, filterPicks, fridge, kindOf, leftover, listText, mealGoal, missing, picks, portion, stepText } from '../src/lib/cuisine';

const slots = [{ id: 'breakfast', name: 'Petit-déjeuner' }, { id: 'lunch', name: 'Déjeuner' }, { id: 'snack', name: 'Collation' }, { id: 'dinner', name: 'Dîner' }];
const target = { kcal: 3200, protein: 150, carbs: 420, fat: 90 }, zero = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

const PLATS_SRC = readFileSync('src/cuisine/plats.ts', 'utf8');
describe('recettes', () => {
  it('chaque recette est complète et cohérente', () => {
    expect(new Set(DISHES.map((d) => d.id)).size).toBe(DISHES.length);
    for (const d of DISHES) {
      const keys = d.ing.map((x) => x[0]), used = d.steps.flatMap((s) => s.use);
      for (const k of keys) { expect(PANTRY[k], `${d.id} ${k}`).toBeTruthy(); expect(used, `${d.id} : ${k} n'est utilisé dans aucune étape`).toContain(k); }
      expect(new Set(keys).size, d.id).toBe(keys.length);
      for (const s of d.steps) { for (const k of [...s.use, ...[...s.d.matchAll(/\{(\w+)\}/g)].map((m) => m[1])]) expect(keys, `${d.id} : ${k} absent des ingrédients`).toContain(k); }
      expect(PLATS_SRC, `${d.id} : pas de place dans les planches`).toContain(`'${d.id}': {`);
      expect(d.busy).toBeLessThanOrEqual(d.min);
      const p = portion(d), n = p.protein * 4 + p.carbs * 4 + p.fat * 9;
      expect(Math.abs(n - p.kcal) / p.kcal, `${d.id} calories et macros`).toBeLessThan(0.12);
      if (d.kind === 'plat') { expect(p.kcal, d.id).toBeGreaterThan(650); expect(p.protein, d.id).toBeGreaterThan(25); }
    }
  });
  it('les remplaçants existent', () => { for (const i of Object.values(PANTRY)) (i.alt ?? []).forEach((a) => expect(PANTRY[a]).toBeTruthy()); });
});

describe('portions', () => {
  it('suit la cible, surtout avec les féculents', () => {
    const d = dish('poulet-teriyaki')!, a = portion(d), b = portion(d, 1000), g = (p: typeof a, k: string) => p.lines.find((l) => l.key === k)!.g;
    expect(Math.abs(b.kcal - 1000)).toBeLessThan(45);
    expect(g(b, 'riz') / g(a, 'riz')).toBeGreaterThan(g(b, 'brocoli') / g(a, 'brocoli'));
  });
  it('reste proche de la cible pour tous les plats entre 600 et 950 kcal', () => {
    for (const d of DISHES.filter((x) => x.kind === 'plat')) for (const goal of [600, 750, 950]) { const p = portion(d, goal); expect(Math.abs(p.kcal - goal), `${d.id} ${goal} -> ${Math.round(p.kcal)}`).toBeLessThan(130); }
  });
  it('compte des œufs entiers et garde les proportions des gâteaux', () => {
    expect(portion(dish('riz-saute')!, 1000).lines.find((l) => l.key === 'oeuf')!.g % 50).toBe(0);
    const m = portion(dish('muffins-myrtille')!, 900); expect(m.kcal).toBeLessThan(260); expect(m.lines.find((l) => l.key === 'farine')!.g).toBe(100);
  });
  it('écrit des quantités lisibles', () => {
    expect(amount('oeuf', 150)).toEqual({ main: '3 œufs', also: '150 g' });
    expect(amount('olive', 10)).toEqual({ main: '10 g', also: '1 c. à soupe' });
    expect(amount('oignon', 50).also).toBe('½ oignon'); expect(amount('riz', 90)).toEqual({ main: '90 g' });
  });
});

describe('régimes', () => {
  it('échange ou écarte', () => {
    expect(adapt(dish('riz-saute')!, banned(['Halal']))).toEqual({ jambon: 'dindon' });
    expect(adapt(dish('porc-moutarde')!, banned(['Sans porc']))).toBeNull();
    expect(adapt(dish('curry-poulet')!, '', ['poulet'])).toEqual({ poulet: 'dinde' });
    for (const x of picks({ goal: { kcal: 700, protein: 40 }, ban: banned(['Végétarien']), day: '2026-12-23' })) expect(x.p.lines.some((l) => /[mkw]/.test(PANTRY[l.use].diet ?? '')), x.d.id).toBe(false);
  });
  it('le texte suit l\'échange, avec la majuscule au bon endroit', () => {
    expect(stepText('Coupe {poulet} en dés. {riz} attend.', { poulet: 'dinde' })).toBe('Coupe la dinde en dés. Le riz attend.');
    for (const d of DISHES) for (const s of d.steps) expect(stepText(s.d)).not.toMatch(/[{}]|undefined|\b(de|à) (le|les) (citron|riz|lait|poulet|blanc)/);
    expect(stepText('la moitié de {citronv}')).toBe('la moitié du citron vert');
  });
});

describe('proposition', () => {
  it('partage ce qui reste entre les repas à venir', () => {
    const noon = mealGoal({ target, eaten: { ...zero, kcal: 700, protein: 30 }, slots, meals: [], slot: 'lunch' });
    expect(noon.kcal).toBeGreaterThan(900); expect(noon.kcal).toBeLessThan(1200);
    expect(mealGoal({ target, eaten: { ...zero, kcal: 2300, protein: 100 }, slots, meals: [], slot: 'dinner' })).toMatchObject({ kcal: 900, protein: 50 });
    expect(mealGoal({ target, eaten: { ...zero, kcal: 3300 }, slots, meals: [], slot: 'dinner' }).kcal).toBe(450);
  });
  it('préfère ce qu\'on a, évite ce qu\'on vient de manger ou qu\'on n\'a pas aimé', () => {
    const base = { goal: { kcal: 800, protein: 50 }, ban: '', day: '2026-12-23' };
    const have = ['pates', 'thon', 'puree', 'olives', 'ail', 'persil'];
    const a = picks({ ...base, kitchen: { have } }, 'plat'); expect(a[0].d.id).toBe('pates-thon'); expect(a[0].why).toContain('tout ce qu');
    const b = picks({ ...base, kitchen: { have, done: [{ dish: 'pates-thon', date: '2026-12-23' }], opinion: { 'pates-thon': -1 } } }, 'plat'); expect(b[0].d.id).not.toBe('pates-thon');
    expect(missing(dish('pates-thon')!, have)).toEqual([]);
  });
  it('chaque filtre laisse des recettes', () => {
    const xs = picks({ goal: { kcal: 800, protein: 50 }, ban: '', day: '2026-12-23' });
    for (const f of ['rapide', 'proteines', 'vege', 'avance'] as const) expect(filterPicks(xs, [f], '').length, f).toBeGreaterThan(5);
    expect(filterPicks(xs, [], 'pates tomate').length).toBeGreaterThan(1); expect(filterPicks(xs, [], 'crevette').map((x) => x.d.id)).toEqual(['crevettes-nouilles']);
  });
  it('reconnaît les créneaux personnalisés', () => { expect(kindOf('x', 'Pré-training')).toBe('encas'); expect(kindOf('x', 'Souper')).toBe('plat'); });
});

describe('restes et journal', () => {
  it('garde la portion, la date limite et note le bon total', () => {
    const d = dish('chili')!, p = portion(d, 800), l = leftover('a', d, p, 3, '2026-12-23');
    expect(l.until).toBe('2026-12-26'); expect(fridge({ left: [l] }, '2026-12-27')).toMatchObject({ ok: [], old: [l] });
    const e = entryOf(d.name, p, 2, 'dinner', '2026-12-23'); expect(Math.abs(e.kcal - 2 * p.kcal)).toBeLessThan(1); expect(e.micros!.fiber).toBeGreaterThan(20);
    expect(listText(d, p.lines, 3, ['riz'])).toContain('Fruits et légumes'); expect(listText(d, p.lines, 3, ['riz'])).not.toContain('Riz');
  });
});
