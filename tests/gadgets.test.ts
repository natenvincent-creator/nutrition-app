import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/foodIcons', () => ({ foodCategory: (n: string) => (/lait|whey/i.test(n) ? 'lait' : /banane|skyr|barre|pomme|fromage blanc|yaourt/i.test(n) ? 'banane' : 'plat') }));
import { candidates, equivalents, rescueSnacks, restEquivalents, snackTotal } from '../src/lib/gadgets';

describe('gadgets', () => {
  const cands = candidates([], 'diner');
  it('propose des aliments même sans historique', () => expect(cands.length).toBeGreaterThan(10));
  it('« Il te reste » tient dans les calories restantes', () => {
    const r = restEquivalents({ kcal: 640, protein: 38 }, cands);
    expect(r.length).toBeGreaterThan(1);
    r.forEach((c) => expect(snackTotal(c).kcal).toBeLessThanOrEqual(640 * 1.05));
    expect(snackTotal(r[0]).kcal).toBeGreaterThan(400);
  });
  it('« Sauve ma journée » ne dépasse pas les calories', () => {
    const s = rescueSnacks({ kcal: 420, protein: 38 }, cands);
    expect(s.length).toBeGreaterThan(0);
    s.forEach((c) => expect(snackTotal(c).kcal).toBeLessThanOrEqual(420 * 1.1));
  });
  it('« Machine prise » donne des équivalents du même muscle avec une charge', () => {
    const e = equivalents('bench', 8, [], 80);
    expect(e.length).toBe(3);
    expect(e[0].score).toBeGreaterThanOrEqual(e[2].score);
    expect(e.some((x) => x.kg > 0 || x.gear === 'Poids du corps')).toBe(true);
  });
});
