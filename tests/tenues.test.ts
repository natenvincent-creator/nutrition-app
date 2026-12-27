import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
const rests: [number, string | undefined, string | undefined][] = [];
vi.mock('../src/sport/kit', () => ({ startRest: (s: number, id?: string, k?: string) => rests.push([s, id, k]) }));
import { countedSet, live, makeItem, setVolume, startLive } from '../src/sport/live';
import { nextHold, startHold } from '../src/sport/hold';
import { applyFelt, firstTime, plainAim } from '../src/sport/felt';
import { swapReps, doneText } from '../src/data/holds';
import { READY, readyPlan } from '../src/data/readySessions';
import { guide } from '../src/data/liftGuide';
import { volume } from '../src/lib/nutrition';

const ex = (exerciseId: string, reps: number, sets = 2, weightKg?: number) => ({ exerciseId, name: exerciseId, sets, reps, weightKg, restSec: 45 });
const log = (exerciseId: string, sets: any[]) => ({ id: '1', date: '2026-12-20', title: 't', minutes: 30, kcal: 100, exercises: [{ exerciseId, name: exerciseId, sets }] }) as any;

describe('tenues : enregistrement', () => {
  it('une série de gainage faite est gardée, et ne pèse rien dans le volume', () => {
    const it0 = makeItem(ex('plank', 30), []); const t = { ...it0.sets[0], done: true };
    expect(countedSet(it0, t)).toBe(true);
    expect(setVolume({ ...t, kg: 20 })).toBe(0);
    expect(volume(log('farmer', [{ reps: 40, weightKg: 24, unit: 's' }]))).toBe(0);
  });
  it('une séance abdos entière se retrouve dans l’historique', () => {
    const plan = readyPlan(READY.find((r) => r.id === 'corps-abdos')!);
    for (const p of plan) { const i = makeItem(p, []); expect(i.sets.every((t) => countedSet(i, { ...t, done: true }))).toBe(true); }
  });
  it('la durée tenue sert de repère, même courte ; les anciennes répétitions non', () => {
    expect(makeItem(ex('plank', 30), [log('plank', [{ reps: 12, weightKg: 0, unit: 's' }])]).sets[0].prevReps).toBe(12);
    expect(makeItem(ex('plank', 30), [log('plank', [{ reps: 10, weightKg: 0 }])]).sets[0].prevReps).toBeUndefined();
  });
  it('la marche du fermier garde sa charge', () => {
    const f = makeItem(ex('farmer', 40), [log('farmer', [{ reps: 40, weightKg: 24, unit: 's' }])]);
    expect(f.sets[0]).toMatchObject({ kg: 24, unit: 's', prevKg: 24 });
    expect(doneText({ reps: 40, weightKg: 24, unit: 's' })).toBe('24 kg, 40 s');
  });
  it('un remplacement ne mélange pas secondes et répétitions', () => {
    expect(swapReps('plank', 'crunch', 45)).toBe(12);
    expect(swapReps('crunch', 'plank', 12)).toBe(30);
    expect(swapReps('crunch', 'bicycle', 15)).toBe(15);
  });
  it('la fiche du gainage parle en secondes', () => { expect(guide('side-plank').reps).toBe('20 à 45 s'); expect(guide('crunch').reps).toBe('10 à 20'); });
});

describe('chrono d’une tenue', () => {
  beforeEach(() => { rests.length = 0; });
  it('gainage latéral : se placer, tenir, changer de côté, tenir, repos', () => {
    startLive('x', [ex('side-plank', 20)], []);
    startHold('side-plank', 0); nextHold(); nextHold();
    expect(live.get()!.hold).toMatchObject({ side: 1, phase: 'ready' });
    expect(live.get()!.items[0].sets[0].done).toBe(false);
    nextHold(); nextHold();
    expect(live.get()!.items[0].sets[0]).toMatchObject({ done: true, reps: 20 });
    expect(live.get()!.hold).toBeNull();
    expect(rests.map((r) => r[0])).toEqual([6, 20, 6, 20, 45]);
  });
  it('arrêter plus tôt note les secondes tenues', () => {
    startLive('x', [ex('plank', 30, 1)], []);
    startHold('plank', 0); nextHold(); nextHold(18.4);
    expect(live.get()!.items[0].sets[0]).toMatchObject({ done: true, reps: 18 });
    expect(rests.length).toBe(2); // dernière série : pas de repos
  });
  it('un exercice retiré pendant le chrono ne valide rien', () => {
    startLive('x', [ex('plank', 30), ex('crunch', 10)], []);
    startHold('plank', 0); live.set((l) => ({ ...l, items: l.items.slice(1) }));
    expect(nextHold()).toBeNull(); expect(live.get()!.hold).toBeNull();
  });
});

describe('première fois sur un exercice', () => {
  const done = (id: string, reps: number, kg?: number) => { const i = makeItem(ex(id, reps, 3, kg), []); return { ...i, sets: i.sets.map((t, k) => (k ? t : { ...t, done: true })) }; };
  it('règle la charge des séries restantes, jamais celle déjà faite', () => {
    const e = applyFelt(done('db-bench', 10, 10), 0, 1); expect(e.sets.map((t) => t.kg)).toEqual([10, 12, 12]);
    expect(applyFelt(done('bench', 10, 40), 0, -1).sets.map((t) => t.kg)).toEqual([40, 35, 35]);
    expect(applyFelt(done('db-bench', 10, 1), 0, -1).sets[1].kg).toBe(1);
  });
  it('sans charge : répétitions ou secondes', () => {
    expect(applyFelt(done('crunch', 12), 0, 1).sets[1].reps).toBe(15);
    expect(applyFelt(done('plank', 20), 0, -1).sets[1].reps).toBe(15);
    expect(applyFelt(done('chest-press', 10), 0, 1).sets[1].reps).toBe(10); // charge non notée : simple conseil
  });
  it('ne se montre pas quand l’exercice est connu', () => {
    expect(firstTime(makeItem(ex('crunch', 12), []))).toBe(true);
    expect(firstTime(makeItem(ex('crunch', 12), [log('crunch', [{ reps: 12, weightKg: 0 }])]))).toBe(false);
  });
  it('consigne en mots simples', () => { expect(plainAim(makeItem(ex('side-plank', 20), []), true)).toBe('2 fois 20 secondes de chaque côté, avec 45 s de repos entre chaque.'); });
});
