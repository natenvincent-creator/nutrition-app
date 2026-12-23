import { describe, expect, it } from 'vitest';
import { cooldownItems, finisherItem, warmupItems } from '../src/sport/blocks';
import { breathAt, firstPhase, phasesOf, sheetOf } from '../src/sport/guideSteps';
import { BREATH, STRETCH, WARMUP, WARMUP_SHORT } from '../src/data/drills';
import { DRILLS } from '../src/sport/mannequin/drills';
import { FIGURE_KEYS } from './figureKeys';
import { FINISHERS } from '../src/data/finishers';
import { LiveItem } from '../src/sport/live';

const lift = (id: string, kg: number): LiveItem => ({ exerciseId: id, name: id, reps: 8, restSec: 90, block: 'main', sets: [{ kg, reps: 8, done: false }, { kg, reps: 8, done: false }] });

describe('échauffement', () => {
  it('quatre mouvements sans matériel puis une seule série légère à la moitié de la charge', () => {
    const main = [lift('bench', 80), lift('fly', 20)];
    const w = warmupItems(main, 'full');
    expect(w).toHaveLength(4);
    expect(main[0].sets.filter((s) => s.type === 'w')).toMatchObject([{ kg: 40, reps: 8 }]);
    expect(main[1].sets.some((s) => s.type === 'w')).toBe(false);
  });
  it('rien quand on passe l’échauffement', () => {
    const main = [lift('bench', 80)];
    expect(warmupItems(main, 'off')).toHaveLength(0);
    expect(main[0].sets).toHaveLength(2);
  });
});

describe('déroulé guidé', () => {
  const defs = [...Object.values(WARMUP).flat(), ...Object.values(WARMUP_SHORT).flat(), ...Object.values(STRETCH), BREATH];
  it('chaque mouvement a son animation, sa vignette et ses conseils', () => defs.forEach((d) => {
    expect(DRILLS[d.anim], d.key).toBeTruthy();
    expect(FIGURE_KEYS.has(`pose-${d.anim}|h`) && FIGURE_KEYS.has(`pose-${d.anim}|f`), d.key).toBe(true);
    expect(d.feel && d.avoid && d.setup && d.cue, d.key).toBeTruthy();
  }));
  it('un étirement change de côté tout seul et n’est fini qu’après le côté gauche', () => {
    const p = phasesOf(cooldownItems([lift('bench', 80)])[0]);
    expect(p.map((x) => x.title)).toEqual(['Installe-toi', 'Côté droit', 'Change de côté', 'Côté gauche']);
    expect(p.map((x) => x.set)).toEqual([undefined, undefined, undefined, 0]);
    expect(p[3].mirror).toBe(true);
  });
  it('chaque finisher termine toutes ses séries, dans l’ordre', () => FINISHERS.forEach((f) => {
    const x = finisherItem({ id: f.id, exerciseId: 'curl-db' }, [], [{ exerciseId: 'curl-db', weightKg: 20 }]);
    const p = phasesOf(x);
    expect(p.map((y) => y.set).filter((y) => y != null), f.id).toEqual(x.sets.map((_, k) => k));
    expect(p.every((y) => y.text.length > 5), f.id).toBe(true);
    expect(sheetOf(x).avoid, f.id).toBeTruthy();
  }));
  it('reprend à la première série pas encore faite', () => {
    const x = finisherItem({ id: 'myo', exerciseId: 'curl-db' }, [], []);
    x.sets[0].done = true;
    const p = phasesOf(x);
    expect(p[firstPhase(x, p)].set).toBe(1);
  });
  it('une ancienne séance en cours garde sa durée', () => {
    const p = phasesOf({ exerciseId: 'drill-inconnu', name: 'Vélo', reps: 0, restSec: 0, block: 'warmup', drill: { pose: 'bench', cue: 'Doucement' }, sets: [{ kg: 0, reps: 180, done: false, unit: 's' }] });
    expect(p[1]).toMatchObject({ kind: 'hold', secs: 180, set: 0 });
  });
});

describe('respiration', () => {
  it('4 s pour inspirer, 6 s pour souffler', () => {
    expect(breathAt(0)).toMatchObject({ inhale: true, count: 4 });
    expect(breathAt(3.9)).toMatchObject({ inhale: true, count: 1 });
    expect(breathAt(4)).toMatchObject({ inhale: false, count: 6 });
    expect(breathAt(10)).toMatchObject({ inhale: true, count: 4 });
  });
});
