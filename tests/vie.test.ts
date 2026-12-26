import { describe, expect, it, vi } from 'vitest';
vi.mock('react-native-svg', () => ({ default: 'Svg', G: 'G', Path: 'Path' }));
vi.mock('react-native', () => ({ View: 'View', Text: 'Text', Image: 'Image', StyleSheet: { create: (x: unknown) => x, absoluteFill: {} }, Platform: { OS: 'android', select: (x: any) => x.android } }));
import { Ch, Lieu, Vie } from '../src/vie/moteur';
import { ENNUIS, Scene, atGlass, filer, isAsleep, jouer, reveil } from '../src/vie/scenes';
import { pointe, tracer } from '../src/vie/doigt';
import { QUESTION } from '../src/vie/scenes';
import { IDLE, holdAwake, nextMove } from '../src/vie/activite';

const lieu = (W: number, H: number): Lieu => ({ W, H, safeTop: 30, floor: H - 54, lens: H - 66, home: { x: 46, y: H - 88, r: 15.4 } });
const seeded = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const play = (o: Vie, max: number, stop = () => false) => { let t = 0; while (o.busy && t < max && !stop()) { o.step(1 / 60); t += 1 / 60; for (const k of Object.keys(o.ch) as Ch[]) if (!Number.isFinite(o.v(k))) throw new Error(`${k} à ${t}`); } return t; };

describe('scènes d\'Olos', () => {
  for (const [W, H] of [[360, 640], [390, 844], [430, 932]]) for (const s of [...ENNUIS, 'gourmand'] as Scene[])
    it(`${s} finit chez lui, en moins de 16 s (${W} × ${H})`, () => {
      const o = new Vie(lieu(W, H), 'ok', false, seeded()); o.run(jouer(o, s, { text: 'Gourmand aujourd\'hui…' })); let out = 0;
      const t = play(o, 30, () => { if (o.v('x') < 0 || o.v('x') > W) out++; return false; });
      expect(t).toBeLessThan(16); expect(out).toBe(0);
      expect(Math.hypot(o.v('x') - 46, o.v('y') - (H - 88))).toBeLessThan(3); expect(Math.abs(o.v('r') - 15.4)).toBeLessThan(1.5); expect(o.fly).toBeNull(); expect(o.line).toBeNull();
    });
  it('la veille prend l\'écran, pose sa question, puis il s\'endort sans jamais repartir seul', () => {
    const o = new Vie(lieu(390, 844), 'ok', false, seeded()); o.run(jouer(o, 'veille'));
    play(o, 30, () => o.word.k >= 1); expect(o.word.k).toBe(1); expect(atGlass(o)).toBe(true); expect(o.v('veil')).toBeGreaterThan(0.8);
    play(o, 40, () => isAsleep(o)); expect(isAsleep(o)).toBe(true); play(o, 5); expect(o.busy).toBe(true);
    o.run((function* () { yield* reveil(o, 'Ah, te revoilà.'); yield* o.goHome(); })()); expect(play(o, 10)).toBeLessThan(6); expect(o.v('veil')).toBeLessThan(0.1);
  });
  it('un toucher au milieu d\'un jeu le renvoie chez lui en moins d\'une demi-seconde', () => {
    const o = new Vie(lieu(390, 844), 'ok', false, seeded()); o.run(jouer(o, 'luciole')); play(o, 4); o.run(filer(o)); expect(play(o, 3)).toBeLessThan(0.55);
  });
});

describe('écriture au doigt', () => {
  for (const W of [320, 390, 430]) it(`tient dans l'écran, dans l'ordre, jamais deux fois pareille (${W})`, () => {
    const rnd = seeded(); const a = tracer(QUESTION, W, 200, rnd), b = tracer(QUESTION, W, 200, rnd);
    for (const e of [a, b]) for (const q of e.bouts) { expect(q.x1).toBeGreaterThan(W * 0.04); expect(q.x1).toBeLessThan(W * 0.96); expect(q.w).toBeGreaterThan(3); }
    expect(a.bouts.every((q, i) => !i || q.at >= a.bouts[i - 1].at)).toBe(true); expect(a.bouts.at(-1)!.at).toBe(1); expect(a.gouttes.length).toBeGreaterThan(2);
    expect(a.bouts[40].x1).not.toBe(b.bouts[40].x1); expect(pointe(a, 1)).toEqual({ x: a.bouts.at(-1)!.x1, y: a.bouts.at(-1)!.y1 });
  });
});

describe('quand il se manifeste', () => {
  const H = IDLE.hour;
  it('rien tant que tu touches l\'écran', () => expect(nextMove(10000, H, H)).toBeNull());
  it('un jeu après 20 s, pas deux coup sur coup', () => { expect(nextMove(21000, H, 0)).toBe('ennui'); expect(nextMove(40000, 20000, 0)).toBeNull(); });
  it('la veille à 2 min, une fois par heure', () => { expect(nextMove(121000, 1000, H)).toBe('veille'); expect(nextMove(121000, 1000, H - 1)).toBeNull(); });
  it('l\'écran n\'est retenu que si la veille est attendue', () => { expect(holdAwake(60000, H)).toBe(true); expect(holdAwake(60000, 1000)).toBe(false); expect(holdAwake(200000, H)).toBe(false); });
});
