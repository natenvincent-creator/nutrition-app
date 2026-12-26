import { swapReps } from '../data/holds';
import { cyclePrograms } from './cycle';
import { DayEdits, Pain, PainZone, Program, ProgramExercise, Session, Settings } from '../types';
import { info, liftName as liftNameOf } from '../data/liftInfo';
import { gearCat, guide } from '../data/liftGuide';
import { equivalents } from './gadgets';
import { today } from './nutrition';
import { dayShift } from './progress';

/**
 * « J'ai mal ici » : une zone douloureuse et son intensité adaptent toutes les séances, sans modifier les séances types.
 * Repères généraux (seuils de douleur utilisés en rééducation : jusqu'à 3 acceptable, 4-5 à surveiller, au-delà on arrête),
 * pas un avis médical.
 */
export const ZONES: { id: PainZone; name: string; the: string; side: 'face' | 'dos'; x: number; y: number }[] = [
  { id: 'epaule', name: 'Épaule', the: 'ton épaule', side: 'face', x: 93, y: 57 }, { id: 'coude', name: 'Coude', the: 'ton coude', side: 'face', x: 93, y: 103 },
  { id: 'poignet', name: 'Poignet', the: 'ton poignet', side: 'face', x: 95, y: 140 }, { id: 'genou', name: 'Genou', the: 'ton genou', side: 'face', x: 75, y: 206 },
  { id: 'dos', name: 'Bas du dos', the: 'ton dos', side: 'dos', x: 60, y: 120 }, { id: 'hanche', name: 'Hanche', the: 'ta hanche', side: 'dos', x: 80, y: 140 },
  { id: 'cheville', name: 'Cheville', the: 'ta cheville', side: 'dos', x: 74, y: 253 }];
export const zone = (id: PainZone) => ZONES.find((z) => z.id === id)!;
/** 1 gêne, 2 douleur, 3 vive ; 0 : reprise en douceur pendant une semaine. */
export const LEVELS = [{ l: 1 as const, name: 'Gêne', s: '1 à 3 sur 10', color: '#E9B872' }, { l: 2 as const, name: 'Douleur', s: '4 ou 5', color: '#EFA078' }, { l: 3 as const, name: 'Vive', s: '6 et plus', color: '#E0604A' }];
/** L'exercice sollicite la zone : pas (0), un peu (1), beaucoup (2). */
type Load = 0 | 1 | 2;
const set = (s: string) => new Set(s.split(' '));
const OVER: Record<PainZone, [Load, Set<string>][]> = {
  epaule: [[2, set('bench bench-inc-bb smith-bench smith-incline upright-row cable-upright lat-wide pullover db-pullover straight-arm knee-raise toes-bar tri-over tri-overhead-cable y-raise side-plank ab-wheel chinup')], [1, set('landmine-press cable-lat lateral-machine lat-pull assist-pullup front-squat squat pause-squat good-morning row-bar pendlay plank plank-dyn mountain face-pull roman-raise pushup dips-assisted jm-press close-bench preacher')], [0, set('floor-press lat-close rear-machine rear-cable rear-fly')]],
  coude: [[2, set('close-bench jm-press skull skull-db tri-over tri-overhead-cable chinup curl-bar curl-reverse preacher preacher-machine spider zottman conc-curl curl-drag pullup-weighted pushup-dia pushup-close')], [1, set('hammer-cable hammer plank-dyn ab-wheel mountain shrug-bar deadlift sumo-dl')], [0, set('face-pull rear-machine')]],
  poignet: [[2, set('curl-bar curl-reverse zottman skull front-squat bench-dips mountain plank-dyn ab-wheel upright-row dips-weighted bench bench-inc-bb decline close-bench jm-press ohp push-press seated-ohp')], [1, set('smith-bench smith-incline smith-ohp curl-ez goblet deadlift sumo-dl rdl sldl trapbar rack-pull row-bar pendlay tbar shrug-bar tri-ext tri-vbar tri-reverse skull-db landmine-press')], [0, set('hammer hammer-cable rope-ext chest-press chest-press-inc chest-press-dec chest-press-conv shoulder-press-m preacher-machine curl-machine tri-machine pec-deck')]],
  genou: [[2, set('leg-ext nordic trapbar')], [1, set('box-squat deadlift sumo-dl leg-curl legcurl-seated legcurl-uni leg-curl-stand calf-press')], [0, set('seated-calf')]],
  dos: [[2, set('push-press ohp russian torso-rot v-up toes-bar roman-raise leg-raise ab-wheel pendlay')], [1, set('goblet box-squat hack-reverse pendulum row-db pullup-aus crunch crunch-decl cable-crunch crunch-machine crunch-rev knee-raise bicycle seated-ohp smith-ohp ohp-db arnold shrug-bar shrug upright-row curl-bar woodchop hollow mountain')], [0, set('belt-squat chest-row seal-row dead-bug side-plank pallof plank')]],
  hanche: [[2, set('adductor abductor glute-kick-m cable-kickback leg-raise knee-raise toes-bar roman-raise v-up hyperext good-morning')], [1, set('hip-thrust glute-bridge glute-drive rdl sldl box-squat pull-through mountain crunch-rev bicycle hollow row-bar pendlay tbar')], [0, set('leg-ext leg-curl legcurl-seated leg-curl-stand')]],
  cheville: [[2, set('jump-squat mountain')], [1, set('box-squat hack hack-reverse belt-squat pendulum leg-press legpress-uni legpress-h deadlift sumo-dl trapbar rdl sldl push-press')], [0, set('hip-thrust glute-bridge glute-drive')]],
};
/** Sollicitation par type de mouvement (posture ou schéma), quand l'exercice n'a pas de règle propre. */
const BASE: Record<PainZone, Record<string, Load>> = {
  epaule: { ohp: 2, dips: 2, fly: 2, lateral: 2, pullup: 2, bench: 1, incline: 1, pushup: 2, latpull: 1, facepull: 1, overhead: 2, shrug: 1 },
  coude: { dips: 2, pushup: 1, skull: 2, overhead: 2, triext: 1, curl: 1, pullup: 2, latpull: 1, row: 1, cablerow: 1, bench: 1, incline: 1, ohp: 1 },
  poignet: { pushup: 2, dips: 1, curl: 1, bench: 1, incline: 1, ohp: 1, skull: 2, overhead: 1, row: 1 },
  genou: { squat: 2, legpress: 2, lunge: 2, legcurl: 1, calf: 1 },
  dos: { deadlift: 2, squat: 2, row: 2, cablerow: 1, legpress: 1, lunge: 1, hipthrust: 1 },
  hanche: { squat: 2, legpress: 2, lunge: 2, deadlift: 2, hipthrust: 1 },
  cheville: { calf: 2, lunge: 2, squat: 2 },
};
export function loadOn(z: PainZone, id: string): Load {
  for (const [v, ids] of OVER[z]) if (ids.has(id)) return v;
  return BASE[z][info(id).pose] ?? 0;
}
/** Quand aucun exercice du même muscle ne ménage la zone : de quoi garder une séance utile. */
const FALLBACK: Record<PainZone, string[]> = {
  epaule: ['rope-ext', 'chest-row', 'hammer'], coude: ['pec-deck', 'lateral-machine', 'face-pull'], poignet: ['chest-press', 'pec-deck', 'rope-ext'],
  genou: ['hip-thrust', 'leg-curl', 'seated-calf'], dos: ['hip-thrust', 'leg-curl', 'leg-ext', 'dead-bug'], hanche: ['leg-ext', 'leg-curl', 'seated-calf'], cheville: ['leg-ext', 'leg-curl', 'hip-thrust'],
};

/** Matériel qu'on trouve peu en salle : proposé seulement s'il n'y a rien de plus courant. */
const RARE = set('belt-squat trapbar pull-through pendulum jm-press landmine-press meadows mountain hack-reverse legpress-high');

export const RECHECK = 3, EASE = 7, DOCTOR = 14;
/** Douleurs en cours (une reprise en douceur s'éteint toute seule après une semaine). */
export const activePains = (s: Pick<Settings, 'pains'>, d = today()): Pain[] => (s.pains ?? []).filter((p) => p.level > 0 || d < dayShift(p.asked, EASE));
export const painDays = (p: Pain, d = today()) => Math.max(0, Math.round((+new Date(d + 'T12:00') - +new Date(p.since + 'T12:00')) / 864e5));
/** Une douleur dont Olos doit reprendre des nouvelles aujourd'hui. */
export const painToCheck = (s: Pick<Settings, 'pains'>, d = today()) => activePains(s, d).find((p) => p.level > 0 && d >= dayShift(p.asked, RECHECK));
/** Ajoute, met à jour ou retire une zone. `null` : c'est guéri, sans reprise en douceur. */
export function setPain(pains: Pain[] | undefined, z: PainZone, level: Pain['level'] | null, d = today()): Pain[] {
  const was = (pains ?? []).find((p) => p.zone === z), rest = (pains ?? []).filter((p) => p.zone !== z);
  return level == null ? rest : [...rest, { zone: z, level, since: was && was.level > 0 ? was.since : d, asked: d }];
}

export interface PainMove { act: 'keep' | 'light' | 'swap' | 'drop'; to?: { id: string; name: string; kg?: number }; k?: number }
/** Que faire de cet exercice, compte tenu des douleurs en cours ? `used` : exercices déjà dans la séance. */
export function moveFor(id: string, reps: number, pains: Pain[], sessions: Session[], used: string[] = [], kg = 0): PainMove {
  const on = pains.map((p) => ({ p, v: loadOn(p.zone, id) }));
  if (on.some((x) => x.p.level === 3 && x.v > 0)) return { act: 'drop' };
  const hurt = on.filter((x) => x.p.level === 2 && x.v === 2);
  if (hurt.length) {
    const safe = (x: string) => !used.includes(x) && x !== id && pains.every((p) => { const v = loadOn(p.zone, x); return p.level === 3 ? v === 0 : p.level === 2 ? v < 2 : true; });
    const score = (x: { id: string; score: number }) => x.score - hurt.reduce((a, h) => a + loadOn(h.p.zone, x.id) * 14, 0) - (RARE.has(x.id) ? 20 : 0) - (gearCat(x.id) === 'Poids du corps' && gearCat(id) !== 'Poids du corps' ? 8 : 0) - (guide(x.id).compound === guide(id).compound ? 0 : 6);
    const best = equivalents(id, reps, sessions, kg, 200).filter((x) => safe(x.id)).sort((a, b) => score(b) - score(a))[0];
    if (best) return { act: 'swap', to: { id: best.id, name: best.name, kg: best.kg || undefined } };
    const f = FALLBACK[hurt[0].p.zone].find(safe);
    return f ? { act: 'swap', to: { id: f, name: liftNameOf(f) } } : { act: 'drop' };
  }
  if (on.some((x) => (x.p.level === 1 && x.v === 2) || (x.p.level === 2 && x.v === 1))) return { act: 'light', k: 0.8 };
  if (on.some((x) => x.p.level === 0 && x.v === 2)) return { act: 'light', k: 0.9 };
  return { act: 'keep' };
}

export interface PainChange { from: string; act: 'light' | 'swap' | 'drop'; to?: string; k?: number }
/** Séance adaptée, et la liste de ce qui change. */
export function painExercises(ex: ProgramExercise[], pains: Pain[], sessions: Session[]): { exercises: ProgramExercise[]; changes: PainChange[] } {
  if (!pains.length) return { exercises: ex, changes: [] };
  const used = ex.map((e) => e.exerciseId), changes: PainChange[] = [], out: ProgramExercise[] = [];
  ex.forEach((e) => {
    const m = moveFor(e.exerciseId, e.reps, pains, sessions, used, e.weightKg ?? 0);
    if (m.act === 'keep') { out.push(e.lighter ? { ...e, lighter: undefined } : e); return; }
    changes.push({ from: e.name, act: m.act, to: m.to?.name, k: m.k });
    if (m.act === 'light') out.push({ ...e, lighter: m.k });
    else if (m.act === 'swap') { used.push(m.to!.id); out.push({ ...e, exerciseId: m.to!.id, name: m.to!.name, reps: swapReps(e.exerciseId, m.to!.id, e.reps), weightKg: m.to!.kg, restSec: undefined, lighter: undefined, instead: e.name }); }
  });
  return { exercises: out.map((e) => (e.superset && out.filter((x) => x.superset === e.superset).length < 2 ? { ...e, superset: undefined } : e)), changes };
}

/** Les réglages du jour (Olos agit), avec les douleurs appliquées par-dessus. */
export function todayEdits(settings: Pick<Settings, 'dayEdits' | 'pains'>, sessions: Session[]): DayEdits | undefined {
  const e = settings.dayEdits?.date === today() ? settings.dayEdits : undefined;
  return e?.exercises ? { ...e, exercises: painExercises(e.exercises, activePains(settings), sessions).exercises } : e;
}
/** Séances types telles qu'elles se feront aujourd'hui. Une séance entièrement mise au repos n'est plus proposée. */
export function todayPrograms(programs: Program[], settings: Pick<Settings, 'dayEdits' | 'pains' | 'cycle'>, sessions: Session[]): Program[] {
  programs = cyclePrograms(programs, settings, sessions);
  const e = todayEdits(settings, sessions), pains = activePains(settings);
  if (!e?.exercises && !pains.length) return programs;
  return programs.map((p) => {
    if (e?.exercises?.length && p.id === e.programId) return { ...p, exercises: e.exercises };
    if (!pains.length) return p;
    const r = painExercises(p.exercises, pains, sessions);
    return r.changes.length ? { ...p, exercises: r.exercises, finisher: p.finisher && moveFor(p.finisher.exerciseId, 10, pains, sessions).act !== 'keep' ? null : p.finisher } : p;
  }).filter((p) => p.exercises.length || !programs.find((x) => x.id === p.id)!.exercises.length);
}
