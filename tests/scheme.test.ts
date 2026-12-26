import { describe, expect, it, vi } from 'vitest';
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
vi.mock('react', () => ({ useSyncExternalStore: () => null }));
vi.mock('../src/lib/nutrition', () => ({ restFor: () => 90 }));
vi.mock('../src/lib/feel', () => ({ feelOf: () => null, nextKg: (b: number) => b }));
vi.mock('../src/sport/blocks', () => ({}));
vi.mock('../src/data/liftInfo', () => ({ info: () => ({ rest: 90 }) }));
import { applyScheme } from '../src/sport/live';

const item = (kgs: number[]): any => ({ exerciseId: 'x', name: 'x', reps: 8, restSec: 90, sets: kgs.map((kg) => ({ kg, reps: 8, done: false })) });
describe('applyScheme', () => {
  it('croissant : +pas à chaque série', () => {
    expect(applyScheme(item([80, 80, 80]), 'up', 0).sets.map((s) => s.kg)).toEqual([80, 82.5, 85]);
  });
  it('dégressif : −pas et séries marquées d', () => {
    const r = applyScheme({ ...item([80, 80, 80]), step: 2 }, 'down', 0);
    expect(r.sets.map((s) => s.kg)).toEqual([80, 78, 76]);
    expect(r.sets.map((s) => s.type)).toEqual(['n', 'd', 'd']);
  });
  it('ne touche pas aux séries faites ni avant la série courante', () => {
    const it = item([60, 60, 60]); it.sets[0].done = true;
    expect(applyScheme(it, 'up', 1).sets.map((s) => s.kg)).toEqual([60, 60, 62.5]);
  });
  it('normal : remet tout à la charge de référence', () => {
    expect(applyScheme(applyScheme(item([80, 80, 80]), 'down', 0), 'n', 0).sets.map((s) => [s.kg, s.type])).toEqual([[80, 'n'], [80, 'n'], [80, 'n']]);
  });
});
