import type { LiveItem, LiveSet } from './live';
import { FinisherPlan, ProgramExercise, Session } from '../types';
import { liftGroup, liftName } from '../data/liftInfo';
import { guide } from '../data/liftGuide';
import { finisher } from '../data/finishers';
import { MUSCLE_LABEL, MuscleKey, liftMuscles } from './muscles';

/**
 * Blocs autour du corps de séance : échauffement généré pour les muscles du jour (cardio léger, mobilité,
 * séries d'approche sur le premier exercice lourd), finisher, retour au calme (étirements des muscles travaillés).
 */
export type WarmMode = 'full' | 'short' | 'off';
interface DrillDef { key: string; name: string; pose: string; cue: string; secs?: number; reps?: number; sets?: number }

const CARDIO: DrillDef = { key: 'cardio', name: 'Rameur ou vélo léger', pose: 'cablerow', secs: 180, cue: 'Allure facile : tu dois pouvoir parler. Le but est de monter la température du corps.' };
const MOBILITY: Record<'push' | 'pull' | 'legs' | 'arms' | 'core', DrillDef[]> = {
  push: [
    { key: 'rot', name: 'Rotations d\'épaules à l\'élastique', pose: 'facepull', reps: 15, sets: 2, cue: 'Coudes au corps, ouvre et ferme lentement. Prépare la coiffe des rotateurs.' },
    { key: 'pompes', name: 'Pompes lentes', pose: 'pushup', reps: 10, sets: 1, cue: 'Descente en 3 secondes, sans forcer. Réveille pectoraux et triceps.' },
  ],
  pull: [
    { key: 'tirage', name: 'Tirage élastique bras tendus', pose: 'latpull', reps: 15, sets: 2, cue: 'Bras tendus, ramène l\'élastique vers les hanches en serrant les omoplates.' },
    { key: 'susp', name: 'Suspension à la barre', pose: 'pullup', secs: 30, cue: 'Bras tendus, épaules actives : étire le dos avant de tirer lourd.' },
  ],
  legs: [
    { key: 'squatpdc', name: 'Squat au poids du corps', pose: 'squat', reps: 15, sets: 2, cue: 'Descends lentement, talons au sol, genoux dans l\'axe des pieds.' },
    { key: 'fentes', name: 'Fentes alternées', pose: 'lunge', reps: 10, sets: 1, cue: 'Grand pas, buste droit, genou arrière qui frôle le sol.' },
  ],
  arms: [
    { key: 'rot', name: 'Rotations d\'épaules à l\'élastique', pose: 'facepull', reps: 15, sets: 2, cue: 'Coudes au corps, ouvre et ferme lentement.' },
    { key: 'curlel', name: 'Curl et extension à l\'élastique', pose: 'curl', reps: 20, sets: 1, cue: 'Très léger, pour faire circuler le sang dans les coudes.' },
  ],
  core: [
    { key: 'gainage', name: 'Gainage sur les avant-bras', pose: 'plank', secs: 30, cue: 'Bassin neutre, ventre rentré, respire calmement.' },
    { key: 'pont', name: 'Pont fessier', pose: 'hipthrust', reps: 12, sets: 1, cue: 'Serre les fessiers en haut une seconde.' },
  ],
};
const STRETCH: Partial<Record<MuscleKey, DrillDef>> = {
  pecs: { key: 's-pecs', name: 'Étirement des pectoraux au mur', pose: 'fly', secs: 30, cue: 'Avant-bras contre un montant, tourne doucement le buste à l\'opposé.' },
  delts: { key: 's-delts', name: 'Étirement de l\'épaule bras croisé', pose: 'lateral', secs: 30, cue: 'Ramène le bras contre la poitrine avec l\'autre main. 15 s par côté.' },
  triceps: { key: 's-tri', name: 'Étirement des triceps derrière la tête', pose: 'overhead', secs: 30, cue: 'Coude vers le plafond, pousse-le doucement avec l\'autre main.' },
  lats: { key: 's-lats', name: 'Étirement du grand dorsal', pose: 'pullup', secs: 30, cue: 'Mains sur un support, recule les hanches et laisse le dos s\'allonger.' },
  biceps: { key: 's-bi', name: 'Étirement des biceps bras tendu', pose: 'curl', secs: 30, cue: 'Paume contre un mur, bras tendu derrière toi, tourne le buste.' },
  traps: { key: 's-traps', name: 'Inclinaison de la tête', pose: 'shrug', secs: 30, cue: 'Oreille vers l\'épaule, l\'autre épaule bien basse. 15 s par côté.' },
  quads: { key: 's-quads', name: 'Étirement des quadriceps debout', pose: 'lunge', secs: 30, cue: 'Talon vers la fesse, genoux serrés, bassin en avant.' },
  ischios: { key: 's-isch', name: 'Étirement des ischios jambe tendue', pose: 'deadlift', secs: 30, cue: 'Talon posé devant, dos plat, penche-toi depuis les hanches.' },
  glutes: { key: 's-glut', name: 'Étirement des fessiers allongé', pose: 'hipthrust', secs: 30, cue: 'Cheville sur le genou opposé, ramène la jambe vers toi.' },
  calves: { key: 's-calf', name: 'Étirement des mollets au mur', pose: 'calf', secs: 30, cue: 'Jambe arrière tendue, talon au sol.' },
  lombaires: { key: 's-lomb', name: 'Enroulement du dos', pose: 'crunch', secs: 30, cue: 'Allongé, genoux vers la poitrine, respire dans le bas du dos.' },
  abs: { key: 's-abs', name: 'Extension allongé sur le ventre', pose: 'plank', secs: 30, cue: 'Pousse doucement sur les mains, hanches au sol.' },
};
const BREATH: DrillDef = { key: 's-breath', name: 'Respiration lente', pose: 'plank', secs: 60, cue: 'Allongé, inspire 4 s, souffle 6 s. Le rythme cardiaque redescend.' };

/** Zone principale d'une séance, pour choisir la mobilité. */
function zone(ex: { exerciseId: string }[]): keyof typeof MOBILITY {
  const n: Record<string, number> = {};
  ex.forEach((e) => { const g = liftGroup(e.exerciseId) ?? ''; const z = g === 'Pectoraux' || g === 'Épaules' || g === 'Triceps' ? 'push' : g === 'Dos' ? 'pull' : g === 'Jambes' ? 'legs' : g === 'Biceps' ? 'arms' : 'core'; n[z] = (n[z] ?? 0) + 1; });
  return ((Object.keys(n).sort((a, b) => n[b] - n[a])[0]) as any) ?? 'push';
}

/** Muscles principaux visés (ordre de la séance, sans doublon). */
export const targetMuscles = (ex: { exerciseId: string }[]) => Array.from(new Set(ex.map((e) => liftMuscles(e.exerciseId).primary))) as MuscleKey[];
export const musclesText = (ms: MuscleKey[]) => { const l = ms.slice(0, 3).map((m) => MUSCLE_LABEL[m].toLowerCase()); return l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0] ?? ''; };

const r25 = (x: number) => Math.max(2.5, Math.round(x / 2.5) * 2.5);
const APPROACH: Record<'full' | 'short', [number, number][]> = { full: [[0.4, 10], [0.6, 5], [0.8, 3]], short: [[0.5, 8], [0.75, 3]] };

/** Premier exercice lourd de la séance (polyarticulaire chargé) : c'est lui qui reçoit les séries d'approche. */
export function firstHeavy<T extends { exerciseId: string }>(ex: T[], kgOf: (e: T) => number): number {
  return ex.findIndex((e) => guide(e.exerciseId).compound && kgOf(e) >= 15);
}
export const approachSets = (kg: number, mode: 'full' | 'short') => APPROACH[mode].map(([p, reps]) => ({ kg: r25(kg * p), reps, pct: p }));

const drillItem = (d: DrillDef, block: 'warmup' | 'cooldown'): LiveItem => ({
  exerciseId: `drill-${d.key}`, name: d.name, reps: d.reps ?? d.secs ?? 0, restSec: 0, block, drill: { pose: d.pose, cue: d.cue },
  sets: Array.from({ length: d.sets ?? 1 }, () => (d.secs ? { kg: 0, reps: d.secs, done: false, unit: 's' as const, rest: 0 } : { kg: 0, reps: d.reps ?? 10, done: false, rest: 0 })),
});

function warmDrills(ex: { exerciseId: string }[], mode: WarmMode): DrillDef[] {
  if (mode === 'off') return [];
  const mob = MOBILITY[zone(ex)];
  return mode === 'full' ? [CARDIO, ...mob] : [{ ...mob[0], sets: 1 }];
}

/** Échauffement : mouvements guidés, puis séries d'approche ajoutées en tête du premier exercice lourd. */
export function warmupItems(main: LiveItem[], mode: WarmMode): LiveItem[] {
  if (mode === 'off') return [];
  const h = firstHeavy(main, (e) => e.sets[0]?.kg ?? 0);
  if (h >= 0) {
    const it = main[h]; const kg = it.sets[0].kg;
    it.sets = [...approachSets(kg, mode).map((a): LiveSet => ({ kg: a.kg, reps: a.reps, done: false, type: 'w', label: `Approche ${Math.round(a.pct * 100)} %` })), ...it.sets];
  }
  return warmDrills(main, mode).map((d) => drillItem(d, 'warmup'));
}

/** Aperçu de l'échauffement d'une séance type (éditeur, feuille de lancement). */
export function warmupPreview(ex: ProgramExercise[], mode: WarmMode, sessions: Session[]) {
  const lines = warmDrills(ex, mode).map((d) => ({ name: d.name, pose: d.pose, detail: d.secs ? (d.secs >= 60 ? `${d.secs / 60} min` : `${d.secs} s`) : `${(d.sets ?? 1) > 1 ? `${d.sets} × ` : ''}${d.reps}` }));
  const kgOf = (e: ProgramExercise) => { const last = lastKg(sessions, e.exerciseId); return last ?? e.weightKg ?? 0; };
  const h = mode === 'off' ? -1 : firstHeavy(ex, kgOf);
  const heavy = h >= 0 ? { exerciseId: ex[h].exerciseId, name: ex[h].name, kg: kgOf(ex[h]), sets: approachSets(kgOf(ex[h]), mode as 'full' | 'short') } : null;
  const secs = warmDrills(ex, mode).reduce((t, d) => t + (d.secs ?? (d.reps ?? 10) * 3) * (d.sets ?? 1) + 15, 0) + (heavy ? heavy.sets.length * 50 : 0);
  return { lines, heavy, minutes: mode === 'off' ? 0 : Math.max(2, Math.round(secs / 60)), muscles: targetMuscles(ex) };
}
function lastKg(sessions: Session[], id: string) {
  for (let i = sessions.length - 1; i >= 0; i--) { const e = sessions[i].exercises.find((x) => x.exerciseId === id); if (e?.sets.length) return e.sets[e.sets.length - 1].weightKg; }
  return null;
}

/** Finisher prêt à faire : séries du protocole, charges calculées sur la dernière charge de travail de l'exercice. */
export function finisherItem(plan: FinisherPlan, sessions: Session[], ex: { exerciseId: string; weightKg?: number }[] = []): LiveItem {
  const f = finisher(plan.id);
  const base = lastKg(sessions, plan.exerciseId) ?? ex.find((e) => e.exerciseId === plan.exerciseId)?.weightKg ?? 0;
  return {
    exerciseId: plan.exerciseId, name: liftName(plan.exerciseId), reps: f.steps[0].reps, restSec: 0, block: 'finisher', fin: { id: f.id },
    sets: f.steps.map((s) => ({ kg: base ? r25(base * s.pct) : 0, reps: s.reps, done: false, rest: s.rest, label: s.label, unit: s.unit, type: s.drop ? 'd' : 'n' })),
  };
}
export const finisherMinutes = (p?: FinisherPlan | null) => (p ? finisher(p.id).minutes : 0);

/** Retour au calme : un étirement par muscle travaillé (4 au plus), puis une minute de respiration. */
function coolDefs(ex: { exerciseId: string }[]) {
  const ds = targetMuscles(ex).map((m) => STRETCH[m]).filter(Boolean) as DrillDef[];
  return [...ds.slice(0, 4), BREATH];
}
export const cooldownItems = (items: LiveItem[]) => coolDefs(items.filter((i) => !i.drill)).map((d) => drillItem(d, 'cooldown'));
export function cooldownPreview(ex: ProgramExercise[]) {
  const ds = coolDefs(ex);
  return { lines: ds.map((d) => ({ name: d.name, pose: d.pose, detail: `${d.secs} s` })), minutes: Math.max(2, Math.round(ds.reduce((t, d) => t + (d.secs ?? 30) + 10, 0) / 60)) };
}

/** Pourquoi s'échauffer aujourd'hui : récupération des muscles visés, charge du premier exercice lourd. */
export function warmupWhy(o: { muscles: MuscleKey[]; pct: (m: MuscleKey) => number; heavy: { name: string; kg: number } | null; hoursSinceLast: number | null }) {
  const low = o.muscles.map((m) => ({ m, p: o.pct(m) })).filter((x) => x.p < 0.8).sort((a, b) => a.p - b.p)[0];
  const out: string[] = [];
  if (low) out.push(`Tes ${MUSCLE_LABEL[low.m].toLowerCase()} ne sont récupérés qu'à ${Math.round(low.p * 100)} % : un échauffement complet prépare les tissus encore fatigués.`);
  if (o.heavy) out.push(`Tu vas pousser ${String(o.heavy.kg).replace('.', ',')} kg au ${o.heavy.name.toLowerCase()} : les séries d'approche montent la charge par paliers et règlent le geste.`);
  if (o.hoursSinceLast != null && o.hoursSinceLast > 96) out.push(`Ta dernière séance date de ${Math.round(o.hoursSinceLast / 24)} jours : les articulations ont besoin d'un peu plus de temps pour se remettre en route.`);
  if (!out.length) out.push('5 à 10 minutes d\'échauffement augmentent la température des muscles et l\'amplitude, et réduisent le risque de blessure.');
  out.push('Les séries d\'approche ne comptent ni dans le volume, ni dans la récupération.');
  return out;
}
