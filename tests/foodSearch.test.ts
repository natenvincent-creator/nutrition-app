import { describe, expect, it, vi } from 'vitest';
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
import { searchFoods, splitCommon } from '../src/lib/foodSearch';
describe('recherche aliments', () => {
  it('trouve compote pomme châtaigne', () => expect(searchFoods('compote pomme chataigne')[0].name).toMatch(/châtaigne/));
  it('trouve escalope de dinde', () => expect(searchFoods('escalope dinde').length).toBeGreaterThan(1));
  it('mots dans le désordre et pluriels', () => expect(searchFoods('dinde escalopes')[0].name).toMatch(/dinde/i));
});

describe('les plus courants', () => {
  const split = (q: string, history = new Map<string, number>()) => splitCommon(q, searchFoods(q, 200), history);
  it('cinq lignes au plus, le blanc de poulet en tête', () => {
    const { top, rest } = split('poulet');
    expect(top.length).toBeLessThanOrEqual(5);
    expect(top[0].name).toBe('Blanc de poulet cuit');
    expect(rest.length).toBeGreaterThan(20);
  });
  it('« oeuf » ne propose pas de boeuf', () => expect(split('oeuf').top.some((f) => /b(œ|oe)uf/i.test(f.name))).toBe(false));
  it('ce que tu as déjà noté passe devant', () => {
    const f = searchFoods('poulet', 200).at(-1)!;
    expect(split('poulet', new Map([[f.id, 3]])).top[0].id).toBe(f.id);
  });
  it('aucun résultat n’est perdu', () => { const { top, rest } = split('riz'); expect(top.length + rest.length).toBe(searchFoods('riz', 200).length); });
  it('pas de doublon exact dans la base', () => expect(searchFoods('lait entier', 200).filter((f) => /^lait entier( \(aliment moyen\)|, pasteurise)?$/i.test(f.name)).length).toBe(1));
});
