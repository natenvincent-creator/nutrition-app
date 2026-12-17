import { describe, expect, it, vi } from 'vitest';
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
import { searchFoods } from '../src/lib/foodSearch';
describe('recherche aliments', () => {
  it('trouve compote pomme châtaigne', () => expect(searchFoods('compote pomme chataigne')[0].name).toMatch(/châtaigne/));
  it('trouve escalope de dinde', () => expect(searchFoods('escalope dinde').length).toBeGreaterThan(1));
  it('mots dans le désordre et pluriels', () => expect(searchFoods('dinde escalopes')[0].name).toMatch(/dinde/i));
});
