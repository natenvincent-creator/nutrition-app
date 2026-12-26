import { describe, expect, it } from 'vitest';
import { HOLDS, aimText, holdValue, isHold, repLabel } from '../src/data/holds';
import { READY } from '../src/data/readySessions';
import { LIFT_INFO } from '../src/data/liftInfo';

describe('tenues en secondes', () => {
  it('le gainage latéral est une durée, pas des répétitions', () => {
    expect(isHold('side-plank')).toBe(true);
    expect(aimText('side-plank', 3, 20)).toBe('3 × 20 s / côté');
    expect(repLabel('crunch', 12)).toBe('12 rép.');
  });
  it('un ancien « 10 reps » de gainage devient la durée conseillée', () => {
    expect(holdValue('plank', 10)).toBe(HOLDS.plank);
    expect(holdValue('plank', 45)).toBe(45);
    expect(holdValue('crunch', 10)).toBe(10);
  });
  it('les séances prêtes n\'utilisent que des exercices connus, et les tenues en secondes', () => {
    for (const r of READY) for (const [id, , n] of r.ex) { expect(LIFT_INFO[id], id).toBeTruthy(); if (isHold(id)) expect(n).toBeGreaterThanOrEqual(15); }
    expect(READY.filter((r) => r.zone === 'Abdos').length).toBeGreaterThanOrEqual(3);
  });
});
