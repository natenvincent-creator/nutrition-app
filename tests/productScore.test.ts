import { expect, it } from 'vitest';
import { bandFor, scoreProduct, scoreSentence, tierFor } from '../src/lib/productScore';

const skyr = scoreProduct({ nutri: 'a', nova: 1, additives: [], kcal: 60, protein: 10 });
const cola = scoreProduct({ nutri: 'e', nova: 4, additives: [{ code: 'E150d', risk: 2 }, { code: 'E338', risk: 1 }], kcal: 42, protein: 0, liquid: true });
it('un aliment simple et protéiné a la note maximale, un soda une note basse', () => {
  expect(skyr.score).toBe(100);
  expect(cola.score).toBeLessThan(25);
  expect(tierFor(cola.score).verdict).toBe('À limiter');
});
it('les points affichés donnent exactement la note', () => {
  for (const s of [skyr, cola, scoreProduct({ nutri: 'c', nova: 3, additives: [{ code: 'E300', risk: 0 }], kcal: 370, protein: 13 })]) {
    expect(s.known).toBe(100);
    expect(s.parts.reduce((a, p) => a + (p.pts ?? 0), 0)).toBe(s.score);
  }
});
it('une information absente est retirée du total, jamais devinée', () => {
  const s = scoreProduct({ nutri: 'b', kcal: 200, protein: 5 });
  expect(s.known).toBe(60);
  expect(s.parts.find((p) => p.key === 'additives')!.pts).toBeNull();
  expect(scoreProduct({ nova: 1, additives: [], kcal: 60, protein: 10 }).score).toBeNull();
});
it('un additif à éviter plafonne la note à 49 et le dit', () => {
  const s = scoreProduct({ nutri: 'a', nova: 3, additives: [{ code: 'E250', risk: 3 }], kcal: 110, protein: 20 });
  expect(s.score).toBe(49); expect(s.cap).toContain('E250');
});
it('une eau sans calories n\'est pas pénalisée sur la prise de masse', () => {
  expect(scoreProduct({ nutri: 'a', nova: 1, additives: [], kcal: 0, protein: 0, liquid: true }).score).toBe(100);
});
it('un gâteau très calorique mais mal noté ne gagne pas de points d\'énergie', () => {
  const k = scoreProduct({ nutri: 'e', nova: 4, additives: [], kcal: 500, protein: 5 }).parts[3];
  expect(k.pts).toBeLessThan(5);
});
it('la phrase cite le point fort et le point faible', () => {
  expect(scoreSentence(scoreProduct({ nutri: 'a', nova: 4, additives: [], kcal: 60, protein: 10 }))).toMatch(/point faible : ultra-transformé/);
});
it('les repères montent avec la teneur et sont plus stricts pour les boissons', () => {
  expect(bandFor('sugars', 4).label).toBe('Faible'); expect(bandFor('sugars', 10.6, true).level).toBe(1); expect(bandFor('salt', 2).label).toBe('Élevé');
  expect(bandFor('sugars', 4).at).toBeLessThan(1 / 3);
});

import { portionText, readQuery, shelf, usualGrams } from '../src/lib/scans';
it('portion lisible, au singulier, au pluriel et en demi', () => {
  const pot = { kcal: 60, portions: [{ label: 'pot (150 g)', grams: 150 }] } as any, glass = { kcal: 45, liquid: true, portions: [{ label: 'verre', grams: 200 }] } as any;
  expect(portionText(pot, 150)).toBe('1 pot, 150 g'); expect(portionText(pot, 75)).toBe('½ pot, 75 g'); expect(portionText(pot, 170)).toBe('170 g');
  expect(portionText(glass, 400)).toBe('2 verres, 400 ml'); expect(portionText({ kcal: 100 }, 100)).toBe('100 g');
});
it('la quantité habituelle est la dernière notée pour ce produit', () => {
  const f = { id: 'off-1', kcal: 60, portions: [{ label: 'pot', grams: 125 }] } as any;
  expect(usualGrams(f, [{ foodId: 'off-1', grams: 250, date: 'a' }, { foodId: 'off-1', grams: 200, date: 'b' }, { foodId: 'x', grams: 9, date: 'c' }])).toBe(200);
  expect(usualGrams(f, [])).toBe(125);
});
it('étagère : récents d\'abord, ou mieux notés d\'abord', () => {
  const x = (code: string, at: number, score: number | null) => ({ code, at, a: { score } }) as any, l = [x('a', 1, 90), x('b', 3, null), x('c', 2, 40)];
  expect(shelf(l, 'recent').map((i) => i.code).join('')).toBe('bca'); expect(shelf(l, 'best').map((i) => i.code).join('')).toBe('acb');
});
it('texte tapé : numéro ou nom', () => {
  expect(readQuery('3 250 390 000 013')).toEqual({ code: '3250390000013' }); expect(readQuery('skyr nature')).toEqual({ query: 'skyr nature' }); expect(readQuery('12')).toBeNull();
});

import { basePortion } from '../src/lib/scans';
import { additiveFor } from '../src/data/additives';
it('jamais le paquet entier d\'office : la portion de la marque, sinon une petite quantité', () => {
  const pack = { label: 'paquet (300 g)', grams: 300 }, one = { label: 'portion (25 g)', grams: 25 };
  expect(basePortion({ kcal: 492, portions: [pack, one] }).grams).toBe(25);
  expect(basePortion({ kcal: 492, portions: [pack] }).grams).toBe(50);
  expect(portionText({ kcal: 492, portions: [pack, one] }, 50)).toBe('2 portions, 50 g');
  expect(portionText({ kcal: 492, portions: [pack, one] }, 300)).toBe('1 paquet, 300 g');
});
it('un additif à lettre finale est bien reconnu', () => {
  expect(additiveFor('en:e150d')).toMatchObject({ code: 'E150d', risk: 2 }); expect(additiveFor('E472E').name).not.toMatch(/^Additif/);
});
it('des additifs ne sont jamais présentés comme un point fort', () => {
  expect(scoreSentence(scoreProduct({ nutri: 'e', nova: 4, additives: [{ code: 'E322', risk: 0 }, { code: 'E500', risk: 0 }], kcal: 492, protein: 6 }))).not.toMatch(/point fort : 2 additifs/);
});
