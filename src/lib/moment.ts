import { GoalKind } from './goal';
import { CheckIn, MealEntry, MealSlot, Session } from '../types';
import { DayPlan } from './plan';
import { RecoveryReport } from './recovery';
import { Cand, candText, rescueSnacks, restEquivalents, snackTotal } from './gadgets';
import { habitualMeal, qtyLabel } from './habits';
import { entryFor, sum } from './nutrition';
import { foodById } from './portions';
import { sleepHours } from './suivi';

/**
 * L'accueil selon l'heure : UNE chose à faire maintenant (repas, avant séance, séance, fin de journée), la phrase d'Olos,
 * et le moment qui décide des trois lignes à ouvrir. Tout est calculé sur le téléphone, sans appel à l'IA.
 */
export type Moment = 'matin' | 'journee' | 'soir';
export const momentAt = (h: number, sessionDone: boolean): Moment => (h >= 4 && h < 11 ? 'matin' : h >= 20 || h < 4 || (sessionDone && h >= 18) ? 'soir' : 'journee');

type Entry = Omit<MealEntry, 'id' | 'date' | 'meal'>;
export interface FocusItem { key: string; badge: string; title: string; sub: string; entries: Entry[] }
export interface Focus { kind: 'meal' | 'pre' | 'session' | 'rescue' | 'done'; eyebrow: string; title: string; sub: string; items: FocusItem[]; slotId?: string }

const r = Math.round;
const n = (v: number) => r(v).toLocaleString('fr-FR');
export const clockText = (h: number) => { const m = r(h * 60); return `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };
/** « 1 h 30 », « 45 min » (arrondi à 5 minutes). */
export const spanText = (h: number) => { const m = Math.max(5, r((h * 60) / 5) * 5); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };

export interface FocusInput {
  clock: number; plan: DayPlan; slots: MealSlot[]; meals: MealEntry[]; day: string; todays: MealEntry[]; weightKg: number;
  left: { kcal: number; protein: number }; cands: Cand[]; slotNow: string; kind?: GoalKind;
}

const item = (x: Cand): FocusItem => { const { ...e } = x.entry as Entry & { meal?: string }; delete e.meal; return { key: x.key, badge: x.name, title: cap(candText(x)), sub: `${n(x.macros.kcal)} kcal, ${n(x.macros.protein)} g de protéines`, entries: [e] }; };
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** En-cas d'avant séance : des glucides selon le temps qu'il reste (moins d'une heure : seulement un fruit). */
export function preSnack(weightKg: number, hoursLeft: number): { carbs: number; items: FocusItem[] } {
  const banana = foodById('banane'), oats = foodById('flocons-d-avoine');
  const out: FocusItem[] = []; let carbs = 0;
  const push = (f: typeof banana, grams: number, title: string) => {
    if (!f) return;
    const { date, meal, ...e } = entryFor(f, grams, '');
    carbs += e.carbs; out.push({ key: f.id, badge: f.name, title, sub: `${r(e.carbs)} g de glucides, ${n(e.kcal)} kcal`, entries: [e] });
  };
  push(banana, 120, '1 banane');
  if (hoursLeft >= 1 && oats?.carbs) { const g = Math.min(100, r(((weightKg - carbs) / oats.carbs) * 10) * 10); if (g >= 30) push(oats, g, `Flocons d'avoine, ${g} g`); }
  return { carbs: r(carbs), items: out };
}

/** En prise de masse, un en-cas maigre ne suffit pas : on ajoute 1 ou 2 aliments sucrés ou une boisson, sans dépasser 600 kcal ni ce qui reste. */
export function topUp(base: Cand[], left: number, cands: Cand[]): Cand[] {
  const goal = Math.min(600, left), out = [...base];
  while (out.length < 3) {
    const room = goal - snackTotal(out).kcal;
    if (room < goal * 0.3) break;
    const next = cands.filter((x) => x.kind !== 'sale' && x.macros.kcal >= 60 && x.macros.kcal <= room && !out.some((y) => y.key === x.key || (y.kind === 'boisson' && x.kind === 'boisson')))
      .sort((a, b) => b.macros.kcal + (b.habit ? 60 : 0) - a.macros.kcal - (a.habit ? 60 : 0))[0];
    if (!next) break;
    out.push(next);
  }
  return out;
}

/** La seule grande carte de l'accueil. */
export function focusNow(o: FocusInput): Focus {
  const { clock, plan, left, cands, slotNow, meals, day, todays } = o;
  const ses = plan.steps.find((s) => s.kind === 'session' && !s.done);
  const toSes = ses ? ses.at - clock : NaN;
  if (ses && toSes <= 2.5 && toSes > -2.5) {
    const late = todays.filter((m) => m.meal === slotNow);
    const fed = sum(late).carbs >= o.weightKg * 0.35;
    if (toSes > 0.4 && !fed && left.kcal > 100) {
      const p = preSnack(o.weightKg, toSes);
      if (p.items.length) return { kind: 'pre', eyebrow: 'Avant la séance', title: `${p.carbs} g de glucides`, sub: `L'énergie qu'il te faut pour ta séance de ${clockText(ses.at)}.`, items: p.items, slotId: slotNow };
    }
    return { kind: 'session', eyebrow: toSes > 0.75 ? `À ${clockText(ses.at)}` : 'Maintenant', title: ses.title, sub: ses.sub, items: [] };
  }
  const next = plan.steps.find((s) => s.kind === 'meal' && !s.done && !s.late);
  const evening = clock >= 19.5 || !next;
  if (evening && clock >= 14 && left.kcal >= 60 && todays.length > 0 && !(next && clock < next.at + 1)) {
    const combos = left.protein >= 20 ? rescueSnacks(left, cands) : [];
    // le plus nourrissant en protéines d'abord, complété en calories ; sans manque de protéines, de quoi finir les calories
    const first = combos.sort((a, b) => Math.min(left.protein, snackTotal(b).protein) - Math.min(left.protein, snackTotal(a).protein))[0] ?? (left.kcal >= 150 && o.kind !== 'loss' ? restEquivalents(left, cands)[0] : undefined);
    const best = first && combos.length && (o.kind ?? 'gain') === 'gain' ? topUp(first, left.kcal, cands) : first;
    if (best) { const t = snackTotal(best); return { kind: 'rescue', eyebrow: 'Finir la journée', title: left.protein >= 20 ? 'Sauve ma journée' : 'De quoi finir', sub: `${n(t.kcal)} kcal et ${n(t.protein)} g de protéines sur les ${n(left.kcal)} kcal qui restent.`, items: best.map(item), slotId: slotNow }; }
  }
  if (next && left.kcal > 60) {
    const v = next.goal, habit = habitualMeal(meals, next.slotId!, day);
    const items: FocusItem[] = habit ? [{ key: 'habit', badge: habit.items[0].name, title: "Comme d'habitude", sub: `${habit.items.slice(0, 4).map((m, i) => { const t = `${m.name.replace(/\s+cuite?s?$/i, '')} ${qtyLabel(m)}`; return i ? t.charAt(0).toLowerCase() + t.slice(1) : t; }).join(', ')}${habit.items.length > 4 ? '…' : ''} : ${n(habit.kcal)} kcal`, entries: habit.items.map(({ id, date, meal, ...e }) => e) }] : [];
    return { kind: 'meal', eyebrow: next.at - clock > 1.25 ? `À ${clockText(next.at)}` : 'Maintenant', title: next.title, sub: v ? `Vise ${n(v.kcal)} kcal et ${v.protein} g de protéines.` : next.sub, items, slotId: next.slotId };
  }
  if (!todays.length) return { kind: 'meal', eyebrow: 'Maintenant', title: 'Rien de noté', sub: `Il te reste ${n(left.kcal)} kcal et ${Math.max(0, Math.round(left.protein))} g de protéines à viser. Une photo ou une phrase suffit pour rattraper la journée.`, items: [], slotId: slotNow };
  // « bouclée » seulement si les calories y sont vraiment : sinon il reste de la marge, on le dit
  const eatenKcal = todays.reduce((a, m) => a + m.kcal, 0);
  if (left.kcal > 60 && left.kcal > 0.15 * (left.kcal + eatenKcal)) return { kind: 'done', eyebrow: 'Aujourd’hui', title: 'Encore de la marge', sub: `Il reste ${n(left.kcal)} kcal à manger : une collation ou un vrai repas t'y amènent.`, items: [], slotId: slotNow };
  return { kind: 'done', eyebrow: 'Aujourd’hui', title: 'Journée bouclée', sub: left.kcal <= 60 ? 'Ton objectif de calories est atteint.' : `Il reste ${n(left.kcal)} kcal, rien d'obligatoire ce soir.`, items: [] };
}

/** La phrase d'Olos : ce qui compte le plus à cette heure, tiré de tes données. */
export function olosLine(o: { clock: number; moment: Moment; plan: DayPlan; rec: RecoveryReport; night: CheckIn | undefined; left: { kcal: number; protein: number }; focus: Focus; eaten: number; kind?: GoalKind }): string {
  const { clock, moment, plan, rec, night, left, focus } = o;
  const h = night ? sleepHours(night) : null;
  const ses = plan.steps.find((s) => s.kind === 'session' && !s.done);
  if (ses && focus.kind === 'pre') return `Séance dans ${spanText(ses.at - clock)}. Mange maintenant pour avoir de l'énergie.`;
  if (ses && focus.kind === 'session') return ses.at - clock > 0.2 ? `Séance dans ${spanText(ses.at - clock)}. Tes muscles sont prêts à ${r(plan.restPct * 100)} %.` : `C'est l'heure de ta séance. Tes muscles sont prêts à ${r(plan.restPct * 100)} %.`;
  if (moment === 'matin') {
    const a = h == null ? null : `${clockText(h)} de sommeil`;
    if (a) return h! < 6.5 ? `${a}, c'est court. Mange bien et garde la séance légère.` : rec.score >= 75 ? `${a}, corps bien reposé. ${plan.trainingDay ? 'Bon jour pour pousser.' : 'Bonne base pour la journée.'}` : `${a}. ${rec.headline}.`;
    return plan.trainingDay ? `${rec.headline}. Séance conseillée : ${plan.program!.name}.` : `${rec.headline}. Commence par un bon repas.`;
  }
  if (moment === 'soir') {
    const start = plan.sessionDone ? 'Belle séance. ' : '';
    if (left.protein >= 15 && left.kcal >= 60) return `${start}Il te manque ${r(left.protein)} g de protéines pour finir la journée.`;
    if (o.kind && o.kind !== 'gain' && left.kcal < -150) return `${start}${n(-left.kcal)} kcal au-dessus de ta cible. Demain, reprends normalement.`;
    if (o.kind === 'loss' && left.kcal > 250) return `${start}Il te reste ${n(left.kcal)} kcal. Mange à ta faim, sans sauter le dîner.`;
    if (left.kcal > 250) return `${start}Encore ${n(left.kcal)} kcal pour ${o.kind === 'keep' ? 'garder ton poids' : 'ton objectif de prise de masse'}.`;
    return `${start}Tout est là pour récupérer cette nuit.`;
  }
  if (plan.sessionDone) return left.protein >= 20 ? `Séance faite. Encore ${r(left.protein)} g de protéines pour bien récupérer.` : 'Séance faite, protéines au rendez-vous. Rien à ajouter.';
  if (ses) return `${ses.title} à ${clockText(ses.at)}. D'ici là, garde le rythme des repas.`;
  return left.protein >= 20 ? `Jour de repos : ${r(left.protein)} g de protéines à répartir d'ici ce soir.` : 'Jour de repos bien rempli. Continue comme ça.';
}

/** Heure habituelle de tes séances (médiane des 8 dernières lancées dans l'appli), à la demi-heure ; null tant qu'il y en a moins de 2. */
export function usualSessionHour(sessions: Session[]): number | null {
  const t = sessions.filter((s) => s.start != null).sort((a, b) => a.date.localeCompare(b.date)).slice(-8).map((s) => s.start!).sort((a, b) => a - b);
  if (t.length < 2) return null;
  const m = t.length % 2 ? t[t.length >> 1] : (t[t.length / 2 - 1] + t[t.length / 2]) / 2;
  return Math.max(6, Math.min(22, r(m / 30) / 2));
}
