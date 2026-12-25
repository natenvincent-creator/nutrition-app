import { describe, expect, it, vi } from 'vitest';
vi.mock('react-native-svg', () => ({ default: 'Svg', G: 'G', Path: 'Path' }));
vi.mock('../src/ui', () => ({ c: {} }));
vi.mock('../src/foodArt', () => ({ FoodArt: 'FoodArt' }));
vi.mock('react-native', () => ({ View: 'View', Text: 'Text', Image: 'Image', StyleSheet: { create: (x: unknown) => x, absoluteFill: {} }, Platform: { OS: 'android', select: (x: any) => x.android } }));
import { freshTreat, isTreat, treatLine } from '../src/lib/gourmand';
const m = (name: string, kcal = 250, sugar?: number, id = name, date = '2026-12-25') => ({ id, date, meal: 'x', name, grams: 80, kcal, protein: 3, carbs: 30, fat: 10, micros: sugar == null ? undefined : { sugar } });
describe('gourmandise', () => {
  it('reconnaît les douceurs', () => { for (const n of ['Cookie aux pépites de chocolat', 'Glace vanille', 'Croissant', 'Tarte aux pommes', 'Chocolat au lait', 'Pain au chocolat', 'Brownie', 'Tiramisu', 'Crêpe au sucre', 'Bûche de Noël', 'Nutella']) expect(isTreat(m(n)), n).toBe(true); });
  it('laisse le reste tranquille', () => { for (const n of ['Poulet rôti', 'Riz blanc cuit', 'Banane', 'Skyr', 'Barre protéinée chocolat', 'Whey chocolat', 'Galettes de riz', 'Biscuits apéritif', 'Crêpe salée jambon', 'Haricots verts', 'Tarte salée aux légumes']) expect(isTreat(m(n)), n).toBe(false); expect(isTreat(m('Chocolat noir', 40))).toBe(false); expect(isTreat(m('Biscuit', 200, 1))).toBe(false); });
  it('ne réagit qu\'à un ajout du jour, pas à une restauration', () => {
    const old = [m('Riz', 200)], c = m('Cookie'); expect(freshTreat(new Set(['Riz']), [...old, c], '2026-12-25')?.meal.name).toBe('Cookie'); expect(freshTreat(new Set(['Riz', 'Cookie']), [...old, c], '2026-12-25')).toBeNull();
    expect(freshTreat(new Set(), [m('Cookie', 200, 20, 'a', '2026-12-20')], '2026-12-25')).toBeNull(); expect(freshTreat(new Set(), Array.from({ length: 20 }, (_, i) => m('Cookie', 200, 20, `${i}`)), '2026-12-25')).toBeNull();
    expect(freshTreat(new Set(['a']), [m('Glace', 200, 20, 'a'), c], '2026-12-25')?.again).toBe(true);
  });
  it('aucune phrase ne gronde ni ne chiffre', () => { for (let i = 0; i < 6; i++) expect(treatLine(i, false)).not.toMatch(/\d|trop|kcal|calorie|attention|sucre/i); });
});
