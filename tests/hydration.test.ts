import { describe, expect, it } from 'vitest';
import { paceMl, preSessionMl, waterByPeriod, waterHour } from '../src/lib/hydration';

const mk = (hour: number, ml: number) => { const d = new Date(); d.setHours(hour, 0, 0, 0); return { id: 'abc' + d.getTime().toString(36), date: 'x', ml }; };
describe('hydratation', () => {
  it('lit l\'heure dans l\'identifiant', () => { expect(waterHour(mk(10, 200))).toBe(10); });
  it('ignore les identifiants sans heure', () => { expect(waterHour({ id: 'legacy', date: 'x', ml: 1 })).toBeNull(); });
  it('range l\'eau par tranche', () => {
    const r = waterByPeriod([mk(8, 200), mk(10, 300), mk(10, 100), { id: 'legacy', date: 'x', ml: 250 }]);
    expect(r.out).toEqual([200, 400, 0, 0, 0]); expect(r.unknown).toBe(250);
  });
  it('avant l\'effort : 5 à 7 mL/kg', () => { expect(preSessionMl(73)).toEqual([365, 510]); });
  it('rythme : 0 le matin, objectif le soir', () => { expect(paceMl(3000, 7)).toBe(0); expect(paceMl(3000, 22)).toBe(3000); });
});
