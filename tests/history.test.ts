import { describe, expect, it } from 'vitest';
import { fillOf, monthCells, sessionNote, sessionRecords, sessionZone, setsText, shiftMonth } from '../src/lib/history';
import { Session } from '../src/types';

const S = (id: string, date: string, ex: [string, number[], number][]): Session => ({ id, date, title: 'Séance', minutes: 60, kcal: 300, exercises: ex.map(([e, reps, kg]) => ({ exerciseId: e, name: e, sets: reps.map((r) => ({ reps: r, weightKg: kg })) })) });

describe('historique', () => {
  it('compte biceps et triceps ensemble', () => {
    expect(sessionZone(S('a', '2026-12-01', [['curl-bar', [10, 10], 20], ['tri-ext', [10, 10], 20], ['bench', [8, 8, 8], 60]]))).toBe('Bras');
    expect(sessionZone(S('b', '2026-12-01', []))).toBe('Autre');
  });
  it('trouve les records sans compter la première fois ni une charge enfin notée', () => {
    const r = sessionRecords([S('c', '2026-12-09', [['bench', [8], 65], ['row-bar', [8], 40]]), S('a', '2026-12-01', [['bench', [8], 60], ['row-bar', [8], 0]]), S('d', '2026-12-12', [['bench', [12], 65]])]);
    expect([...(r.get('c') ?? [])]).toEqual(['bench']);
    expect(r.has('a')).toBe(false); expect(r.has('d')).toBe(false);
  });
  it('écrit les séries en clair', () => {
    const e = (reps: number[], kg: number) => S('x', '2026-12-01', [['bench', reps, kg]]).exercises[0];
    expect(setsText(e([10, 10, 10], 8), false)).toBe('3 × 10, 8 kg');
    expect(setsText(e([10, 8], 2.5), false)).toBe('2 × 8 à 10, 2,5 kg');
    expect(setsText(e([10], 0), true)).toBe('1 × 10, poids du corps');
    expect(setsText(e([10], 0), false)).toBe('1 × 10, charge non notée');
  });
  it('range le mois à partir du lundi', () => {
    const d = monthCells('2026-12');
    expect(d.slice(0, 2)).toEqual([null, '2026-12-01']); expect(d.length).toBe(32);
    expect(shiftMonth('2026-12', 1)).toBe('2027-01'); expect(shiftMonth('2027-01', -1)).toBe('2026-12');
  });
  it('remplit le bocal selon le volume du mois', () => {
    const a = S('a', '2026-12-01', [['bench', [10], 100]]), b = S('b', '2026-12-02', [['bench', [10], 0]]);
    expect(fillOf(a, [a, b])).toBeCloseTo(0.95); expect(fillOf(b, [a, b])).toBe(0.25);
  });
  it('signale d’abord les charges manquantes, sinon compare à la séance d’avant', () => {
    const a = S('a', '2026-12-01', [['bench', [10], 50]]), b = S('b', '2026-12-05', [['bench', [10], 60]]);
    expect(sessionNote(b, [a, b], 1, 2)).toContain('2 charges');
    expect(sessionNote(b, [a, b], 1, 0)).toContain('20 % de plus');
  });
});
