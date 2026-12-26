import { describe, expect, it, vi } from 'vitest';
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
import { isDryDrink, searchFoods } from '../src/lib/foodSearch';
import { ruleUnits } from '../src/data/unitRules';

describe('café, thé, lait en poudre', () => {
  it('la boisson passe avant le café moulu', () => {
    const r = searchFoods('café', 5);
    expect(isDryDrink(r[0].name)).toBe(false);
    expect(r[0].kcal).toBeLessThan(30);
  });
  it('« café moulu » reste trouvable', () => { expect(searchFoods('café moulu', 3).some((f) => isDryDrink(f.name))).toBe(true); });
  it('le moulu n\'a pas de tasse de 100 g', () => {
    expect(ruleUnits('Café, moulu')?.[0].grams).toBe(2);
    expect(ruleUnits('Café noir')?.[0].grams).toBe(100);
  });
});
