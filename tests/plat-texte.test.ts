import { describe, expect, it, vi } from 'vitest';
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
import { cleanPlatText, localPlat, platSegments } from '../src/lib/platText';

describe('texte dicté', () => {
  it('retire les petits mots', () => {
    expect(platSegments("Alors euh j'ai mangé une raclette avec 3 pommes de terre")).toEqual(['une raclette', '3 pommes de terre']);
  });
  it('coupe aux liens et retire les aliments niés', () => {
    expect(cleanPlatText("ce midi j'ai pris du riz et aussi du poulet, pas de banane, sans fromage")).toBe('du riz, du poulet');
  });
  it('reconnaît quand même les aliments malgré les petits mots', () => {
    const r = localPlat("alors j'ai mangé trois œufs et 200 g de riz, genre un yaourt");
    expect(r.lines.length).toBeGreaterThanOrEqual(3);
    expect(r.missing).toEqual([]);
    const oeufs = r.lines.find((l) => /œuf|oeuf/i.test(l.food.name));
    expect(oeufs && oeufs.grams).toBeGreaterThan(100);
    expect(r.lines.find((l) => /riz/i.test(l.food.name))?.grams).toBe(200);
  });
  it('signale ce qui est inconnu', () => { expect(localPlat('zzzqqq').missing).toEqual(['zzzqqq']); });
});
