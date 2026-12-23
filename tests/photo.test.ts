import { describe, expect, it } from 'vitest';
import { LABEL, addTitle, boxOnScreen, fatQuestion, liftFor, mergeCorrection, placeLabels, shortName, validBox } from '../src/lib/photo';

describe('cadres sur la photo', () => {
  it('suit le rognage « cover » de l’image', () => {
    // photo 3000x4000 dans 390x844 : échelle 0,211, la largeur déborde de 243 px
    const b = boxOnScreen([0.5, 0.5, 0.1, 0.1], { w: 3000, h: 4000 }, { w: 390, h: 844 });
    expect(b.x).toBeCloseTo(195); expect(b.y).toBeCloseTo(422); expect(b.w).toBeCloseTo(63.3); expect(b.h).toBeCloseTo(84.4);
  });
  it('rejette un cadre inutilisable', () => {
    expect(validBox([0.1, 0.1, 0.3, 0.2])).toBe(true);
    for (const b of [undefined, [1, 2, 3], [0.1, 0.1, 0, 0.2], [0.1, NaN, 0.1, 0.1], [120, 40, 200, 90]]) expect(validBox(b)).toBe(false);
  });
  it('remonte la photo sans découvrir le bas', () => {
    expect(liftFor([{ y: 300, h: 160 }], 160, 520, 844)).toBe(40);
    expect(liftFor([{ y: 700, h: 140 }], 160, 520, 844)).toBe(324);
    expect(liftFor([{ y: 160, h: 60 }], 160, 520, 844)).toBe(0);
  });
});

describe('étiquettes', () => {
  const zone = { w: 390, top: 170, bottom: 520 };
  const check = (n: { x: number; y: number }[], z = zone) => {
    const l = placeLabels(n.map((a, i) => ({ i, ...a })), z);
    l.forEach((a) => {
      expect(a.top).toBeGreaterThanOrEqual(z.top); expect(a.top + LABEL.h).toBeLessThanOrEqual(z.bottom);
      l.filter((b) => b !== a && b.side === a.side).forEach((b) => expect(Math.abs(a.top - b.top)).toBeGreaterThanOrEqual(LABEL.h + LABEL.gap));
    });
    return l;
  };
  it('de chaque côté, sans recouvrement ni débordement', () => {
    expect(check([{ x: 120, y: 330 }, { x: 260, y: 330 }, { x: 230, y: 430 }])).toHaveLength(3);
    expect(check([{ x: 100, y: 500 }, { x: 110, y: 505 }, { x: 90, y: 510 }])).toHaveLength(3);
    expect(check(Array.from({ length: 9 }, (_, i) => ({ x: 60 + i * 30, y: 300 })))).toHaveLength(LABEL.max);
  });
  it('aliment au milieu : la colonne la moins remplie', () => {
    const l = check([{ x: 130, y: 300 }, { x: 60, y: 260 }, { x: 260, y: 300 }, { x: 185, y: 400 }]);
    expect(l.find((x) => x.i === 3)?.side).toBe('r');
    expect(shortName('Blanc de poulet cuit')).toBe('Blanc de poulet'); expect(shortName('Pâtes cuites')).toBe('Pâtes');
  });
  it('zone minuscule : passe le reste en liste', () => {
    expect(check([{ x: 100, y: 200 }, { x: 110, y: 210 }, { x: 300, y: 200 }], { w: 390, top: 170, bottom: 225 })).toHaveLength(2);
    expect(check([{ x: 100, y: 200 }], { w: 390, top: 170, bottom: 200 })).toHaveLength(0);
  });
});

describe('question sur la matière grasse', () => {
  const q = (...n: string[]) => fatQuestion(n.map((name) => ({ name })));
  it('posée quand le gras peut être caché', () => {
    expect(q('Riz blanc cuit', 'Blanc de poulet cuit')).toBe('le poulet');
    expect(q('Œuf au plat')).toBe('les œufs'); expect(q('Bœuf haché 5 % cuit')).toBe('le bœuf'); expect(q('Courgettes')).toBe('les courgettes');
  });
  it('évitée quand elle est inutile', () => {
    expect(q('Blanc de poulet cuit', "Huile d'olive")).toBeNull(); expect(q('Pâtes', 'Sauce tomate', 'Steak')).toBeNull();
    expect(q('Œuf dur')).toBeNull(); expect(q('Jambon de dinde')).toBeNull(); expect(q('Saumon fumé')).toBeNull(); expect(q('Thon au naturel')).toBeNull();
    expect(q('Pomme', 'Skyr')).toBeNull(); expect(q()).toBeNull();
  });
});

describe('correction en une phrase', () => {
  const prev = [{ name: 'Riz blanc cuit', grams: 200, box: 'A' }, { name: 'Blanc de poulet cuit', grams: 150, box: 'B' }];
  it('remplace, garde et ajoute', () => {
    const r = mergeCorrection(prev, { items: [{ from: 1, name: 'riz blanc cuit', grams: 200 }, { from: 2, name: 'Escalope de dinde cuite', grams: 150 }, { from: null, name: "Huile d'olive", grams: 10 }] });
    expect(r.map((x) => [x.item?.box, x.changed])).toEqual([['A', false], ['B', true], [undefined, true]]);
  });
  it('ignore ce qui est vide et ne réutilise pas un aliment', () => {
    const r = mergeCorrection(prev, { items: [{ from: 1, name: 'Riz', grams: 100 }, { from: 1, name: 'Riz', grams: 100 }, { name: '', grams: 5 }, { from: 9, name: 'Sel', grams: 0 }] });
    expect(r).toHaveLength(2); expect(r[1].item).toBeNull();
    expect(() => mergeCorrection(prev, {})).toThrow();
  });
});

it('titre du bouton selon le repas', () => {
  expect(addTitle('Déjeuner')).toBe('Ajouter au déjeuner'); expect(addTitle('Petit-déjeuner')).toBe('Ajouter au petit-déjeuner');
  expect(addTitle('Collation')).toBe('Ajouter à la collation'); expect(addTitle('Après séance')).toBe('Ajouter (Après séance)');
});
