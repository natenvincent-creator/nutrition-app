import { swapReps } from '../data/holds';
import { Pain, PainZone, Session } from '../types';
import { PainChange, moveFor } from '../lib/pain';
import { Live, LiveItem, makeItem } from './live';

/** Adapte la suite d'une séance en cours. `only` : zone signalée à l'instant, les autres douleurs étant déjà prises en compte. Les séries faites sont gardées ; échauffement et étirements ne changent pas. */
export function adaptLive(l: Live, pains: Pain[], sessions: Session[], only?: PainZone): { live: Live; changes: PainChange[] } {
  const used = l.items.map((x) => x.exerciseId), changes: PainChange[] = [], items: LiveItem[] = [];
  l.items.forEach((it) => {
    const left = it.sets.filter((t) => !t.done), done = it.sets.filter((t) => t.done), bk = it.block ?? 'main';
    if (!left.length || it.drill || bk === 'warmup' || bk === 'cooldown') { items.push(it); return; }
    const kg = Math.max(0, ...it.sets.map((t) => t.kg)), now = only ? pains.filter((p) => p.zone === only) : pains;
    const m0 = moveFor(it.exerciseId, it.reps, now, sessions, used, kg), m = m0.act === 'swap' ? moveFor(it.exerciseId, it.reps, pains, sessions, used, kg) : m0;
    if (m.act === 'keep' || (m.act === 'light' && it.eased)) { items.push(it); return; }
    // un finisher ne se remplace pas : son protocole dépend de l'exercice
    const act = it.fin && m.act === 'swap' ? 'drop' : m.act;
    changes.push({ from: it.name, act, to: act === 'swap' ? m.to!.name : undefined, k: m.k });
    if (act === 'light') { const k = m.k ?? 1, ease = (v: number) => (v * k >= 20 ? Math.round((v * k) / 2.5) * 2.5 : v > 0 ? Math.max(1, Math.round(v * k)) : 0); items.push({ ...it, eased: true, sets: it.sets.map((t) => (t.done ? t : { ...t, kg: ease(t.kg) })) }); return; }
    if (done.length) items.push({ ...it, sets: done });
    if (act === 'swap') { used.push(m.to!.id); items.push({ ...makeItem({ exerciseId: m.to!.id, name: m.to!.name, sets: left.length, reps: swapReps(it.exerciseId, m.to!.id, it.reps), weightKg: m.to!.kg }, sessions), block: bk, superset: it.superset, added: true }); }
  });
  const next = items.findIndex((it) => it.sets.some((t) => !t.done));
  return { changes, live: { ...l, items, idx: Math.max(0, next < 0 ? items.length - 1 : next), ...(changes.length ? { restEnd: null, hold: null, restTotal: 0 } : {}) } };
}
