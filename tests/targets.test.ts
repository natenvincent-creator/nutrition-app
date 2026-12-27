import { describe, expect, it } from 'vitest';
import { burnedOn, planTargets, targetAvg, targetOn } from '../src/lib/targets';
import { dailyTargets } from '../src/lib/nutrition';
import { DEFAULT_PROFILE } from '../src/db';

const p = { ...DEFAULT_PROFILE };
const ses = (date: string, kcal: number) => ({ id: date, date, title: 'Haut du corps', minutes: 50, kcal, exercises: [] });
const sessions = [ses('2026-12-20', 300), ses('2026-12-22', 320), ses('2026-12-24', 310)];

describe('objectifs de calories : une seule source', () => {
  it('un jour de repos vaut dailyTargets, un jour de séance ajoute les calories brûlées', () => {
    expect(targetOn(p, '2026-12-21', sessions).kcal).toBe(dailyTargets(p).kcal);
    expect(targetOn(p, '2026-12-22', sessions).kcal).toBe(dailyTargets(p, 320).kcal);
  });
  it('les séances et le sport du jour sont comptés ensemble', () => {
    expect(burnedOn('2026-12-22', sessions, [{ id: 'w', date: '2026-12-22', exerciseId: 'run', name: 'Course', minutes: 30, kcal: 250 }])).toBe(570);
  });
  it('la moyenne d\'une période est la moyenne des objectifs de chaque jour', () => {
    const days = ['2026-12-21', '2026-12-22'];
    const a = targetAvg(p, days, sessions), x = targetOn(p, days[0], sessions).kcal, y = targetOn(p, days[1], sessions).kcal;
    expect(a.kcal).toBe(Math.round((x + y) / 2));
  });
  it('Mon plan : repos et séance viennent de la même fonction que le conseil de Progrès', () => {
    const pt = planTargets(p, sessions);
    expect(pt.rest.kcal).toBe(dailyTargets(p).kcal);
    expect(pt.training!.kcal).toBeGreaterThan(pt.rest.kcal);
    expect(planTargets(p, sessions, false).training).toBeNull();
    expect(planTargets(p, []).training).toBeNull();
  });
});

import { buildReview } from '../src/lib/weeklyReview';
import { goalInfo, weekScore, weekStats } from '../src/lib/suivi';
import { lastDays } from '../src/lib/progress';

describe('scores : le bilan hebdo et Mes chiffres calculent pareil sur la même période', () => {
  it('même semaine, même score', () => {
    const end = '2026-12-20', days = lastDays(7, end);
    const meals: any[] = days.map((d, i) => ({ id: 'm' + i, date: d, meal: 'lunch', name: 'x', grams: 100, kcal: 3000, protein: 140, carbs: 350, fat: 90 }));
    const weighIns = [{ id: 'a', date: '2026-12-14', weightKg: 73 }, { id: 'b', date: '2026-12-20', weightKg: 73.3 }];
    const r = buildReview(end, { profile: p, meals, sessions, workouts: [], weighIns, checkins: [] });
    const g = goalInfo(p, weighIns), w = weekStats(end, meals, sessions, []);
    expect(r.score).toBe(weekScore(w, p, g, targetAvg(p, days, sessions, [])).total);
  });
});
