import type { LiveItem, LiveSet } from './live';
import { FinisherPlan, ProgramExercise, Session } from '../types';
import { liftGroup, liftName } from '../data/liftInfo';
import { guide } from '../data/liftGuide';
import { finisher } from '../data/finishers';
import { BREATH, DrillDef, STRETCH, WARMUP, WARMUP_SHORT, Zone, drillDetail, drillSecs } from '../data/drills';
import { MUSCLE_LABEL, MuscleKey, liftMuscles } from './muscles';

/**
 * Blocs autour du corps de séance : échauffement sans matériel choisi pour les muscles du jour, puis
 * une série légère du premier exercice chargé, finisher, retour au calme (étirements des muscles travaillés).
 */
export type WarmMode = 'full' | 'short' | 'off';
/** Zone principale d'une séance, pour choisir la mobilité. */
function zone(ex: { exerciseId: string }[]): Zone {
  const n: Record<string, number> = {};
  ex.forEach((e) => { const g = liftGroup(e.exerciseId) ?? ''; const z = g === 'Pectoraux' || g === 'Épaules' || g === 'Triceps' ? 'push' : g === 'Dos' ? 'pull' : g === 'Jambes' ? 'legs' : g === 'Biceps' ? 'arms' : 'core'; n[z] = (n[z] ?? 0) + 1; });
  return ((Object.keys(n).sort((a, b) => n[b] - n[a])[0]) as any) ?? 'push';
}

/** Muscles principaux visés (ordre de la séance, sans doublon). */
export const targetMuscles = (ex: { exerciseId: string }[]) => Array.from(new Set(ex.map((e) => liftMuscles(e.exerciseId).primary))) as MuscleKey[];
export const musclesText = (ms: MuscleKey[]) => { const l = ms.slice(0, 3).map((m) => MUSCLE_LABEL[m].toLowerCase()); return l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0] ?? ''; };

const r25 = (x: number) => Math.max(2.5, Math.round(x / 2.5) * 2.5);
/** Série légère : la moitié de la charge de travail. Une seconde, plus lourde, s'ajoute à la demande. */
const LIGHT_SET = { pct: 0.5, reps: 8 }, LIGHT_SET_2 = { pct: 0.75, reps: 4 };

/** Premier exercice lourd de la séance (polyarticulaire chargé) : c'est lui qui reçoit la série légère. */
export function firstHeavy<T extends { exerciseId: string }>(ex: T[], kgOf: (e: T) => number): number {
  return ex.findIndex((e) => guide(e.exerciseId).compound && kgOf(e) >= 15);
}
const lightSet = (kg: number, d = LIGHT_SET): LiveSet => ({ kg: r25(kg * d.pct), reps: d.reps, done: false, type: 'w', label: 'Série légère', rest: 60 });
/** Seconde série légère, proposée quand la charge du jour est lourde. */
export const secondLightSet = (kg: number): LiveSet => ({ ...lightSet(kg, LIGHT_SET_2), rest: 90 });

const drillItem = (d: DrillDef, block: 'warmup' | 'cooldown'): LiveItem => ({
  exerciseId: `drill-${d.key}`, name: d.name, reps: d.reps ?? 0, restSec: 0, block, drill: { pose: d.anim, cue: d.cue },
  sets: [d.secs ? { kg: 0, reps: d.secs * (d.sides ? 2 : 1), done: false, unit: 's' as const, rest: 0 } : { kg: 0, reps: (d.reps ?? 10) * (d.sides ? 2 : 1), done: false, rest: 0 }],
});

function warmDrills(ex: { exerciseId: string }[], mode: WarmMode): DrillDef[] {
  return mode === 'off' ? [] : (mode === 'full' ? WARMUP : WARMUP_SHORT)[zone(ex)];
}

/** Échauffement : mouvements guidés, puis une série légère ajoutée en tête du premier exercice lourd. */
export function warmupItems(main: LiveItem[], mode: WarmMode): LiveItem[] {
  if (mode === 'off') return [];
  const h = firstHeavy(main, (e) => e.sets[0]?.kg ?? 0);
  if (h >= 0) {
    const it = main[h]; const kg = it.sets[0].kg;
    it.sets = [lightSet(kg), ...it.sets];
  }
  return warmDrills(main, mode).map((d) => drillItem(d, 'warmup'));
}

/** Aperçu de l'échauffement d'une séance type (éditeur, feuille de lancement). */
export function warmupPreview(ex: ProgramExercise[], mode: WarmMode, sessions: Session[]) {
  const lines = warmDrills(ex, mode).map((d) => ({ name: d.name, pose: d.anim, detail: drillDetail(d) }));
  const kgOf = (e: ProgramExercise) => { const last = lastKg(sessions, e.exerciseId); return last ?? e.weightKg ?? 0; };
  const h = mode === 'off' ? -1 : firstHeavy(ex, kgOf);
  const heavy = h >= 0 ? { exerciseId: ex[h].exerciseId, name: ex[h].name, kg: kgOf(ex[h]), light: lightSet(kgOf(ex[h])) } : null;
  const secs = warmDrills(ex, mode).reduce((t, d) => t + drillSecs(d), 0) + (heavy ? 90 : 0);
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

/** Retour au calme : un étirement par muscle travaillé (3 au plus), puis deux minutes de respiration guidée. */
function coolDefs(ex: { exerciseId: string }[]) {
  const ds = targetMuscles(ex).map((m) => STRETCH[m]).filter(Boolean) as DrillDef[];
  return [...ds.slice(0, 3), BREATH];
}
export const cooldownItems = (items: LiveItem[]) => coolDefs(items.filter((i) => !i.drill)).map((d) => drillItem(d, 'cooldown'));
export function cooldownPreview(ex: ProgramExercise[]) {
  const ds = coolDefs(ex);
  return { lines: ds.map((d) => ({ name: d.name, pose: d.anim, detail: drillDetail(d) })), minutes: Math.max(2, Math.round(ds.reduce((t, d) => t + drillSecs(d), 0) / 60)) };
}

/** Pourquoi s'échauffer aujourd'hui : récupération des muscles visés, charge du premier exercice lourd. */
export function warmupWhy(o: { muscles: MuscleKey[]; pct: (m: MuscleKey) => number; heavy: { name: string; kg: number } | null; hoursSinceLast: number | null }) {
  const low = o.muscles.map((m) => ({ m, p: o.pct(m) })).filter((x) => x.p < 0.8).sort((a, b) => a.p - b.p)[0];
  const out: string[] = [];
  if (low) out.push(`Tes ${MUSCLE_LABEL[low.m].toLowerCase()} ne sont récupérés qu'à ${Math.round(low.p * 100)} % : un échauffement complet prépare les tissus encore fatigués.`);
  if (o.heavy) out.push(`Tu vas pousser ${String(o.heavy.kg).replace('.', ',')} kg au ${o.heavy.name.toLowerCase()} : la série légère règle le geste sans te fatiguer.`);
  if (o.hoursSinceLast != null && o.hoursSinceLast > 96) out.push(`Ta dernière séance date de ${Math.round(o.hoursSinceLast / 24)} jours : les articulations ont besoin d'un peu plus de temps pour se remettre en route.`);
  if (!out.length) out.push('5 à 10 minutes d\'échauffement augmentent la température des muscles et l\'amplitude, et réduisent le risque de blessure.');
  out.push('La série légère ne compte ni dans le volume, ni dans la récupération.');
  return out;
}
