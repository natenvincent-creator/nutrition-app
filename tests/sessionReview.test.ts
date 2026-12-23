import { describe, expect, it } from 'vitest';
import { applyReview, freshness, otherGear, reviewSession, sameZone, setsPerMuscle } from '../src/lib/sessionReview';
import { READY, readyPlan } from '../src/data/readySessions';
import { LIFTS } from '../src/data/exercises';
import { ProgramExercise } from '../src/types';

const E = (id: string, sets = 3, superset?: string): ProgramExercise => ({ exerciseId: id, name: LIFTS.find((l) => l.id === id)!.name, sets, reps: 10, weightKg: 20, superset });
const ids = (x: ProgramExercise[]) => x.map((e) => e.exerciseId);

describe('relecture de séance', () => {
  const push = [E('tri-ext'), E('bench', 4), E('db-bench'), E('cable-cross')];
  it('voit les triceps cramés et le doublon', () => {
    const a = reviewSession(push);
    expect(a.map((x) => x.kind)).toEqual(['order', 'double']);
    expect(a[1].to).toBe('bench-inc');
    const n = applyReview(push, a);
    expect(ids(n)).toEqual(['bench', 'bench-inc', 'tri-ext', 'cable-cross']);
    expect(n[1].weightKg).toBeUndefined(); expect(n[0].weightKg).toBe(20);
    expect(reviewSession(n)).toEqual([]);
  });
  it('n’applique que les conseils cochés', () => {
    const a = reviewSession(push);
    expect(ids(applyReview(push, [a[0]]))).toEqual(['bench', 'db-bench', 'tri-ext', 'cable-cross']);
    expect(ids(applyReview(push, [a[1]]))).toEqual(['tri-ext', 'bench', 'bench-inc', 'cable-cross']);
    expect(applyReview(push, [])).toEqual(push);
  });
  it('déplace un superset en entier et respecte une pré-fatigue voulue', () => {
    const ex = [E('curl-db', 3, 's'), E('tri-ext', 3, 's'), E('bench')];
    expect(ids(applyReview(ex, reviewSession(ex)))).toEqual(['bench', 'curl-db', 'tri-ext']);
    expect(reviewSession([E('pec-deck', 3, 's'), E('chest-press', 3, 's')])).toEqual([]);
  });
  it('ne confond pas deux angles différents', () => {
    expect(sameZone('bench', 'bench-inc')).toBe(false); expect(sameZone('curl-bar', 'curl-ez')).toBe(true);
    expect(sameZone('lat-raise', 'front-raise')).toBe(false); expect(sameZone('squat', 'leg-press')).toBe(false);
  });
  it('allège au-delà de 11 séries par muscle', () => {
    const ex = [E('bench', 5), E('bench-inc', 5), E('cable-cross', 5)], a = reviewSession(ex);
    expect(a.map((x) => x.kind)).toEqual(['volume']);
    expect(setsPerMuscle(applyReview(ex, a))[0]).toEqual(['pecs', 12]);
  });
  it('estime une fraîcheur qui baisse', () => {
    const f = freshness(push); expect(f[0]).toBe(1); expect(f[1]).toBeLessThan(1); expect(f[3]).toBeLessThan(f[1]);
  });
});

describe('séances prêtes', () => {
  it('n’utilise que des exercices connus, sans défaut selon Olos', () => {
    for (const r of READY) {
      for (const [id] of r.ex) expect(LIFTS.some((l) => l.id === id), `${r.id} ${id}`).toBe(true);
      expect(reviewSession(readyPlan(r)).map((a) => `${r.id} ${a.title}`)).toEqual([]);
    }
    expect(new Set(READY.map((r) => r.id)).size).toBe(READY.length);
  });
  it('propose un autre matériel', () => { expect(otherGear('db-bench')).toBeTruthy(); expect(otherGear('lat-raise')).toBeTruthy(); });
});
