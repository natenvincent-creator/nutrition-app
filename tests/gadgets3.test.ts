import { describe, expect, it } from 'vitest';
import { STRENGTH_LIFTS, bestLift, strengthLevel, thresholds } from '../src/lib/strength';
import { advice, arrival, canApply, firstRate, gainAfter } from '../src/lib/simulate';
import { celebrates } from '../src/lib/voyage';
import { goalInfo } from '../src/lib/suivi';
import { FLOWER_DAYS, LEAF_DAYS, nextText, plantAt, plantOf } from '../src/lib/plant';

const sess = (date: string, exerciseId: string, sets: [number, number][]) => ({ id: date, date, title: '', minutes: 60, kcal: 0, exercises: [{ exerciseId, name: '', sets: sets.map(([weightKg, reps]) => ({ weightKg, reps })) }] });

describe('niveau de force', () => {
  it('seuils croissants, plus hauts quand on est plus lourd', () => {
    (['male', 'female'] as const).forEach((sex) => STRENGTH_LIFTS.forEach(({ id }) => {
      let prev = [0, 0, 0, 0, 0];
      for (let kg = 45; kg <= 135; kg += 5) { const t = thresholds(id, sex, kg); t.forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(prev[i]); if (i) expect(v).toBeGreaterThan(t[i - 1]); }); prev = t; }
    }));
  });
  it('retrouve la table entre deux lignes (homme, 180 livres au squat : 298 livres)', () => {
    expect(thresholds('squat', 'male', 180 * 0.45359237)[2] / 0.45359237).toBeCloseTo(298, -1);
  });
  it('le niveau change pile au kilo affiché', () => {
    const m = strengthLevel('squat', 'male', 75, 1).marks;
    expect(strengthLevel('squat', 'male', 75, m[2])).toMatchObject({ level: 2, pct: 50 });
    const under = strengthLevel('squat', 'male', 75, m[2] - 1);
    expect(under.level).toBe(1); expect(under.next!.missing).toBe(1);
    expect(strengthLevel('squat', 'male', 75, 400).next).toBeNull();
    expect(strengthLevel('squat', 'male', 75, 10)).toMatchObject({ level: 0, pct: 0 });
  });
  it('ignore les séries longues et sans charge', () => {
    expect(bestLift([sess('2026-12-01', 'bench', [[60, 20], [0, 8]])], 'bench')).toBeNull();
    expect(bestLift([sess('2026-12-01', 'bench', [[60, 20], [70, 6]]), sess('2026-12-05', 'bench', [[80, 1]])], 'bench')).toMatchObject({ kg: 84, weightKg: 70 });
  });
});

describe('simulateur', () => {
  it('ralentit avec le temps', () => {
    const one = gainAfter(500, 30), six = gainAfter(500, 183);
    expect(one).toBeGreaterThan(1.7); expect(one).toBeLessThan(firstRate(500) * (30 / 7));
    expect(six).toBeGreaterThan(8); expect(six).toBeLessThan(10); expect(gainAfter(-500, 183)).toBeCloseTo(-six);
  });
  it('date d\'arrivée cohérente avec la courbe', () => {
    const a = arrival(75, 85, 500); expect(a.kind).toBe('date');
    if (a.kind === 'date') expect(75 + gainAfter(500, a.days)).toBeCloseTo(85, 1);
    expect(arrival(75, 85, 200)).toMatchObject({ kind: 'never' });
    expect(arrival(75, 85, -200).kind).toBe('away'); expect(arrival(85, 85, 200).kind).toBe('here');
  });
  it('avis et objectif', () => {
    expect(advice(75, 184, 300, 78).tone).toBe('good'); expect(advice(75, 184, 500, 80).tone).toBe('push'); expect(advice(75, 184, 900, 85).tone).toBe('fast');
    expect(advice(63, 184, -300, 60).tone).toBe('low');
    expect(canApply(75, 85, 300, 'good')).toBe(true); expect(canApply(75, 85, -300, 'good')).toBe(false); expect(canApply(75, 85, 900, 'fast')).toBe(false);
  });
});

describe('plante', () => {
  it('ne perd jamais rien et suit la maquette', () => {
    let l = 0, f = 0;
    for (let d = 0; d < 200; d++) { const p = plantAt(d); expect(p.leaves).toBeGreaterThanOrEqual(l); expect(p.flowers).toBeGreaterThanOrEqual(f); l = p.leaves; f = p.flowers; }
    expect(l).toBe(LEAF_DAYS.length); expect(f).toBe(FLOWER_DAYS.length); expect(plantAt(200).next).toBeNull();
    expect(plantAt(14).leaves).toBe(6); expect(plantAt(30).name).toBe('En fleur');
  });
  it('compte les jours une fois, sans exiger qu\'ils se suivent, ni compter demain', () => {
    const m = (date: string) => ({ date }) as any;
    const p = plantOf({ meals: [m('2026-12-01'), m('2026-12-01'), m('2026-12-24')], sessions: [m('2026-12-10')], workouts: [m('2026-12-20')] }, '2026-12-23');
    expect(p).toMatchObject({ days: 3, leaves: 2, todayDone: false });
    expect(nextText(plantAt(4, true))!.title).toBe('Prochaine feuille demain');
    expect(nextText(plantAt(4))!.title).toBe('Prochaine feuille aujourd\'hui');
  });
});

describe('objectif atteint', () => {
  const g = (startKg: number, nowKg: number, targetKg: number) => ({ startKg, nowKg, targetKg });
  it('se fête à la hausse comme à la baisse, jamais avant', () => {
    expect(celebrates(g(75, 75, 70), -0.3)).toBe(false); expect(celebrates(g(75, 72, 70), -0.3)).toBe(false); expect(celebrates(g(75, 69.8, 70), -0.3)).toBe(true);
    expect(celebrates(g(73, 80, 85), 0.5)).toBe(false); expect(celebrates(g(73, 85.2, 85), 0.5)).toBe(true);
    expect(celebrates(g(80, 72, 75), 0.3)).toBe(false); expect(celebrates(g(75, 75, 75), 0)).toBe(false);
  });
  it('donne une date positive en perte de poids', () => {
    const p = { age: 25, sex: 'male', weightKg: 75, heightCm: 180, targetKg: 70, activity: 1.4, gainKgPerWeek: -0.5 } as any;
    expect(goalInfo(p, [{ id: 'a', date: '2026-12-20', weightKg: 75 }] as any).etaWeeks).toBe(10);
  });
});
