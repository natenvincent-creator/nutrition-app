import { aimText, holdValue, isHold } from '../data/holds';
import type { LiveItem } from './live';
import { countedSet } from './live';
import { Program, ProgramExercise } from '../types';
import { finisher } from '../data/finishers';
import { info, liftName } from '../data/liftInfo';

/**
 * Fin de séance : ce qui a changé par rapport à la séance type (exercice ajouté, série en plus, charge, superset, finisher…).
 * Chaque changement peut être coché pour mettre à jour la séance type, ou enregistré dans une nouvelle séance.
 */
export interface Change { key: string; kind: 'add' | 'skip' | 'sets' | 'load' | 'reps' | 'superset' | 'finisher' | 'order'; title: string; detail: string; exerciseId?: string; on: boolean }

const kgTxt = (v: number) => `${String(v).replace('.', ',')} kg`;
const mode = (xs: number[]) => { const n: Record<number, number> = {}; xs.forEach((x) => (n[x] = (n[x] ?? 0) + 1)); return Number(Object.keys(n).sort((a, b) => n[+b] - n[+a])[0]); };
const work = (it: LiveItem) => it.sets.filter((t) => countedSet(it, t) && (t.type ?? 'n') !== 'd');

export function diffSession(p: Program, items: LiveItem[]): Change[] {
  const main = items.filter((i) => (i.block ?? 'main') === 'main');
  const out: Change[] = [];
  const planIds = p.exercises.map((e) => e.exerciseId);
  main.forEach((it) => {
    const w = work(it);
    if (!planIds.includes(it.exerciseId)) {
      if (w.length) out.push({ key: `add:${it.exerciseId}`, kind: 'add', title: `Exercice ajouté : ${it.name}`, detail: `${aimText(it.exerciseId, w.length, mode(w.map((t) => t.reps)))}${w[0].kg ? ` · ${kgTxt(Math.max(...w.map((t) => t.kg)))}` : ''}`, exerciseId: it.exerciseId, on: true });
      return;
    }
    const e = p.exercises.find((x) => x.exerciseId === it.exerciseId)!;
    if (!w.length) return;
    if (w.length !== e.sets) out.push({ key: `sets:${e.exerciseId}`, kind: 'sets', title: `${w.length > e.sets ? '+' : '−'}${Math.abs(w.length - e.sets)} série${Math.abs(w.length - e.sets) > 1 ? 's' : ''} : ${e.name}`, detail: `${e.sets} → ${w.length} séries`, exerciseId: e.exerciseId, on: w.length > e.sets });
    const top = Math.max(...w.map((t) => t.kg));
    if (top > 0 && e.weightKg != null && top !== e.weightKg) out.push({ key: `load:${e.exerciseId}`, kind: 'load', title: `Charge : ${e.name}`, detail: `${kgTxt(e.weightKg)} → ${kgTxt(top)}`, exerciseId: e.exerciseId, on: true });
    const r = mode(w.map((t) => t.reps));
    // Seule une hausse est proposée : une baisse de reps en fin de séance vient de la fatigue, pas d'un changement de plan.
    const was = holdValue(e.exerciseId, e.reps), secs = isHold(e.exerciseId);
    if (r && r > was) out.push({ key: `reps:${e.exerciseId}`, kind: 'reps', title: `${secs ? 'Durée' : 'Répétitions'} : ${e.name}`, detail: `${was} → ${r} ${secs ? 's' : 'reps'}`, exerciseId: e.exerciseId, on: false });
  });
  p.exercises.forEach((e) => {
    const it = main.find((x) => x.exerciseId === e.exerciseId);
    if (!it || !work(it).length) out.push({ key: `skip:${e.exerciseId}`, kind: 'skip', title: `Pas fait : ${e.name}`, detail: 'Le retirer de la séance type', exerciseId: e.exerciseId, on: false });
  });
  // Supersets créés pendant la séance.
  const groups: Record<string, LiveItem[]> = {};
  main.forEach((it) => { if (it.superset) (groups[it.superset] ??= []).push(it); });
  Object.entries(groups).forEach(([g, its]) => {
    if (its.length < 2) return;
    const planned = its.every((it) => { const e = p.exercises.find((x) => x.exerciseId === it.exerciseId); return e?.superset && e.superset === p.exercises.find((x) => x.exerciseId === its[0].exerciseId)?.superset; });
    if (!planned) out.push({ key: `ss:${g}`, kind: 'superset', title: 'Superset', detail: its.map((i) => i.name).join(' + '), on: true });
  });
  // Ordre des exercices prévus.
  const doneOrder = main.filter((it) => planIds.includes(it.exerciseId) && work(it).length).map((it) => it.exerciseId);
  const planOrder = planIds.filter((id) => doneOrder.includes(id));
  if (doneOrder.join() !== planOrder.join()) out.push({ key: 'order', kind: 'order', title: 'Ordre des exercices', detail: doneOrder.map(liftName).join(' → '), on: false });
  // Finisher.
  const fin = items.find((i) => i.block === 'finisher' && i.fin && i.sets.some((t) => t.done));
  if (fin?.fin && (fin.fin.id !== p.finisher?.id || fin.exerciseId !== p.finisher?.exerciseId)) {
    out.push({ key: 'fin', kind: 'finisher', title: p.finisher ? 'Finisher changé' : 'Finisher ajouté', detail: `${finisher(fin.fin.id).name} · ${fin.name}`, on: true });
  }
  const rank = ['add', 'superset', 'finisher', 'sets', 'load', 'reps', 'order', 'skip'];
  return out.sort((a, b) => rank.indexOf(a.kind) - rank.indexOf(b.kind));
}

/** Applique les changements cochés à la séance type. */
export function applyChanges(p: Program, items: LiveItem[], changes: Change[]): Program {
  const on = new Set(changes.filter((c) => c.on).map((c) => c.key));
  const main = items.filter((i) => (i.block ?? 'main') === 'main');
  let ex: ProgramExercise[] = p.exercises.map((e) => ({ ...e }));
  const fromItem = (it: LiveItem): ProgramExercise => {
    const w = work(it);
    return { exerciseId: it.exerciseId, name: it.name, sets: Math.max(1, w.length), reps: w.length ? mode(w.map((t) => t.reps)) : it.reps, weightKg: w.length && Math.max(...w.map((t) => t.kg)) ? Math.max(...w.map((t) => t.kg)) : undefined, restSec: it.restSec || info(it.exerciseId).rest };
  };
  ex = ex.map((e) => {
    const it = main.find((x) => x.exerciseId === e.exerciseId); if (!it) return e;
    const w = work(it); const n = { ...e };
    if (on.has(`sets:${e.exerciseId}`)) n.sets = w.length;
    if (on.has(`load:${e.exerciseId}`)) n.weightKg = Math.max(...w.map((t) => t.kg));
    if (on.has(`reps:${e.exerciseId}`)) n.reps = mode(w.map((t) => t.reps));
    return n;
  }).filter((e) => !on.has(`skip:${e.exerciseId}`));
  if (on.has('order')) {
    const ord = main.map((it) => it.exerciseId);
    ex.sort((a, b) => (ord.indexOf(a.exerciseId) + 1 || 999) - (ord.indexOf(b.exerciseId) + 1 || 999));
  }
  // Exercices ajoutés : placés après l'exercice qui les précédait pendant la séance.
  main.forEach((it, k) => {
    if (!on.has(`add:${it.exerciseId}`) || ex.some((e) => e.exerciseId === it.exerciseId)) return;
    let at = ex.length;
    for (let j = k - 1; j >= 0; j--) { const idx = ex.findIndex((e) => e.exerciseId === main[j].exerciseId); if (idx >= 0) { at = idx + 1; break; } }
    ex.splice(at, 0, fromItem(it));
  });
  changes.filter((c) => c.on && c.kind === 'superset').forEach((c) => {
    const g = c.key.slice(3);
    main.filter((it) => it.superset === g).forEach((it) => { const e = ex.find((x) => x.exerciseId === it.exerciseId); if (e) e.superset = g; });
  });
  let fin = p.finisher;
  if (on.has('fin')) { const f = items.find((i) => i.block === 'finisher' && i.fin && i.sets.some((t) => t.done)); if (f?.fin) fin = { id: f.fin.id, exerciseId: f.exerciseId }; }
  return { ...p, exercises: ex, finisher: fin };
}

/** Séance type construite à partir d'une séance libre (tout ce qui a été fait). */
export function programFromItems(id: string, name: string, items: LiveItem[]): Program {
  const main = items.filter((i) => (i.block ?? 'main') === 'main' && work(i).length);
  const fin = items.find((i) => i.block === 'finisher' && i.fin && i.sets.some((t) => t.done));
  return {
    id, name, warmup: items.some((i) => i.block === 'warmup') ? 'auto' : 'off', cooldown: items.some((i) => i.block === 'cooldown'),
    finisher: fin?.fin ? { id: fin.fin.id, exerciseId: fin.exerciseId } : null,
    exercises: main.map((it) => { const w = work(it); return { exerciseId: it.exerciseId, name: it.name, sets: w.length, reps: mode(w.map((t) => t.reps)), weightKg: Math.max(...w.map((t) => t.kg)) || undefined, restSec: it.restSec || info(it.exerciseId).rest, superset: it.superset && main.filter((x) => x.superset === it.superset).length > 1 ? it.superset : undefined }; }),
  };
}
