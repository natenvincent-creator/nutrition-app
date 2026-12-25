import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
vi.mock('../src/foodIcons', () => ({ foodCategory: () => 'plat' }));
import { LIFTS } from '../src/data/exercises';
import { ALL_LIFTS } from '../src/data/liftInfo';
import { ZONES, activePains, loadOn, moveFor, painExercises, painToCheck, setPain, todayPrograms } from '../src/lib/pain';
import { makeItem } from '../src/sport/live';
import { adaptLive } from '../src/sport/painLive';
import { Pain } from '../src/types';

const D = '2026-12-23';
beforeAll(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${D}T15:20:00`)); });
afterAll(() => { vi.useRealTimers(); });
const P = (zone: Pain['zone'], level: Pain['level'], since = D): Pain => ({ zone, level, since, asked: since });
const e = (id: string) => ({ exerciseId: id, name: LIFTS.find((l) => l.id === id)!.name, sets: 3, reps: 8, weightKg: 60 });

describe('J\'ai mal ici', () => {
  it('un remplaçant ne sollicite jamais beaucoup la zone', () => {
    for (const z of ZONES) for (const l of LIFTS) {
      const m = moveFor(l.id, 8, [P(z.id, 2)], []);
      if (loadOn(z.id, l.id) === 2) expect(['swap', 'drop'], `${z.id} ${l.id}`).toContain(m.act);
      if (m.to) expect(loadOn(z.id, m.to.id), `${z.id} ${l.id} -> ${m.to.id}`).toBeLessThan(2);
    }
  });
  it('les règles ne citent que des exercices existants', async () => {
    const src = (await import('node:fs')).readFileSync('src/lib/pain.ts', 'utf8'), ids = new Set(ALL_LIFTS.map((l) => l.id));
    const named = [...src.matchAll(/set\('([^']+)'\)/g)].flatMap((m) => m[1].split(' ')).concat([...src.matchAll(/: \[((?:'[a-z-]+'(?:, )?)+)\]/g)].flatMap((m) => m[1].replace(/'/g, '').split(', ')));
    expect(named.length).toBeGreaterThan(150); expect(named.filter((x) => !ids.has(x))).toEqual([]);
  });
  it('cas courants', () => {
    const to = (z: Pain['zone'], id: string) => moveFor(id, 8, [P(z, 2)], []).to?.id;
    expect(['deadlift', 'row-bar', 'squat'].map((x) => to('dos', x))).toEqual(['hip-thrust', 'seal-row', 'leg-press']);
    expect(['squat', 'leg-ext'].map((x) => to('genou', x))).toEqual(['hip-thrust', 'hip-thrust']);
    expect(['bench', 'ohp'].map((x) => to('poignet', x))).toEqual(['chest-press', 'shoulder-press-m']); expect(to('coude', 'skull')).toBe('tri-ext');
  });
  it('gêne : mêmes exercices, plus légers et sans progression', () => {
    const r = painExercises([e('squat'), e('bench')], [P('genou', 1)], []); expect(r.exercises.map((x) => x.exerciseId)).toEqual(['squat', 'bench']); expect(r.changes).toHaveLength(1);
    const last = [{ id: 's', date: '2026-12-20', title: 'x', minutes: 40, kcal: 200, exercises: [{ exerciseId: 'squat', name: 'Squat', sets: [1, 2, 3].map(() => ({ reps: 8, weightKg: 100 })) }] }];
    expect(makeItem(r.exercises[0], last).sets[0].kg).toBe(80); expect(makeItem(e('squat'), last).sets[0].kg).toBe(102.5);
  });
  it('deux remplacements dans la même séance ne donnent pas deux fois le même exercice', () => { const ids = painExercises([e('squat'), e('front-squat'), e('lunge'), e('leg-press')], [P('genou', 2)], []).exercises.map((x) => x.exerciseId); expect(new Set(ids).size).toBe(ids.length); });
  it('vive : la zone est au repos, une séance vidée n\'est plus proposée', () => {
    const legs = { id: 'a', name: 'Jambes', exercises: [e('squat'), e('lunge'), e('leg-ext')] }, push = { id: 'b', name: 'Push', exercises: [e('bench')] };
    const r = todayPrograms([legs, push], { pains: [P('genou', 3)] }, []); expect(r.map((p) => p.id)).toEqual(['b']); expect(r[0]).toBe(push); expect(legs.exercises).toHaveLength(3);
  });
  it('des nouvelles après 3 jours, puis reprise douce d\'une semaine', () => {
    const s = { pains: [P('epaule', 2, '2026-12-20')] }; expect(painToCheck(s)?.zone).toBe('epaule'); expect(painToCheck({ pains: [P('epaule', 2, '2026-12-21')] })).toBeUndefined();
    const back = setPain(s.pains, 'epaule', 0); expect(activePains({ pains: back })).toHaveLength(1); expect(moveFor('ohp', 8, back, [])).toEqual({ act: 'light', k: 0.9 });
    expect(activePains({ pains: back }, '2026-12-30')).toHaveLength(0); expect(setPain(s.pains, 'epaule', 3)[0].since).toBe('2026-12-20');
  });
  it('pendant la séance : les séries faites restent, la suite change', () => {
    const l: any = { title: 'Pull', startedAt: 0, idx: 0, restEnd: 5, restTotal: 90, items: [makeItem(e('row-bar'), []), makeItem(e('curl-db'), []), { ...makeItem(e('deadlift'), []), block: 'warmup' }] };
    l.items[0].sets[0].done = true;
    const r = adaptLive(l, [P('dos', 2)], []);
    expect(r.live.items.map((x) => [x.exerciseId, x.sets.length])).toEqual([['row-bar', 1], ['seal-row', 2], ['curl-db', 3], ['deadlift', 3]]); expect(r.live.idx).toBe(1); expect(r.live.restEnd).toBeNull(); expect(l.items[0].sets).toHaveLength(3);
    const g = adaptLive(l, [P('dos', 1)], []); expect(g.live.items[0].sets.map((t) => t.kg)).toEqual([60, 47.5, 47.5]); expect(adaptLive(g.live, [P('dos', 1)], []).changes).toHaveLength(0);
    expect(adaptLive(l, [P('dos', 3)], []).live.items.map((x) => x.exerciseId)).toEqual(['row-bar', 'curl-db', 'deadlift']);
  });
});

describe('Bibliothèque : base élargie', () => {
  it('retirés introuvables en liste, mais résolus par leur id', async () => {
    const { RETIRED } = await import('../src/data/libraryPlan');
    const { liftName, ALL_LIFTS: all, matchesLift } = await import('../src/data/liftInfo');
    for (const id of RETIRED) { expect(LIFTS.some((l) => l.id === id), id).toBe(false); expect(liftName(id), id).not.toBe(id); expect(all.some((l) => l.id === id)).toBe(true); }
    const find = (q: string) => LIFTS.filter((l) => matchesLift(l, q)).map((l) => l.id);
    expect(find('pec fly')).toContain('pec-deck'); expect(find('Butterfly')).toContain('pec-deck'); expect(find('decline haltères')).toContain('db-decline');
    expect(new Set(LIFTS.map((l) => l.id)).size).toBe(LIFTS.length);
  });
});

describe('Matériel affiché', () => {
  it('le filtre et la fiche annoncent le matériel du nom', async () => {
    const { gearCat } = await import('../src/data/liftGuide');
    expect(Object.fromEntries(['fly', 'shrug', 'rdl', 'rdl-db', 'sldl', 'upright-row', 'trapbar', 'pullup-aus', 'calf-uni', 'cable-cross'].map((x) => [x, gearCat(x)]))).toEqual({
      fly: 'Haltères', shrug: 'Haltères', rdl: 'Barre', 'rdl-db': 'Haltères', sldl: 'Barre', 'upright-row': 'Barre', trapbar: 'Barre', 'pullup-aus': 'Poids du corps', 'calf-uni': 'Poids du corps', 'cable-cross': 'Poulie' });
    for (const l of LIFTS) if (/haltères/i.test(l.name)) expect(gearCat(l.id), l.name).toBe('Haltères');
  });
});
