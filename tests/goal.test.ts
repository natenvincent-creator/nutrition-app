import { describe, expect, it } from 'vitest';
import { canLose, defaultRate, goalIssue, kindOf, lowestKg, pacesFor, targetFor } from '../src/lib/goal';
import { bmr, dailyTargets, floored, kcalFloor, tdee } from '../src/lib/nutrition';
import { goalInfo, trackLook, weekTips } from '../src/lib/suivi';
import { celebrates, voyage, weekAdvice } from '../src/lib/voyage';
import { buildReview } from '../src/lib/weeklyReview';
import { moodFor } from '../src/lib/pace';
import { behindLine, coachTip } from '../src/services/coach';
import { scoreProduct } from '../src/lib/productScore';

const P = { age: 28, sex: 'male', weightKg: 85, heightCm: 180, targetKg: 78, activity: 1.5, gainKgPerWeek: -0.5 } as any;
const KEEP = { ...P, targetKg: 85, gainKgPerWeek: 0 }, GAIN = { ...P, targetKg: 92, gainKgPerWeek: 0.5 };
const day = (n: number) => { const d = new Date('2026-12-20T12:00:00'); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
const weigh = (rate: number) => [28, 21, 14, 7, 0].map((n) => ({ id: `${n}`, date: day(n), weightKg: 85 - (rate * n) / 7 }));
const eat = (kcal: number) => Array.from({ length: 7 }, (_, i) => ({ id: `${i}`, date: day(i), meal: 'lunch', name: 'x', grams: 1, kcal, protein: 180, carbs: 1, fat: 1 }));
const review = (profile: any, rate: number, kcal: number) => buildReview(day(0), { profile, meals: eat(kcal) as any, sessions: [], workouts: [], weighIns: weigh(rate), checkins: [] }).proposal;

describe('choisir son objectif', () => {
  it('lit la direction dans le rythme', () => { expect([P, KEEP, GAIN].map(kindOf)).toEqual(['loss', 'keep', 'gain']); });
  it('limite la perte à 1 % du poids par semaine', () => {
    expect(pacesFor('loss', 85).map((x) => x.rate)).toEqual([-0.25, -0.5, -0.75]);
    expect(pacesFor('loss', 60).map((x) => x.rate)).toEqual([-0.25, -0.5]);
    expect(defaultRate('loss', 45)).toBe(-0.25); expect(defaultRate('gain', 70)).toBe(0.5); expect(defaultRate('keep', 70)).toBe(0);
  });
  it('refuse la perte aux mineurs et sous un poids sain', () => {
    expect(canLose({ ...P, age: 17 })).toBe(false); expect(goalIssue({ ...P, age: 17 })).toMatch(/médecin/);
    expect(goalIssue({ ...P, targetKg: 55 })).toMatch(/trop bas/); expect(goalIssue({ ...P, targetKg: lowestKg(180) })).toBeNull();
    expect(goalIssue({ ...P, targetKg: 90 })).toMatch(/sous/); expect(goalIssue({ ...GAIN, targetKg: 80 })).toMatch(/au-dessus/); expect(goalIssue(KEEP)).toBeNull();
  });
  it('propose un poids visé dans le bon sens', () => { expect(targetFor('loss', GAIN)).toBe(80); expect(targetFor('gain', P)).toBe(90); expect(targetFor('keep', P)).toBe(85); expect(targetFor('loss', P)).toBe(78); });
});

describe('cibles', () => {
  it('baisse, garde ou monte les calories', () => {
    expect(dailyTargets(KEEP).kcal).toBe(Math.round(tdee(KEEP))); expect(dailyTargets(P).kcal).toBe(Math.round(tdee(P) - 550)); expect(dailyTargets(GAIN).kcal).toBe(Math.round(tdee(GAIN) + 550));
  });
  it('garde les protéines hautes en perte, sans exagérer pour un grand poids', () => { expect(dailyTargets(P).protein).toBe(187); expect(dailyTargets(KEEP).protein).toBe(170); expect(dailyTargets({ ...P, weightKg: 130 }).protein).toBe(192); });
  it('ne descend jamais sous le minimum du corps', () => {
    const f = { age: 40, sex: 'female', weightKg: 62, heightCm: 160, targetKg: 55, activity: 1.2, gainKgPerWeek: -0.5 } as any;
    expect(floored(f)).toBe(true); expect(dailyTargets(f).kcal).toBe(kcalFloor(f)); expect(kcalFloor(f)).toBeGreaterThanOrEqual(Math.round(bmr(f)));
    expect(dailyTargets(f, 300).kcal).toBe(kcalFloor(f) + 300);
  });
});

describe('suivi de la semaine', () => {
  it('juge le rythme selon l\'objectif', () => {
    expect(goalInfo(P, weigh(-0.5)).onTrack).toBe('ok'); expect(goalInfo(P, weigh(0.3)).onTrack).toBe('wrong');
    expect(goalInfo(KEEP, weigh(0)).onTrack).toBe('ok'); expect(trackLook(goalInfo(KEEP, weigh(0))).label).toBe('Stable'); expect(trackLook(goalInfo(KEEP, weigh(0.6))).text).toMatch(/monte/);
    expect(trackLook(goalInfo(P, weigh(-1.4))).text).toMatch(/muscle/);
  });
  it('en perte : retire si ça stagne malgré l\'objectif tenu, ajoute si ça va trop vite', () => {
    const t = dailyTargets(P).kcal;
    const a = review(P, 0, t); expect(a.state).toBe('change'); expect(a.deltaKcal).toBeLessThan(0); expect(a.reason).toMatch(/je retire/);
    const b = review(P, -1.3, t); expect(b.deltaKcal).toBeGreaterThan(0); expect(b.reason).toMatch(/plus vite/);
    const c = review(P, 0, t + 500); expect(c.state).toBe('keep'); expect(c.reason).toMatch(/au-dessus/);
  });
  it('en perte, ne propose jamais moins que le minimum', () => {
    const low = { ...P, kcalAdjust: -900 }; const p = review(low, 0, dailyTargets(low).kcal);
    expect(p.state).toBe('keep'); expect(p.reason).toMatch(/au plus bas/);
  });
  it('en maintien, conseille sans parler d\'objectif atteint', () => {
    const o = (rate: number, kcal: number) => weekAdvice({ profile: KEEP, meals: eat(kcal) as any, sessions: [], workouts: [], weighIns: weigh(rate), checkins: [] }, day(-1), new Date('2026-12-21T12:00:00'));
    expect(o(0, dailyTargets(KEEP).kcal).kind).toBe('ok'); const up = o(0.5, dailyTargets(KEEP).kcal); expect(up.kind).toBe('change'); expect(up.delta).toBeLessThan(0); expect(up.text).toMatch(/garder ton poids/);
    const v = voyage(KEEP, goalInfo(KEEP, weigh(0.02))); expect(v.stops.every((s) => Math.abs(s.kg - 85) < 0.2)).toBe(true);
  });
  it('ne pousse pas à manger quand on veut perdre', () => {
    const w = { days: 7, kcal: 1700, protein: 180, sessions: 4, volume: 0, sleep: 8 } as any;
    const txt = weekTips(w, w, P, goalInfo(P, [])).map((t) => t.text).join(' '); expect(txt).not.toMatch(/beurre de cacahuète|prise de masse/); expect(txt).toMatch(/plus bas/);
  });
});

it('ne fête pas un objectif quand on choisit de garder son poids', () => { expect(celebrates({ startKg: 86.6, nowKg: 84.9, targetKg: 85 }, 0)).toBe(false); expect(celebrates({ startKg: 86.6, nowKg: 84.9, targetKg: 85 }, -0.5)).toBe(true); });

describe('Olos et les produits', () => {
  it('ne gronde pas quelqu\'un qui mange peu en perte', () => {
    expect(moodFor(0.2, 21, 'loss')).toBe('ok'); expect(moodFor(1.2, 21, 'loss')).toBe('late'); expect(moodFor(0.2, 21, 'keep')).toBe('late'); expect(moodFor(0.2, 21)).toBe('angry');
    expect(behindLine('late', -200)).toMatch(/au-dessus/); expect(coachTip({ kcal: 1000, protein: 180 } as any, { kcal: 2000, protein: 187 } as any, 'loss')).not.toMatch(/dense/);
  });
  it('note un aliment selon l\'objectif', () => {
    const s = (kcal: number, goal: any) => scoreProduct({ nutri: 'b', kcal, protein: 2, goal }).parts[3];
    expect(s(40, 'loss').pts!).toBeGreaterThan(s(40, 'gain').pts!); expect(s(400, 'loss').pts!).toBeLessThan(s(400, 'gain').pts!); expect(s(40, 'loss').label).toBe('Ta perte de poids');
  });
});
