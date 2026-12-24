import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
vi.mock('../src/foodIcons', () => ({ foodCategory: () => 'plat' }));
import { LIFTS } from '../src/data/exercises';
import { DaysPerWeek, daysFor, planExercises, readyProgram } from '../src/data/readyPrograms';
import { ReadyGear } from '../src/data/readySessions';
import { cyclePrograms } from '../src/lib/cycle';
import { likelyTrainingDay, programFor } from '../src/lib/plan';
import { dropPlan, dueOn, nextInPlan, nextMonday, planWeek, programDays, startPlan } from '../src/lib/programWeek';
import { setsPerMuscle } from '../src/lib/sessionReview';
import { Program, Session } from '../src/types';

const TH = '2026-12-24', MON = '2026-12-28';
beforeAll(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${TH}T10:00:00`)); });
afterAll(() => { vi.useRealTimers(); });
const at = (d: string) => vi.setSystemTime(new Date(`${d}T10:00:00`));
let n = 0; const id = () => `x${n++}`;
const start = (from: string, days: DaysPerWeek = 4, programs: Program[] = [], sessions: Session[] = []) => startPlan({ programs, sessions, cycle: undefined, gear: 'salle', days, from, id });
const did = (date: string, title: string): Session => ({ id: date, date, title, minutes: 50, kcal: 300, exercises: [] });
const profile = { age: 18, about: { sessionsPerWeek: 4 } } as any, rec = { muscles: [] } as any;

describe('programmes complets : contenu', () => {
  const each = (f: (g: ReadyGear, d: DaysPerWeek) => void) => (['salle', 'halteres', 'corps'] as ReadyGear[]).forEach((g) => daysFor(g).forEach((d) => f(g, d)));
  it('chaque exercice existe, une seule fois par séance', () => each((g, d) => readyProgram(g, d).forEach((x) => { const ids = planExercises(x.session).map((e) => e.exerciseId); expect(ids.every((i) => LIFTS.some((l) => l.id === i))).toBe(true); expect(new Set(ids).size).toBe(ids.length); })));
  it('pectoraux, dos, quadriceps, ischios et épaules deux fois par semaine avec du matériel', () => each((g, d) => {
    if (g === 'corps') return;
    (['pecs', 'lats', 'quads', 'ischios', 'delts'] as const).forEach((m) => expect(readyProgram(g, d).filter((x) => (setsPerMuscle(planExercises(x.session)).find(([k]) => k === m)?.[1] ?? 0) >= 2).length, `${g} ${d} ${m}`).toBeGreaterThanOrEqual(2));
  }));
  it('le bon nombre de séances, trois au plus sans matériel', () => { each((g, d) => expect(readyProgram(g, d)).toHaveLength(d)); expect(readyProgram('corps', 5)).toHaveLength(3); });
});

describe('programmes complets : semaine', () => {
  it('commence lundi : rien n\'est proposé avant', () => {
    at(TH); expect(nextMonday()).toBe(MON); expect(nextMonday(MON)).toBe(MON);
    const { programs } = start(MON); expect(planWeek(programs)).toEqual([]); expect(likelyTrainingDay({ programs, sessions: [], profile })).toBe(false); expect(likelyTrainingDay({ programs, sessions: [], profile }, MON)).toBe(true);
  });
  it('suit les jours prévus, avec repos entre', () => {
    const { programs } = start(MON); at(MON); expect(programs.map((p) => p.plan!.day)).toEqual([0, 1, 3, 4]);
    expect(dueOn(programs, [])!.name).toBe('Haut du corps A'); expect(dueOn(programs, [did(MON, 'Haut du corps A')])).toBeUndefined();
    const s = [did(MON, 'Haut du corps A'), did('2026-12-29', 'Bas du corps A')]; at('2026-12-30'); expect(dueOn(programs, s)).toBeUndefined(); expect(likelyTrainingDay({ programs, sessions: s, profile })).toBe(false);
    expect(nextInPlan(programs, s)).toMatchObject({ program: { name: 'Haut du corps B' }, day: 3 }); expect(programFor(programs, s, rec)!.name).toBe('Haut du corps B');
  });
  it('une séance manquée glisse, une seule par jour, et le lundi repart à neuf', () => {
    const { programs } = start(MON); at('2026-12-29'); expect(dueOn(programs, [])!.name).toBe('Haut du corps A'); expect(dueOn(programs, [], '2026-12-30')!.name).toBe('Bas du corps A');
    const s = [did('2026-12-29', 'Haut du corps A')]; at('2026-12-30'); expect(dueOn(programs, s)!.name).toBe('Bas du corps A'); at('2027-01-04'); expect(dueOn(programs, s)!.name).toBe('Haut du corps A');
  });
  it('dès aujourd\'hui : la première séance tombe aujourd\'hui, sans rattraper le début de semaine', () => {
    at(TH); const { programs } = start(TH); expect(programDays('salle', 4, TH).map((x) => x.day)).toEqual([3, 4, 6, 0]);
    expect(dueOn(programs, [])!.name).toBe('Haut du corps A'); expect(planWeek(programs)).toHaveLength(3); expect(dueOn(programs, [], '2026-12-25')!.name).toBe('Bas du corps A');
  });
  it('remplacer ou arrêter garde les séances perso et celles déjà faites', () => {
    const mine: Program = { id: 'moi', name: 'Haut du corps A', exercises: [] }; at(TH); const a = start(TH, 4, [mine]);
    expect(a.programs.map((p) => p.name)).toContain('Haut du corps A (2)'); const s = [did(TH, 'Haut du corps A (2)')];
    const stopped = dropPlan(a.programs, s); expect(stopped.map((p) => p.name).sort()).toEqual(['Haut du corps A', 'Haut du corps A (2)']); expect(stopped.every((p) => !p.plan)).toBe(true);
    expect(startPlan({ programs: a.programs, sessions: s, cycle: a.cycle, gear: 'halteres', days: 3, from: MON, id }).programs.filter((p) => p.plan)).toHaveLength(3);
  });
  it('la progression sur six semaines s\'applique et garde le jour prévu', () => {
    const { programs, cycle } = start(MON); const w3 = cyclePrograms(programs, { cycle }, [], '2027-01-12'); expect(w3[0].exercises[0].sets).toBe(programs[0].exercises[0].sets + 1); expect(w3[0].plan).toEqual(programs[0].plan);
  });
});
