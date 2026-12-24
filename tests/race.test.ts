import { describe, expect, it } from 'vitest';
import { cleanName, lastWeek, race, readCode, Runner, sharedDays, showCode, spanOf, standing, targetOf } from '../src/lib/race';
const D = '2026-12-24'; // jeudi
const r = (id: string, goal: number, days: string[], me = false): Runner => ({ id, name: me ? 'Toi' : id, goal, me, days: Object.fromEntries(days.map((d) => [d, 1])) });
const W = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'];
describe('course entre amis', () => {
  it('semaine du lundi au dimanche, mois complet', () => { expect(spanOf('week', D)).toEqual({ from: '2026-12-21', to: '2026-12-27' }); expect(spanOf('month', '2027-02-03')).toEqual({ from: '2027-02-01', to: '2027-02-28' }); expect(targetOf(4, 'month', D)).toBe(18); });
  it('chacun contre son objectif, même rang à égalité', () => {
    const l = race([r('moi', 4, W.slice(0, 2), true), r('Léo', 3, W.slice(0, 3)), r('Sarah', 2, [W[0]]), r('Malik', 3, ['2026-12-20'])], 'week', D);
    expect(l.map((x) => [x.name, x.rank])).toEqual([['Léo', 1], ['Toi', 2], ['Sarah', 2], ['Malik', 4]]);
  });
  it('dit combien il manque pour passer devant', () => {
    expect(standing(race([r('moi', 4, [W[0]], true), r('Sarah', 4, W.slice(0, 2))], 'week', D), 'week')).toEqual({ title: 'Tu es deuxième', sub: 'Encore 2 séances pour passer devant Sarah.' });
    expect(standing(race([r('moi', 4, W.slice(0, 2), true), r('Léo', 3, W.slice(0, 3))], 'week', D), 'week').sub).toBe('Encore 2 séances pour rejoindre Léo.');
    expect(standing(race([r('moi', 3, W, true), r('Léo', 3, W)], 'week', D), 'week')).toEqual({ title: 'Vous êtes à égalité en tête', sub: 'Ton objectif est tenu cette semaine : 4 séances sur 3.' });
    expect(standing(race([r('moi', 3, [], true), r('Léo', 3, [])], 'week', D), 'week').title).toBe('Tout le monde est au départ');
    expect(standing(race([r('moi', 3, [], true)], 'week', D), 'week').title).toBe('Ta course est prête');
  });
  it('résultat de la semaine passée', () => { expect(lastWeek([r('moi', 2, ['2026-12-15'], true), r('Léo', 2, ['2026-12-16'])], D)).toBe("La semaine dernière, toi et Léo en tête avec 50 % de l'objectif."); expect(lastWeek([r('moi', 2, W, true), r('Léo', 2, W)], D)).toBeNull(); });
  it('n\'envoie que des dates et des nombres, sur 45 jours', () => { expect(sharedDays([{ date: D, title: 'Push', kcal: 300 }, { date: D }, { date: '2026-10-01' }, { date: '2026-12-25' }] as any, D)).toEqual({ [D]: 2 }); });
  it('codes et prénoms', () => { expect(readCode(' k7m-4qx ')).toBe('K7M4QX'); expect(showCode('K7M4QX')).toBe('K7M 4QX'); expect(cleanName('Zoé@site.com 3')).toBe('Zoésitecom '); });
});
