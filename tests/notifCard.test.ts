import { describe, expect, it } from 'vitest';
import { currentItem, sessionInfo } from '../src/sport/notifCard';
import type { Live, LiveSet } from '../src/sport/live';

const set = (done: boolean, x: Partial<LiveSet> = {}): LiveSet => ({ kg: 40, reps: 8, done, prevKg: 37.5, prevReps: 8, ...x });
const base = (): Live => ({ title: 'Push', startedAt: 0, idx: 0, restEnd: null, restTotal: 0, items: [
  { exerciseId: 'drill-jacks', name: 'Jumping jacks', reps: 0, restSec: 0, drill: { pose: 'jacks', cue: '' }, sets: [set(true, { kg: 0, reps: 40, unit: 's' })] },
  { exerciseId: 'ohp', name: 'Développé militaire', reps: 8, restSec: 90, sets: [set(true), set(true), set(false), set(false)] },
] });

describe('notification de séance', () => {
  it('suit l’exercice en cours même après l’échauffement', () => expect(currentItem(base())).toBe(1));
  it('pendant le repos : série suivante, charge et avancement', () => {
    const x = sessionInfo({ ...base(), restEnd: 90_000 }, 1000);
    expect(x).toMatchObject({ title: 'Repos', endMs: 90_000, set: 'série 3 sur 4', aim: '40 kg × 8', last: '37,5 kg × 8', foot: 'Exercice 2 sur 2', eta: 'encore 4 min environ', progress: [1, 0.5] });
  });
  it('séance finie : pas de carte', () => {
    const l = base(); l.items[1].sets.forEach((s) => { s.done = true; });
    expect(sessionInfo(l, 1000).name).toBeUndefined();
  });
});
