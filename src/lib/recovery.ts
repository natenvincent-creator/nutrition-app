import { CheckIn, MealEntry, Profile, Session, Settings, WaterLog } from '../types';
import { MUSCLE_KEYS, MUSCLE_SHORT, MuscleKey, liftMuscles } from '../sport/muscles';
import { dailyTargets, sum } from './nutrition';
import { sleepHours, sleepScore } from './suivi';

const H = 36e5, DAY = 24 * H;
/** Les séances n'ont qu'une date : on les place à 18 h. */
const atDay = (d: string) => new Date(d.length === 10 ? `${d}T18:00:00` : d).getTime();
const iso = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Heures de récupération de base après ~6 séries lourdes (gros muscles plus lents). */
export const NEED_H: Record<MuscleKey, number> = { pecs: 60, delts: 48, traps: 48, biceps: 42, triceps: 42, forearms: 30, abs: 30, obliques: 30, lats: 60, lombaires: 60, glutes: 66, quads: 72, ischios: 72, adductors: 54, calves: 36 };

export interface MuscleRec { m: MuscleKey; pct: number; hoursLeft: number; sets: number; last?: number; lastTitle?: string; sore?: number; weekSets: number }
export interface Factor { key: 'sleep' | 'protein' | 'kcal' | 'water'; label: string; value: string; sub: string; pct: number | null }
export interface RecoveryReport {
  muscles: MuscleRec[]; score: number; headline: string; sub: string; factors: Factor[];
  load: { ratio: number | null; label: string; days: number[] }; advice: { icon: 'moon' | 'leaf' | 'drop' | 'stretch' | 'flame'; text: string }[];
  ready: string[]; trained: boolean; /** Faux tant que rien n'est noté (séance, nuit, repas ou eau de la veille) : le score n'est alors qu'une valeur par défaut. */ hasData: boolean;
}

/** Couleur d'un état de récupération : prêt (sève), en cours (ambre), fatigué (braise). */
export const pctColor = (p: number) => (p >= 0.9 ? '#8FD9B6' : p >= 0.65 ? '#E9B872' : '#F08A6C');

/** « ce soir », « demain matin », « jeudi après-midi ». Une échéance en pleine nuit devient le matin. */
export function etaText(hours: number, now = Date.now()) {
  if (hours <= 0) return 'Prêt';
  const t = new Date(now + hours * H), d0 = new Date(now); d0.setHours(0, 0, 0, 0);
  const day = Math.floor((t.getTime() - d0.getTime()) / DAY), hh = t.getHours();
  const part = hh < 12 ? 'matin' : hh < 18 ? 'après-midi' : 'soir';
  const when = day === 0 ? (part === 'après-midi' ? 'cet après-midi' : `ce ${part}`) : `${day === 1 ? 'demain' : t.toLocaleDateString('fr-FR', { weekday: 'long' })} ${part}`;
  return `Prêt ${when}`;
}
export const pctText = (p: number) => `${Math.round(p * 100)} %`;

/**
 * Récupération muscle par muscle et forme du jour.
 * Chaque séance des 6 derniers jours fatigue ses muscles (principal : 1 série = 1, secondaire : 0,5) ;
 * le temps nécessaire grandit avec le nombre de séries, puis s'ajuste au sommeil, aux protéines et aux courbatures déclarées.
 */
export function recoveryReport(o: { sessions: Session[]; meals: MealEntry[]; checkins: CheckIn[]; water: WaterLog[]; profile: Profile; settings: Settings }, now = Date.now()): RecoveryReport {
  const { sessions, meals, checkins, water, profile, settings } = o;
  // Une séance n'a qu'une date : on la place à 18 h, sans jamais dépasser maintenant (séance du jour faite avant 18 h).
  const at = (d: string) => Math.min(atDay(d), now);
  const today = iso(now), yest = iso(now - DAY);
  // Facteurs de la veille
  const ci = checkins.filter((c) => c.date === today || c.date === yest).sort((a, b) => b.date.localeCompare(a.date))[0];
  const sleepH = ci ? sleepHours(ci) : null, sleepS = ci ? sleepScore(ci) : null;
  const yMeals = meals.filter((m) => m.date === yest), eaten = sum(yMeals);
  const tgt = dailyTargets(profile, sessions.filter((s) => s.date === yest).reduce((a, s) => a + (s.kcal || 0), 0));
  const protPct = yMeals.length && tgt.protein ? eaten.protein / tgt.protein : null;
  const kcalPct = yMeals.length && tgt.kcal ? eaten.kcal / tgt.kcal : null;
  const wMl = water.filter((w) => w.date === yest).reduce((a, w) => a + w.ml, 0);
  const waterPct = wMl ? wMl / (settings.waterGoalMl || 3000) : null;
  let mult = 1;
  if (sleepH != null) mult *= sleepH < 6 ? 1.15 : sleepH < 7 ? 1.07 : sleepH >= 8 ? 0.95 : 1;
  if (protPct != null) mult *= protPct < 0.7 ? 1.1 : protPct >= 0.9 ? 0.95 : 1;
  if (kcalPct != null && kcalPct < 0.85) mult *= 1.05;
  const sore = settings.soreness?.date === today ? settings.soreness.m : {};

  // Fatigue par muscle
  const recent = sessions.filter((s) => now - at(s.date) < 6 * DAY && at(s.date) <= now);
  const weekAgo = now - 7 * DAY;
  const muscles: MuscleRec[] = MUSCLE_KEYS.map((m) => {
    let pct = 1, left = 0, sets = 0, last: number | undefined, lastTitle: string | undefined, weekSets = 0;
    sessions.forEach((s) => {
      if (at(s.date) < weekAgo || at(s.date) > now) return;
      s.exercises.forEach((e) => { const x = liftMuscles(e.exerciseId); if (x.primary === m) weekSets += e.sets.length; });
    });
    recent.forEach((s) => {
      let load = 0;
      s.exercises.forEach((e) => { const x = liftMuscles(e.exerciseId); load += e.sets.length * (x.primary === m ? 1 : x.secondary.includes(m) ? 0.5 : 0); });
      if (!load) return;
      const need = NEED_H[m] * Math.min(1.35, Math.max(0.55, 0.6 + load * 0.075)) * mult;
      const since = (now - at(s.date)) / H, x = Math.min(1, since / need);
      const p = 1 - Math.pow(1 - x, 1.5);
      if (!last || at(s.date) > last) { last = at(s.date); lastTitle = s.title; sets = Math.round(load); }
      if (p < pct) pct = p;
      left = Math.max(left, Math.round(need - since));
    });
    const sv = sore[m];
    if (sv) { pct = Math.min(pct, sv === 3 ? 0.55 : sv === 2 ? 0.75 : 0.9); left = Math.max(left, sv === 3 ? 36 : sv === 2 ? 20 : 8); }
    return { m, pct, hoursLeft: Math.max(0, left), sets, last, lastTitle, sore: sv, weekSets };
  });

  // Charge : séries des 7 derniers jours rapportées à la moyenne des 4 semaines
  const setsIn = (from: number, to: number) => sessions.filter((s) => at(s.date) >= from && at(s.date) < to).reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.sets.length, 0), 0);
  const acute = setsIn(now - 7 * DAY, now + 1), chronic = setsIn(now - 28 * DAY, now + 1) / 4;
  const ratio = chronic > 0 && sessions.some((s) => at(s.date) < now - 14 * DAY) ? acute / chronic : null;
  const days = Array.from({ length: 7 }, (_, i) => setsIn(now - (7 - i) * DAY, now - (6 - i) * DAY));
  const load = { ratio, days, label: ratio == null ? 'En cours de calcul' : ratio > 1.5 ? 'Très élevée' : ratio > 1.3 ? 'Élevée' : ratio < 0.8 ? 'Basse' : 'Équilibrée' };

  // Forme du jour
  const trainedMs = muscles.filter((x) => x.last);
  const mPart = trainedMs.length ? trainedMs.reduce((a, x) => a + x.pct, 0) / trainedMs.length : 1;
  const c01 = (v: number | null, d = 0.8) => (v == null ? d : Math.max(0, Math.min(1, v)));
  let score = 100 * (0.45 * mPart + 0.2 * c01(sleepS != null ? sleepS / 100 : null) + 0.15 * c01(protPct) + 0.1 * c01(kcalPct) + 0.1 * c01(waterPct));
  if (ratio != null && ratio > 1.5) score -= 8; else if (ratio != null && ratio > 1.3) score -= 4;
  score = Math.max(5, Math.min(100, Math.round(score)));

  // Ce qui est prêt
  const zone = (ks: MuscleKey[]) => Math.min(...ks.map((k) => muscles.find((x) => x.m === k)!.pct));
  const zones: [string, MuscleKey[]][] = [['le haut du corps (poussée)', ['pecs', 'delts', 'triceps']], ['le dos et les biceps (tirage)', ['lats', 'biceps', 'traps']], ['les jambes', ['quads', 'ischios', 'glutes']]];
  const ready = zones.filter(([, ks]) => zone(ks) >= 0.9).map(([l]) => l);
  const tired = muscles.filter((x) => x.pct < 0.9).sort((a, b) => a.pct - b.pct);
  const headline = !trainedMs.length ? 'Tous tes muscles sont reposés' : ready.length === 3 ? 'Prêt pour tout le corps' : ready.length ? `Prêt pour ${ready.join(' et ')}` : 'Journée de récupération conseillée';
  const sub = tired.length ? `${tired.slice(0, 2).map((x) => MUSCLE_SHORT[x.m]).join(', ')} : ${etaText(Math.max(...tired.slice(0, 2).map((x) => x.hoursLeft)), now).replace('Prêt', 'prêts')}` : trainedMs.length ? 'Tous les muscles travaillés sont récupérés.' : 'Note ta nuit et ta première séance : Holmos calculera ta forme du jour.';

  const factors: Factor[] = [
    { key: 'sleep', label: 'Sommeil', value: sleepH != null ? `${Math.floor(sleepH)} h ${String(Math.round((sleepH % 1) * 60)).padStart(2, '0')}` : '–', sub: sleepH != null ? 'Objectif 8 h' : 'Non renseigné', pct: sleepH != null ? Math.min(1, sleepH / 8) : null },
    { key: 'protein', label: 'Protéines hier', value: yMeals.length ? `${Math.round(eaten.protein)} g` : '–', sub: `sur ${Math.round(tgt.protein)} g`, pct: protPct },
    { key: 'kcal', label: 'Calories hier', value: yMeals.length ? Math.round(eaten.kcal).toLocaleString('fr-FR') : '–', sub: `sur ${Math.round(tgt.kcal).toLocaleString('fr-FR')} kcal`, pct: kcalPct },
    { key: 'water', label: 'Hydratation hier', value: wMl ? `${(wMl / 1000).toFixed(1).replace('.', ',')} L` : '–', sub: `sur ${((settings.waterGoalMl || 3000) / 1000).toFixed(1).replace('.', ',')} L`, pct: waterPct },
  ];

  const advice: RecoveryReport['advice'] = [];
  if (sleepH == null || sleepH < 7.5) advice.push({ icon: 'moon', text: tired[0] ? `Vise 8 h ce soir : les ${MUSCLE_SHORT[tired[0].m].toLowerCase()} récupèrent surtout la nuit.` : 'Vise 7 h 30 à 8 h de sommeil : c\'est là que les muscles se réparent.' });
  if (protPct == null || protPct < 0.9) advice.push({ icon: 'leaf', text: 'Répartis tes protéines sur 4 repas, dont 30 à 40 g au dîner.' });
  else advice.push({ icon: 'leaf', text: 'Protéines au rendez-vous hier : garde ce rythme.' });
  if (waterPct == null || waterPct < 0.9) advice.push({ icon: 'drop', text: 'Bois régulièrement : un muscle bien hydraté récupère plus vite.' });
  if (muscles.some((x) => ['quads', 'ischios', 'glutes'].includes(x.m) && x.pct < 0.9)) advice.push({ icon: 'stretch', text: '10 min de marche ou de vélo léger accélèrent la récupération des jambes.' });
  if (ratio != null && ratio > 1.3) advice.push({ icon: 'flame', text: 'Ta charge monte vite : prévois une séance plus légère cette semaine.' });

  return { muscles, score, headline, sub, factors, load, advice: advice.slice(0, 4), ready, trained: !!trainedMs.length, hasData: !!trainedMs.length || sleepS != null || yMeals.length > 0 || wMl > 0 };
}
