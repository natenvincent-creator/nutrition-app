import { Group } from './exercises';
import { liftGroup } from './liftInfo';
import { FinisherPlan, ProgramExercise, Session } from '../types';

/**
 * Finishers : le dernier effort de la séance, court et très intense, sur un seul muscle.
 * Chaque protocole décrit ses séries (charge en % de la charge de travail, reps ou durée, repos) et la façon de noter le score,
 * pour que Holmos propose de le battre la fois suivante.
 */
export type ScoreKind = 'reps' | 'time' | 'secs' | 'rounds';
export interface FinStep { label: string; pct: number; reps: number; rest: number; unit?: 's'; drop?: boolean }
export interface Finisher {
  id: string; name: string; flames: 1 | 2 | 3; minutes: number;
  short: string; how: string[]; why: string; best: Group[]; score: ScoreKind; steps: FinStep[];
}

const mini = (k: number): FinStep => ({ label: `Mini-série ${k}`, pct: 0.7, reps: 4, rest: 15 });

export const FINISHERS: Finisher[] = [
  { id: 'myo', name: 'Myo-reps', flames: 3, minutes: 4, score: 'reps', best: ['Pectoraux', 'Épaules', 'Biceps', 'Triceps', 'Jambes', 'Dos'],
    short: 'Une série d\'activation, puis 4 mini-séries avec 5 respirations de pause.',
    how: ['Série d\'activation de 12 à 15 reps à 70 % de ta charge, en gardant 1 rep en réserve.', 'Pose la charge, 5 respirations profondes (15 s environ).', 'Mini-séries de 4 reps, toujours 5 respirations entre elles.', 'Arrête dès que tu ne fais plus les 4 reps.'],
    why: 'Les dernières reps proches de l\'échec sont les plus efficaces pour la prise de muscle. Les myo-reps en enchaînent beaucoup en très peu de temps.',
    steps: [{ label: 'Activation', pct: 0.7, reps: 12, rest: 15 }, mini(1), mini(2), mini(3), mini(4)] },
  { id: '21', name: 'Les 21', flames: 3, minutes: 2, score: 'reps', best: ['Biceps', 'Épaules', 'Triceps'],
    short: '7 reps en bas, 7 en haut, 7 complètes, sans poser la charge.',
    how: ['7 demi-reps dans la moitié basse du mouvement.', '7 demi-reps dans la moitié haute, sans pause.', '7 reps complètes pour finir.', 'Charge à 60 % de ta charge habituelle.'],
    why: 'Le muscle reste sous tension sur chaque portion de l\'amplitude : la brûlure arrive vite, sans charge lourde pour les articulations.',
    steps: [{ label: 'Bas', pct: 0.6, reps: 7, rest: 0 }, { label: 'Haut', pct: 0.6, reps: 7, rest: 0 }, { label: 'Complet', pct: 0.6, reps: 7, rest: 0 }] },
  { id: 'drop', name: 'Série dégressive', flames: 3, minutes: 3, score: 'reps', best: ['Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Jambes'],
    short: 'Jusqu\'à l\'échec, on baisse la charge de 25 %, et on repart. Deux fois.',
    how: ['Première série presque à l\'échec avec ta charge de travail.', 'Baisse la charge d\'un quart tout de suite, sans repos.', 'Repars jusqu\'à l\'échec, puis baisse encore.', 'Idéal sur machine ou poulie : on change la goupille en 3 secondes.'],
    why: 'Chaque baisse de charge recrute les fibres encore fraîches : beaucoup de travail utile en 2 minutes.',
    steps: [{ label: 'Charge de travail', pct: 1, reps: 10, rest: 0 }, { label: '− 25 %', pct: 0.75, reps: 10, rest: 0, drop: true }, { label: '− 45 %', pct: 0.55, reps: 12, rest: 0, drop: true }] },
  { id: '100', name: '100 répétitions', flames: 2, minutes: 5, score: 'time', best: ['Pectoraux', 'Biceps', 'Triceps', 'Épaules', 'Jambes', 'Abdos'],
    short: '100 reps à charge légère, le plus vite possible. Le chrono fait foi.',
    how: ['Charge à 40 % de ta charge de travail.', 'Fais autant de reps que possible, pose la charge quelques secondes si besoin.', 'Reprends jusqu\'à 100. Le chrono tourne pendant les pauses.', 'Ton temps est noté : la prochaine fois, Holmos te propose de le battre.'],
    why: 'Beaucoup de volume léger fait affluer le sang dans le muscle et entraîne l\'endurance musculaire, sans fatigue nerveuse.',
    steps: [{ label: '100 reps', pct: 0.4, reps: 100, rest: 0 }] },
  { id: 'emom', name: 'EMOM 6 minutes', flames: 2, minutes: 6, score: 'rounds', best: ['Jambes', 'Dos', 'Pectoraux', 'Épaules', 'Abdos'],
    short: 'Chaque minute, 8 reps. Le reste de la minute sert de repos.',
    how: ['Au début de chaque minute, fais 8 reps à 60 % de ta charge.', 'Repose-toi le temps qui reste avant la minute suivante.', '6 minutes en tout.', 'Le score est le nombre de minutes tenues.'],
    why: 'Le repos raccourcit à mesure que la fatigue monte : un effort dense, très bon pour la condition et le volume.',
    steps: Array.from({ length: 6 }, (_, k) => ({ label: `Minute ${k + 1}`, pct: 0.6, reps: 8, rest: 40 })) },
  { id: 'iso', name: 'Brûleur isométrique', flames: 1, minutes: 3, score: 'secs', best: ['Épaules', 'Abdos', 'Jambes', 'Biceps', 'Pectoraux'],
    short: '3 tenues immobiles au milieu du mouvement, 20 s de pause.',
    how: ['Charge à 50 % de ta charge de travail.', 'Tiens la position à mi-amplitude, muscle contracté, 30 s.', '20 s de pause, puis recommence. 3 tenues en tout.', 'Le score est le temps total tenu.'],
    why: 'Sans mouvement, le muscle ne relâche jamais : une brûlure intense sans abîmer les articulations. Idéal en fin de séance lourde.',
    steps: [1, 2, 3].map((k) => ({ label: `Tenue ${k}`, pct: 0.5, reps: 30, rest: 20, unit: 's' as const })) },
];

export const finisher = (id: string) => FINISHERS.find((f) => f.id === id) ?? FINISHERS[0];

/** Exercice d'isolation conseillé pour un finisher, par groupe musculaire. */
export const FIN_DEFAULT: Record<Group, string> = {
  Pectoraux: 'pec-deck', Dos: 'lat-pull', 'Épaules': 'lat-raise', Biceps: 'curl-db', Triceps: 'tri-ext', Jambes: 'leg-ext', Abdos: 'crunch',
};
const ISO = new Set(['pec-deck', 'fly', 'cable-cross', 'lat-raise', 'face-pull', 'curl-db', 'curl-bar', 'hammer', 'preacher', 'tri-ext', 'tri-over', 'leg-ext', 'leg-curl', 'calf', 'crunch', 'cable-crunch', 'lat-pull', 'row-cable', 'chest-press', 'leg-press', 'pullover']);

/** Groupe le plus travaillé dans une liste d'exercices (nombre de séries). */
export function mainGroup(ex: ProgramExercise[]): Group | undefined {
  const n: Partial<Record<Group, number>> = {};
  ex.forEach((e) => { const g = liftGroup(e.exerciseId); if (g) n[g] = (n[g] ?? 0) + e.sets; });
  return (Object.keys(n) as Group[]).sort((a, b) => (n[b] ?? 0) - (n[a] ?? 0))[0];
}

/** Finisher proposé pour une séance : protocole adapté au groupe principal, sur un exercice d'isolation de la séance si possible. */
export function suggestFinisher(ex: ProgramExercise[]): FinisherPlan | null {
  const g = mainGroup(ex); if (!g) return null;
  const iso = [...ex].reverse().find((e) => ISO.has(e.exerciseId) && liftGroup(e.exerciseId) === g);
  const f = FINISHERS.find((x) => x.best[0] === g) ?? FINISHERS.find((x) => x.best.includes(g)) ?? FINISHERS[0];
  return { id: f.id, exerciseId: iso?.exerciseId ?? FIN_DEFAULT[g] };
}

/** Exercices proposés pour poser un finisher : ceux de la séance qui s'y prêtent, puis l'isolation du groupe. */
export function finExerciseChoices(ex: ProgramExercise[], g?: Group): string[] {
  const out: string[] = [];
  [...ex].reverse().forEach((e) => { if (ISO.has(e.exerciseId) && (!g || liftGroup(e.exerciseId) === g) && !out.includes(e.exerciseId)) out.push(e.exerciseId); });
  const gs = g ? [g] : (Array.from(new Set(ex.map((e) => liftGroup(e.exerciseId)).filter(Boolean))) as Group[]);
  gs.forEach((x) => { if (!out.includes(FIN_DEFAULT[x])) out.push(FIN_DEFAULT[x]); });
  return out.slice(0, 5);
}

export const scoreText = (k: ScoreKind, v: number) => k === 'time' ? `${Math.floor(v / 60)} min ${String(Math.round(v % 60)).padStart(2, '0')}` : k === 'secs' ? `${Math.round(v)} s tenues` : k === 'rounds' ? `${v} min tenues` : `${v} reps`;
export const better = (k: ScoreKind, a: number, b: number) => (k === 'time' ? a < b : a > b);

/** Meilleur score passé pour ce finisher sur cet exercice. */
export function bestScore(sessions: Session[], id: string, exerciseId: string): number | null {
  const k = finisher(id).score;
  let best: number | null = null;
  sessions.forEach((s) => { const f = s.finisher; if (f && f.id === id && f.exerciseId === exerciseId && f.score > 0 && (best == null || better(k, f.score, best))) best = f.score; });
  return best;
}
