import { describe, expect, it, vi } from 'vitest';
vi.mock('react-native-svg', () => Object.fromEntries(['default', 'Svg', 'G', 'Path', 'Ellipse', 'Circle', 'Rect', 'Line', 'Defs', 'LinearGradient', 'RadialGradient', 'Stop', 'ClipPath', 'Mask', 'Polygon', 'Polyline', 'Text', 'SvgXml', 'Use', 'Symbol', 'Image'].map((k) => [k, k])));
vi.mock('react-native', () => ({ View: 'View', Text: 'Text', Image: 'Image', StyleSheet: { create: (x: unknown) => x, absoluteFill: {} }, Platform: { OS: 'android', select: (x: any) => x.android } }));
vi.mock('../src/foodIcons', () => ({ foodCategory: () => 'plat' }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
import { Ch, Lieu, Vie } from '../src/vie/moteur';
import { MOMENTS_GRANDS, MOMENTS_PETITS, Moment } from '../src/vie/moments';
import { filer, jouer } from '../src/vie/scenes';
import { Carnet, Vu, apresRepas, grandMoment, noter, petitMoment, seanceAVenir } from '../src/lib/olosMoments';
import { feelOf, nextKg } from '../src/lib/feel';
import { birthOf } from '../src/lib/birthday';
import { DEFAULT_PROFILE } from '../src/db';

const lieu = (W: number, H: number): Lieu => ({ W, H, safeTop: 30, floor: H - 54, lens: H - 66, home: { x: 46, y: H - 88, r: 15.4 } });
const seeded = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const play = (o: Vie, max: number, each = () => {}) => { let t = 0; while (o.busy && t < max) { o.step(1 / 60); t += 1 / 60; each(); for (const k of Object.keys(o.ch) as Ch[]) if (!Number.isFinite(o.v(k))) throw new Error(`${k} à ${t}`); } return t; };
const args = { text: 'Trois couleurs.', kg: 80, was: 77.5, name: 'Développé couché', lignes: ['Ta semaine :', 'Quatre séances.', 'On continue.'], suites: [{ kg: 82.5, text: 'On monte.' }, { kg: null, text: 'On continue.' }, { kg: 77.5, text: 'On baisse.' }] };

describe('moments', () => {
  for (const [W, H] of [[360, 640], [430, 932]]) for (const s of [...MOMENTS_GRANDS, ...MOMENTS_PETITS] as Moment[]) for (const r of s === 'soir' || s === 'seance' ? [0, 1, 2, -1] : [0])
    it(`${s} ${r} se termine chez lui, tout rangé (${W} × ${H})`, () => {
      const o = new Vie(lieu(W, H), 'ok', false, seeded()); let said = 0; o.run(jouer(o, s, args));
      const t = play(o, 60, () => { if (o.panneau?.choix && r >= 0) o.answer = r; if (o.line) { said++; expect(o.line.y).toBeGreaterThan(40); expect(o.line.y).toBeLessThan(H - 40); } if (o.waiting && o.T > 24) o.tapped = true; });
      expect(t).toBeLessThan(45); expect(said).toBeGreaterThan(s === 'mot' ? -1 : 30); expect(o.deco).toEqual({}); expect(o.panneau).toBeNull(); expect(o.line).toBeNull(); expect(o.large).toBe(false);
      expect(Math.hypot(o.v('x') - 46, o.v('y') - (H - 88))).toBeLessThan(3); expect(o.v('band')).toBeLessThan(0.1); expect(o.v('veil')).toBeLessThan(0.05);
      if (MOMENTS_PETITS.includes(s as any)) expect(t).toBeLessThan(16);
    });
  it('fermé au milieu, il rentre et range tout', () => { for (const s of MOMENTS_GRANDS) { const o = new Vie(lieu(390, 844), 'ok', false, seeded()); o.run(jouer(o, s, args)); play(o, 4); o.run(filer(o)); expect(play(o, 3)).toBeLessThan(0.6); expect(o.deco).toEqual({}); expect(o.panneau).toBeNull(); } });
});

const at = (d: string, h: number) => new Date(`${d}T${String(h).padStart(2, '0')}:10:00`), empty = (): Carnet => ({ vus: {} });
const meal = (id: string, date: string, name = 'Riz', m = 'lunch', kcal = 500) => ({ id, date, name, meal: m, grams: 100, kcal, protein: 20, carbs: 50, fat: 5 }) as any;
const ses = (id: string, date: string, kg: number, more = {}) => ({ id, date, title: 'Haut', minutes: 50, kcal: 300, exercises: [{ exerciseId: 'bench', name: 'Développé couché', sets: [{ reps: 8, weightKg: kg }, { reps: 8, weightKg: kg }] }], ...more }) as any;
const vu = (now: Date, o: Partial<Vu> = {}): Vu => ({ now, sessions: [], meals: [], checkins: [], weighIns: [], workouts: [], profile: DEFAULT_PROFILE, settings: { reviewDone: '2099-01-01' } as any, programs: [], water: 1, ...o });

describe('quand un moment arrive', () => {
  const D = '2026-11-18';
  it('rien sans raison', () => { expect(grandMoment(vu(at(D, 10)), empty())).toBeNull(); });
  it('un record battu la veille, une seule fois', () => {
    const v = vu(at(D, 10), { sessions: [ses('a', '2026-11-10', 77.5), ses('b', '2026-11-17', 80)] }), x = grandMoment(v, empty())!;
    expect(x.scene).toBe('record'); expect(x.args).toMatchObject({ kg: 80, was: 77.5 }); const c = noter(empty(), x, true, v.now); expect(grandMoment(v, c)?.scene).not.toBe('record');
  });
  it('un retour après trois jours, pas après deux', () => { const m = (d: string) => vu(at(D, 10), { meals: [meal('1', d)] }); expect(grandMoment(m('2026-11-15'), empty())?.scene).toBe('retour'); expect(grandMoment(m('2026-11-16'), empty())).toBeNull(); });
  it('Noël et anniversaire une fois par an', () => {
    const n = grandMoment(vu(at('2026-12-25', 9)), empty())!; expect(n.scene).toBe('noel'); expect(grandMoment(vu(at('2026-12-25', 9)), noter(empty(), n, true, at('2026-12-25', 9)))).toBeNull();
    expect(grandMoment(vu(at(D, 9), { profile: { ...DEFAULT_PROFILE, about: { birth: '11-18' } } as any }), empty())?.scene).toBe('anniversaire');
  });
  it('le rituel du soir : après 20 h, si la journée a été notée et qu\'aucune question n\'a été posée', () => {
    const m = [meal('1', D)]; expect(grandMoment(vu(at(D, 21), { meals: m }), empty())?.scene).toBe('soir'); expect(grandMoment(vu(at(D, 19), { meals: m }), empty())).toBeNull();
    expect(grandMoment(vu(at(D, 21), { meals: m, settings: { reviewDone: '2099-01-01', askedOn: D } as any }), empty())).toBeNull();
    expect(grandMoment(vu(at(D, 21), { meals: m }), { vus: { soir: '2026-11-17' }, passe: 3 })).toBeNull(); expect(grandMoment(vu(at(D, 21), { meals: m }), { vus: { soir: '2026-11-17' }, passe: 0 })?.scene).toBe('soir');
  });
  it('la question sur la séance de la veille annonce la charge qui sera vraiment proposée', () => {
    const s = [ses('b', '2026-11-17', 80)], q = seanceAVenir({ now: at(D, 10), sessions: s, programs: [] })!; expect(q.args.suites!.map((x) => x.kg)).toEqual([82.5, null, 77.5]); expect(seanceAVenir({ now: at(D, 10), sessions: [{ ...s[0], feel: 0 }], programs: [] })).toBeNull();
    const p = [{ id: 'p', name: 'Haut', exercises: [{ exerciseId: 'bench', name: 'x', sets: 2, reps: 8 }] }] as any; expect(seanceAVenir({ now: at(D, 10), sessions: s, programs: p })!.args.suites!.map((x) => x.kg)).toEqual([82.5, 82.5, 80]);
  });
  it('deux petites scènes par jour, espacées', () => {
    const v = vu(at(D, 9)), x = petitMoment(v, empty())!; expect(x.scene).toBe('matin'); const c = noter(empty(), x, false, v.now); expect(petitMoment(vu(at(D, 10)), c)).toBeNull(); expect(petitMoment(vu(at(D, 13), { meals: [meal('1', D, 'Riz', 'breakfast')] }), c)?.scene).toBe('midi'); expect(petitMoment(vu(at(D, 23)), { ...c, petit: { day: D, n: 2, at: 0 } })).toBeNull();
  });
  it('se souvient de la réponse de la veille', () => { expect(petitMoment(vu(at(D, 7)), { vus: {}, humeur: { day: '2026-11-17', v: 2 } })?.args.text).toMatch(/Rien d'urgent/); });
  it('assiette colorée et œufs', () => {
    const a = [meal('1', D, 'Tomate'), meal('2', D, 'Carottes râpées'), meal('3', D, 'Brocoli')]; expect(apresRepas(new Set(['1', '2']), a, empty(), D)?.args.couleurs).toHaveLength(3); expect(apresRepas(new Set(['1', '2', '3']), a, empty(), D)).toBeNull();
    expect(apresRepas(new Set(['1', '2']), [meal('1', '2026-11-16', 'Œuf dur'), meal('2', '2026-11-17', 'Oeufs brouillés'), meal('3', D, 'Œuf')], empty(), D)?.scene).toBe('complice');
  });
});

describe('ressenti et charge', () => {
  it('monte, tient ou baisse', () => { expect(nextKg(80, true)).toBe(82.5); expect(nextKg(80, false)).toBe(80); expect(nextKg(80, false, 1)).toBe(82.5); expect(nextKg(80, true, -1)).toBe(80); expect(nextKg(80, false, -1)).toBe(77.5); expect(nextKg(10, false, -1)).toBe(10); expect(nextKg(0, true, 1)).toBe(0); });
  it('seule la dernière séance compte', () => { expect(feelOf([ses('a', '2026-11-10', 80, { feel: -1 }), ses('b', '2026-11-17', 80)], 'bench')).toBeUndefined(); });
  it('anniversaire', () => { expect(birthOf('14/07')).toBe('07-14'); expect(birthOf('31/02')).toBeUndefined(); expect(birthOf('')).toBeUndefined(); });
});
