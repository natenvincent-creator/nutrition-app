import { swapReps } from '../data/holds';
import { LIFTS } from '../data/exercises';
import { info, liftGroup, liftName } from '../data/liftInfo';
import { gearCat, guide } from '../data/liftGuide';
import { MUSCLE_LABEL, MuscleKey, liftMuscles } from '../sport/muscles';
import { ProgramExercise } from '../types';

/**
 * Relecture d'une séance par Olos : ordre, doublons, séries par muscle. Tout est calculé sur le téléphone, sans IA.
 * Repères : l'ordre compte surtout pour la force (les premiers exercices progressent le plus, l'effet sur la prise de
 * muscle est faible) ; au-delà d'environ 11 séries par muscle dans une séance, le gain devient difficile à mesurer
 * (une série compte 1 pour le muscle principal, 0,5 pour un muscle secondaire).
 */
export const MAX_SETS = 11;

/** Angle de travail quand un même mouvement vise une autre partie du muscle. Sans entrée : angle classique. */
const ANGLES: Record<string, string[]> = {
  haut: ['bench-inc', 'bench-inc-bb', 'chest-press-inc', 'smith-incline', 'pushup-feet', 'fly-inc', 'cable-fly-low'],
  bas: ['decline', 'chest-press-dec', 'dips', 'dips-assisted', 'dips-weighted', 'cable-fly-high', 'leg-raise', 'knee-raise', 'crunch-rev', 'toes-bar', 'roman-raise'],
  avant: ['front-raise', 'cable-front'], y: ['y-raise'],
  etire: ['incline-curl', 'curl-bayesian', 'tri-over', 'tri-overhead-cable'], court: ['preacher', 'preacher-machine', 'conc-curl', 'spider', 'curl-high'],
  couche: ['skull', 'skull-db'], tendu: ['pullover', 'straight-arm', 'db-pullover'], unilateral: ['row-db', 'row-cable-uni', 'meadows', 'lat-uni'],
  machine: ['leg-press', 'legpress-uni', 'legpress-h', 'hack', 'pendulum'], assis: ['seated-calf'], gainage: ['dead-bug', 'hollow'], rotation: ['pallof', 'woodchop', 'torso-rot'],
};
const ANGLE = new Map(Object.entries(ANGLES).flatMap(([a, ids]) => ids.map((id) => [id, a] as const)));
/** Classés polyarticulaires par leur posture, mais un seul muscle y travaille vraiment. */
const ISOLATION = new Set(['pullover', 'straight-arm', 'db-pullover', 'hyperext', 'sissy']);

export const isCompound = (id: string) => guide(id).compound && !ISOLATION.has(id);
/** Muscles sollicités. La carte du corps n'allume pas toujours les bras : un développé demande les triceps, un tirage les biceps. */
export function musclesOf(id: string) {
  const m = liftMuscles(id), pt = guide(id).pattern, arm: MuscleKey | null = !isCompound(id) ? null : pt === 'press' || pt === 'ohp' ? 'triceps' : pt === 'row' || pt === 'vpull' ? 'biceps' : null;
  return arm && m.primary !== arm && !m.secondary.includes(arm) ? { primary: m.primary, secondary: [...m.secondary, arm] } : m;
}
/** Zone travaillée : même mouvement, même muscle principal, même angle. Deux exercices de même zone font doublon. */
export const zoneOf = (id: string) => `${guide(id).pattern}|${liftMuscles(id).primary}|${ANGLE.get(id) ?? ''}`;
export const sameZone = (a: string, b: string) => zoneOf(a) === zoneOf(b);

const LEVEL = { 'Débutant': 0, 'Intermédiaire': 1, 'Avancé': 2 };
const best = (id: string, ok: (x: string) => boolean, score: (x: string) => number) => {
  const g = liftGroup(id), top = Math.max(1, LEVEL[guide(id).level]), pr = liftMuscles(id).primary;
  let win: string | null = null, max = -Infinity;
  LIFTS.forEach((l, i) => {
    if (l.id === id || l.id.startsWith('perso-') || l.group !== g || liftMuscles(l.id).primary !== pr || LEVEL[guide(l.id).level] > top || !ok(l.id)) return;
    const v = score(l.id) + (isCompound(l.id) === isCompound(id) ? 2 : 0) - i / 100;
    if (v > max) { max = v; win = l.id; }
  });
  return win as string | null;
};
/** Même muscle, autre angle ou autre mouvement, si possible avec le même matériel (pour remplacer un doublon). */
export function otherAngle(id: string, inSession: string[]): string | null {
  const zones = new Set(inSession.map(zoneOf)), gear = gearCat(id), pt = guide(id).pattern;
  return best(id, (x) => !inSession.includes(x) && !zones.has(zoneOf(x)), (x) => (gearCat(x) === gear ? 3 : 0) + (guide(x).pattern === pt ? 2 : 0) + (ANGLE.get(x) === 'haut' ? 1 : 0));
}
/** Même mouvement avec un autre matériel (machine prise, pas d'haltères libres). */
export function otherGear(id: string, avoid: string[] = []): string | null {
  const gear = gearCat(id), pt = guide(id).pattern;
  return best(id, (x) => !avoid.includes(x) && gearCat(x) !== gear, (x) => (gearCat(x) === 'Machine' ? 1 : 0) + (guide(x).pattern === pt ? 4 : 0) + (ANGLE.get(x) === ANGLE.get(id) ? 2 : 0));
}

/** Séries par muscle : 1 pour le principal, 0,5 pour un secondaire. */
export function setsPerMuscle(ex: ProgramExercise[]) {
  const o: Partial<Record<MuscleKey, number>> = {};
  for (const e of ex) { const m = musclesOf(e.exerciseId); o[m.primary] = (o[m.primary] ?? 0) + e.sets; m.secondary.forEach((x) => { o[x] = (o[x] ?? 0) + e.sets / 2; }); }
  return (Object.entries(o) as [MuscleKey, number][]).sort((a, b) => b[1] - a[1]);
}

/** Fraîcheur estimée à chaque exercice (1 = frais) : elle dépend du muscle le plus entamé parmi ceux qu'il utilise. */
export function freshness(ex: ProgramExercise[]) {
  const used: Partial<Record<MuscleKey, number>> = {};
  return ex.map((e) => {
    const m = musclesOf(e.exerciseId), load = Math.max(used[m.primary] ?? 0, ...m.secondary.map((x) => used[x] ?? 0));
    used[m.primary] = (used[m.primary] ?? 0) + e.sets; m.secondary.forEach((x) => { used[x] = (used[x] ?? 0) + e.sets / 2; });
    return Math.exp(-0.1 * load);
  });
}

type Item = { e: ProgramExercise; k: number };
/** `small` fatigue-t-il un muscle dont le gros mouvement `big` a besoin ? */
function drains(small: string, big: string) {
  if (!isCompound(big)) return false;
  const s = liftMuscles(small).primary, b = musclesOf(big);
  if (!isCompound(small)) return b.primary === s || b.secondary.includes(s);
  return (s === 'triceps' || s === 'biceps') && (b.primary === 'pecs' || b.primary === 'lats') && b.secondary.includes(s);
}
/** Exercices groupés par superset : un superset se déplace en entier. */
function units(list: Item[]) {
  const out: Item[][] = [];
  for (const x of list) { const p = out[out.length - 1]; if (p && x.e.superset && p[0].e.superset === x.e.superset) p.push(x); else out.push([x]); }
  return out;
}
/** Repousse chaque exercice fatigant juste après le dernier gros mouvement qu'il gêne. */
function reorder(list: Item[]) {
  let us = units(list); const moved: { small: Item; big: Item }[] = [];
  for (const u of us.slice()) {
    const i = us.indexOf(u); let to = -1, pair: { small: Item; big: Item } | null = null;
    for (let j = i + 1; j < us.length; j++) for (const a of u) for (const b of us[j]) if (drains(a.e.exerciseId, b.e.exerciseId)) { to = j; pair ??= { small: a, big: b }; }
    if (to < 0 || !pair) continue;
    moved.push(pair); us = us.filter((x) => x !== u); us.splice(to, 0, u);
  }
  return { list: us.flat(), moved };
}

export interface Advice { id: string; kind: 'order' | 'double' | 'volume'; title: string; sub: string; why: string; index?: number; to?: string; sets?: number }

const low = (m: MuscleKey) => MUSCLE_LABEL[m].toLowerCase();
const part = (id: string) => {
  const m = liftMuscles(id).primary, a = ANGLE.get(id);
  if (m === 'pecs') return a === 'haut' ? 'le haut des pectoraux' : a === 'bas' ? 'le bas des pectoraux' : 'le milieu des pectoraux';
  const pt = guide(id).pattern;
  if (m === 'delts') return pt === 'rear' ? 'l’arrière des épaules' : pt === 'raise' && a !== 'avant' ? 'le côté des épaules' : 'l’avant des épaules';
  return `les ${low(m)} sous le même angle`;
};

/** Conseils pour une séance, au plus trois, du plus utile au moins utile. Aucun conseil : la séance est bien construite. */
export function reviewSession(ex: ProgramExercise[]): Advice[] {
  const out: Advice[] = [], list = ex.map((e, k) => ({ e, k }));
  const { moved } = reorder(list);
  if (moved.length) {
    const { small, big } = moved[0], m = liftMuscles(small.e.exerciseId).primary;
    out.push({ id: 'order', kind: 'order', title: moved.length > 1 ? 'Les gros mouvements d’abord' : `${big.e.name} avant ${small.e.name}`,
      sub: moved.length > 1 ? `${moved.length} exercices passent plus tard, dont ${small.e.name}` : `Tes ${low(m)} seront frais, tu soulèveras plus lourd`,
      why: `${big.e.name} a aussi besoin de tes ${low(m)}. Si ${small.e.name} les fatigue avant, ils risquent de lâcher en premier. Côté force, on progresse le plus sur les exercices faits en premier. Pour la prise de muscle, l’ordre change peu.` });
  }
  const seen: Item[] = [], ids = ex.map((e) => e.exerciseId);
  for (const x of list) {
    const twin = seen.find((y) => y.e.exerciseId !== x.e.exerciseId && !(y.e.superset && y.e.superset === x.e.superset) && sameZone(y.e.exerciseId, x.e.exerciseId));
    seen.push(x); if (!twin) continue;
    const to = otherAngle(x.e.exerciseId, ids); if (!to) continue;
    ids.push(to); // deux doublons ne reçoivent pas le même remplaçant
    out.push({ id: `double-${x.k}`, kind: 'double', index: x.k, to, title: `${liftName(to)} plutôt que ${x.e.name}`, sub: `${x.e.name} et ${twin.e.name} font doublon`,
      why: `Les deux travaillent ${part(x.e.exerciseId)}. En changeant le deuxième, tu gardes le même nombre de séries et tu varies le travail. Garder les deux reste possible si tu les aimes.` });
  }
  for (const [m, n] of setsPerMuscle(ex)) {
    if (n <= MAX_SETS + 1) continue;
    const last = list.slice().reverse().find((x) => liftMuscles(x.e.exerciseId).primary === m && x.e.sets > 2 && !out.some((a) => a.index === x.k)); if (!last) continue;
    const sets = Math.max(2, last.e.sets - Math.ceil(n - MAX_SETS)), cut = last.e.sets - sets;
    out.push({ id: `volume-${last.k}`, kind: 'volume', index: last.k, sets, title: `${cut} série${cut > 1 ? 's' : ''} de moins : ${last.e.name}`, sub: `${MUSCLE_LABEL[m]} : ${String(n).replace('.', ',')} séries dans la séance`,
      why: `Au-delà d’environ ${MAX_SETS} séries pour un muscle dans la même séance, chaque série ajoute peu de muscle et allonge ta récupération. Tu peux faire les autres un autre jour.` });
  }
  return out.slice(0, 3);
}

/** Applique les conseils cochés. Les index sont ceux de la séance relue ; l'ordre se règle en dernier. */
export function applyReview(ex: ProgramExercise[], picked: Advice[]): ProgramExercise[] {
  let list: Item[] = ex.map((e, k) => {
    const n = { ...e };
    for (const a of picked) {
      if (a.index !== k) continue;
      if (a.sets) n.sets = a.sets;
      if (a.to) { n.reps = swapReps(e.exerciseId, a.to, n.reps); n.exerciseId = a.to; n.name = liftName(a.to); n.weightKg = undefined; n.restSec = info(a.to).rest; }
    }
    return { e: n, k };
  });
  if (picked.some((a) => a.kind === 'order')) list = reorder(list).list;
  return list.map((x) => x.e);
}
