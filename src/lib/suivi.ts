import { CheckIn, MealEntry, Profile, Session, WeighIn } from '../types';
import { GoalKind, kindOf } from './goal';
import { dailyTargets, today, volume } from './nutrition';
import { dayShift, lastDays, macroAvg, weightTrend } from './progress';

// ───── IMC ─────
export const bmi = (kg: number, cm: number) => (cm > 0 ? kg / Math.pow(cm / 100, 2) : 0);
export const BMI_ZONES = [
  { to: 18.5, label: 'Maigreur', color: '#A9C8F0' }, { to: 25, label: 'Normal', color: '#8FD9B6' },
  { to: 30, label: 'Surpoids', color: '#E9B872' }, { to: 40, label: 'Obésité', color: '#F08A6C' },
];
export const bmiZone = (v: number) => BMI_ZONES.find((z) => v < z.to) ?? BMI_ZONES[3];

// ───── Objectif ─────
export interface GoalInfo { startKg: number; nowKg: number; targetKg: number; pct: number; leftKg: number; etaDate: string | null; etaWeeks: number | null; rate: number | null; onTrack: 'ok' | 'slow' | 'fast' | 'wrong' | 'unknown'; kind?: GoalKind }
export function goalInfo(profile: Profile, weighIns: WeighIn[]): GoalInfo {
  const sorted = weighIns.slice().sort((a, b) => a.date.localeCompare(b.date));
  const tr = weightTrend(sorted);
  const nowKg = tr.latest ?? profile.weightKg, startKg = sorted[0]?.weightKg ?? profile.weightKg, targetKg = profile.targetKg;
  const span = targetKg - startKg;
  const pct = Math.abs(span) < 0.1 ? 1 : Math.max(0, Math.min(1, (nowKg - startKg) / span));
  const leftKg = targetKg - nowKg, rate = tr.ratePerWeek, want = Math.abs(profile.gainKgPerWeek) || 0.5;
  const dir = Math.sign(leftKg) || 1;
  const kind = kindOf(profile), keep = kind === 'keep';
  const eff = rate != null && rate * dir > 0.05 ? Math.abs(rate) : want;
  const etaWeeks = keep || Math.abs(leftKg) < 0.1 ? 0 : Math.ceil(Math.abs(leftKg) / eff);
  const d = new Date(); d.setDate(d.getDate() + etaWeeks * 7);
  let onTrack: GoalInfo['onTrack'] = 'unknown';
  if (rate != null && keep) onTrack = Math.abs(rate) <= 0.15 ? 'ok' : 'wrong';
  else if (rate != null) { const r = rate * dir; onTrack = r < 0 ? 'wrong' : r < want * 0.75 ? 'slow' : r > want * 1.35 ? 'fast' : 'ok'; }
  return { startKg, nowKg, targetKg, pct, leftKg, etaDate: etaWeeks ? d.toISOString().slice(0, 10) : null, etaWeeks, rate, onTrack, kind };
}
export const TRACK_TEXT: Record<GoalInfo['onTrack'], { label: string; color: string; text: string }> = {
  ok: { label: 'En bonne voie', color: '#8FD9B6', text: 'Ton rythme est dans la cible. Continue comme ça.' },
  slow: { label: 'Un peu lent', color: '#E9B872', text: 'Tu progresses, mais moins vite que prévu. Le conseil de la semaine te dit combien manger.' },
  fast: { label: 'Un peu rapide', color: '#E9A35E', text: 'Tu prends vite : une partie risque d\'être du gras. Le conseil de la semaine te dit combien manger.' },
  wrong: { label: 'À corriger', color: '#F08A6C', text: 'Ton poids ne va pas dans le bon sens. Vérifie que tu notes bien tout ce que tu manges.' },
  unknown: { label: 'Pas assez de données', color: '#948FA6', text: 'Pèse-toi au moins deux fois à une semaine d\'écart pour voir ta tendance.' },
};
export const frDate = (d: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', o).replace(/\.$/, '');
export const fnum = (n: number, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d).replace('.', ',');

/** Le rythme en mots, selon qu'on veut prendre, garder ou perdre du poids. */
export function trackLook(g: Pick<GoalInfo, 'onTrack' | 'kind' | 'rate'>): { label: string; color: string; text: string } {
  const t = TRACK_TEXT[g.onTrack];
  if (g.kind === 'keep' && g.onTrack === 'ok') return { ...t, label: 'Stable', text: 'Ton poids ne bouge pas : c\'est exactement ce que tu vises.' };
  if (g.kind === 'keep' && g.onTrack === 'wrong') return { ...t, text: `Ton poids ${(g.rate ?? 0) > 0 ? 'monte' : 'baisse'} alors que tu veux le garder. Le conseil de la semaine te dit combien manger.` };
  if (g.kind === 'loss' && g.onTrack === 'fast') return { ...t, text: 'Tu perds vite : tu risques de perdre aussi du muscle. Le conseil de la semaine te dit combien manger.' };
  return t;
}

// ───── Sommeil ─────
export const hhmm = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')} h ${String(x % 60).padStart(2, '0')}`; };
export const sleepHours = (c: CheckIn) => (c.bed == null || c.wake == null ? null : (((c.wake - c.bed) % 1440) + 1440) % 1440 / 60);
export const dur = (h: number) => `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

/** Note /100 : durée (60), ressenti (25), heure de coucher raisonnable (15). */
export function sleepScore(c: CheckIn): number | null {
  const h = sleepHours(c); if (h == null) return null;
  const d = h >= 8 ? (h > 10 ? 50 : 60) : Math.max(0, (h / 8) * 60);
  const q = c.sleepQ ? ((c.sleepQ - 1) / 4) * 25 : 15;
  const bed = (c.bed ?? 0) < 360 ? (c.bed ?? 0) + 1440 : (c.bed ?? 0); // 00h30 = 1470
  const b = bed <= 1470 ? 15 : Math.max(0, 15 - ((bed - 1470) / 30) * 3);
  return Math.round(d + q + b);
}
export type Phase = 'light' | 'deep' | 'rem';
export const PHASE_LOOK: Record<Phase, { label: string; color: string }> = { light: { label: 'Léger', color: '#818CF8' }, deep: { label: 'Profond', color: '#9B7BFF' }, rem: { label: 'Paradoxal', color: '#BCD9F5' } };
/** Estimation par cycles de 90 min (le sommeil profond domine en début de nuit, le paradoxal en fin). Ce n'est PAS une mesure. */
export function sleepPhases(hours: number) {
  const n = Math.max(1, Math.round((hours * 60) / 90)), L = (hours * 60) / n;
  const deepS = [0.3, 0.22, 0.14, 0.08, 0.05, 0.04], remS = [0.1, 0.17, 0.23, 0.29, 0.33, 0.35];
  const segs: { kind: Phase; min: number }[] = [];
  for (let i = 0; i < n; i++) { const dp = deepS[Math.min(i, 5)], rm = remS[Math.min(i, 5)]; segs.push({ kind: 'light', min: L * (1 - dp - rm) * 0.55 }, { kind: 'deep', min: L * dp }, { kind: 'light', min: L * (1 - dp - rm) * 0.45 }, { kind: 'rem', min: L * rm }); }
  const tot = (k: Phase) => Math.round(segs.filter((s) => s.kind === k).reduce((a, s) => a + s.min, 0));
  return { segs, deep: tot('deep'), rem: tot('rem'), light: tot('light'), cycles: n };
}
export const sleepVerdict = (h: number, score: number) =>
  h < 6 ? 'Nuit trop courte : ta récupération musculaire en souffre. Vise 8 h cette nuit.' : h < 7 ? 'Un peu court pour progresser. 7 h 30 à 9 h, c\'est l\'idéal pour récupérer.' : score >= 80 ? 'Excellente nuit : le muscle se construit pendant que tu dors.' : 'Bonne nuit. Un coucher plus régulier la rendrait encore meilleure.';

// ───── Semaine ─────
export interface WeekStats { kcal: number; protein: number; days: number; span: number; sessions: number; volume: number; sleep: number | null; mood: number | null; energy: number | null; water?: number }
export function weekStats(end: string, meals: MealEntry[], sessions: Session[], checkins: CheckIn[]): WeekStats {
  const days = lastDays(7, end), a = macroAvg(meals, days), ss = sessions.filter((x) => days.includes(x.date));
  const ci = checkins.filter((x) => days.includes(x.date));
  const avg = (xs: (number | null | undefined)[]) => { const v = xs.filter((x): x is number => x != null); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
  return { kcal: a.kcal, protein: a.protein, days: a.days, span: a.span, sessions: ss.length, volume: Math.round(ss.reduce((t, x) => t + volume(x), 0)), sleep: avg(ci.map(sleepHours)), mood: avg(ci.map((x) => x.mood)), energy: avg(ci.map((x) => x.energy)) };
}
export const prevEnd = () => dayShift(today(), -7);

/** Score /100 de la semaine : calories (25), protéines (20), régularité de saisie (15), séances (20), sommeil (10), poids (10). */
export function weekScore(w: WeekStats, profile: Profile, g: GoalInfo, target?: { kcal: number; protein: number }): { total: number; parts: { label: string; got: number; max: number }[] } {
  const t = target ?? dailyTargets(profile);
  const near = (v: number, tg: number) => (tg ? Math.max(0, 1 - Math.abs(v - tg) / tg / 0.35) : 0);
  const parts = [
    { label: 'Calories', max: 25, got: w.days ? near(w.kcal, t.kcal) * 25 : 0 },
    { label: 'Protéines', max: 20, got: w.days ? Math.min(1, w.protein / t.protein) * 20 : 0 },
    { label: 'Saisie régulière', max: 15, got: (w.days / Math.max(1, w.span)) * 15 },
    { label: 'Séances', max: 20, got: Math.min(1, w.sessions / 4) * 20 },
    { label: 'Sommeil', max: 10, got: w.sleep != null ? Math.min(1, w.sleep / 8) * 10 : 5 },
    { label: 'Poids', max: 10, got: g.onTrack === 'ok' ? 10 : g.onTrack === 'unknown' ? 5 : g.onTrack === 'wrong' ? 1 : 6 },
  ].map((p) => ({ ...p, got: Math.round(p.got) }));
  return { total: parts.reduce((a, p) => a + p.got, 0), parts };
}
/** Note de la semaine en mots. Une semaine loin de la cible en calories n'est pas appelée « bonne », même si le reste suit. */
export const weekLook = (sc: { total: number; parts: { label: string; got: number; max: number }[] }) => {
  const k = sc.parts.find((p) => p.label === 'Calories');
  return sc.total >= 60 && k && k.got < k.max * 0.4 ? { label: 'Calories à revoir', color: '#E9B872' } : scoreLook(sc.total);
};
export const nightLook = (n: number) => ({ ...scoreLook(n), label: n >= 80 ? 'Très bonne nuit' : n >= 60 ? 'Bonne nuit' : n >= 40 ? 'Nuit moyenne' : 'Mauvaise nuit' });
/** Conseil réaliste : au-delà de 400 kcal d'écart, une seule collation ne suffit pas, on répartit et on monte par étapes. */
export function gapTip(kcal: number, target: number) {
  const gap = Math.round((target - kcal) / 50) * 50, head = `Tu es à ${kcal} kcal par jour pour ${target} visées.`;
  if (gap <= 400) return `${head} Ajoute une collation de ${gap} kcal (shaker, beurre de cacahuète, banane).`;
  if (gap <= 900) return `${head} Ajoute une collation de 300 kcal et environ ${Math.round((gap - 300) / 3 / 10) * 10} kcal à chacun de tes 3 repas (plus de féculents, un filet d'huile d'olive).`;
  return `${head} L'écart est grand : vérifie d'abord que tu notes tout, puis monte par étapes, avec 300 à 400 kcal de plus par jour cette semaine.`;
}
export const scoreLook = (n: number) => (n >= 80 ? { label: 'Semaine solide', color: '#8FD9B6' } : n >= 60 ? { label: 'Bonne semaine', color: '#C9B8FF' } : n >= 40 ? { label: 'À relancer', color: '#E9B872' } : { label: 'Semaine difficile', color: '#F08A6C' });

export interface Tip { good: boolean; text: string }
/** Conseils concrets pour la semaine suivante, d'après les chiffres (règles simples, sans IA). */
export function weekTips(w: WeekStats, p: WeekStats, profile: Profile, g: GoalInfo, target?: { kcal: number; protein: number }): Tip[] {
  const t = (target ?? dailyTargets(profile)) as ReturnType<typeof dailyTargets>, out: Tip[] = [], loss = kindOf(profile) === 'loss';
  if (w.days < 5) out.push({ good: false, text: `${w.days ? `Tu n'as noté que ${w.days} jour${w.days > 1 ? 's' : ''} sur ${w.span}` : 'Tu n\'as rien noté cette semaine'}. Sans saisie, impossible d'ajuster : essaie d'en noter au moins 6.` });
  else out.push({ good: true, text: `${w.days} jours saisis sur ${w.span} : ton suivi est fiable.` });
  if (w.days >= 3) {
    if (w.kcal < t.kcal * 0.9) out.push({ good: false, text: loss ? `Tu manges moins que prévu (${w.kcal} pour ${t.kcal} kcal par jour). Ne descends pas plus bas : tu perdrais du muscle et de l'énergie.` : gapTip(w.kcal, t.kcal) });
    else if (w.kcal > t.kcal * 1.12) out.push({ good: false, text: `Tu dépasses ton objectif (${w.kcal} pour ${t.kcal} kcal par jour). ${loss ? 'C\'est ce qui freine ta perte : commence par les boissons sucrées, les sauces et les grignotages.' : 'Resserre un peu pour limiter le gras.'}` });
    else out.push({ good: true, text: 'Calories au bon niveau toute la semaine.' });
    if (w.protein < t.protein * 0.9) out.push({ good: false, text: `Protéines : ${w.protein} g par jour pour ${t.protein} visés. Ajoute une source à chaque repas (œufs, skyr, poulet, whey).` });
    else out.push({ good: true, text: `Protéines à ${w.protein} g par jour : objectif atteint.` });
  }
  if (w.sessions < 3) out.push({ good: false, text: `${w.sessions ? `${w.sessions} séance${w.sessions > 1 ? 's' : ''}` : 'Aucune séance'} sur les 7 derniers jours. Vise 3 à 4 ${kindOf(profile) === 'loss' ? 'pour garder ton muscle' : 'pour progresser'}.` });
  else out.push({ good: true, text: `${w.sessions} séances : belle régularité.` });
  if (p.volume > 0 && w.volume > 0) out.push(w.volume >= p.volume ? { good: true, text: `Volume d'entraînement en hausse (${Math.round(((w.volume - p.volume) / p.volume) * 100)} %).` } : { good: false, text: 'Volume d\'entraînement en baisse : tente d\'ajouter une série ou 2,5 kg sur tes mouvements de base.' });
  if (w.sleep != null) out.push(w.sleep < 7 ? { good: false, text: `Sommeil moyen de ${dur(w.sleep)} : c'est le levier le plus simple. Couche-toi 30 min plus tôt.` } : { good: true, text: `Sommeil moyen de ${dur(w.sleep)} : parfait pour récupérer.` });
  if (g.onTrack !== 'unknown') out.push({ good: g.onTrack === 'ok', text: trackLook(g).text });
  return out.sort((a, b) => Number(a.good) - Number(b.good));
}

// ───── Records de force ─────
export interface Record1 { id: string; name: string; best1rm: number; first1rm: number; heaviest: number; lastDate: string }
export const epley = (w: number, r: number) => (r <= 1 ? w : w * (1 + r / 30));
export function strengthRecords(sessions: Session[]): Record1[] {
  const m = new Map<string, Record1>();
  sessions.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((s) => s.exercises.forEach((e) => {
    const top = Math.max(0, ...e.sets.filter((x) => x.weightKg > 0).map((x) => epley(x.weightKg, x.reps)));
    const hv = Math.max(0, ...e.sets.map((x) => x.weightKg));
    if (!top) return;
    const r = m.get(e.exerciseId);
    if (!r) m.set(e.exerciseId, { id: e.exerciseId, name: e.name, best1rm: top, first1rm: top, heaviest: hv, lastDate: s.date });
    else { r.best1rm = Math.max(r.best1rm, top); r.heaviest = Math.max(r.heaviest, hv); r.lastDate = s.date; }
  }));
  return Array.from(m.values()).sort((a, b) => b.best1rm - a.best1rm);
}
