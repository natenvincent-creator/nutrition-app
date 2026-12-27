/**
 * Exercices qui se comptent en secondes (tenues, gainage, marche chargée), pas en répétitions.
 * La valeur est la durée conseillée pour un débutant. Pour le gainage latéral, c'est par côté.
 */
export const HOLDS: Record<string, number> = {
  plank: 30, 'side-plank': 20, hollow: 20, 'plank-tap': 30, mountain: 30, farmer: 40,
};
const EACH_SIDE = new Set(['side-plank']);
/** Tenues qui se font avec une charge : on garde le réglage des kg. */
const LOADED = new Set(['farmer']);

export const isHold = (id: string) => id in HOLDS;
export const eachSide = (id: string) => EACH_SIDE.has(id);
export const loadedHold = (id: string) => LOADED.has(id);
/** Durée de départ conseillée (s), ou undefined pour un exercice en répétitions. */
export const holdSecs = (id: string): number | undefined => HOLDS[id];
/**
 * Valeur d'une séance type : une ancienne séance enregistrée avec « 10 reps » pour un gainage
 * devient la durée conseillée (en dessous de 15, ce n'étaient pas des secondes ; l'éditeur ne descend pas plus bas).
 */
export const holdValue = (id: string, reps: number) => (isHold(id) ? (reps >= 15 ? reps : HOLDS[id]) : reps);
/** Objectif à reprendre quand on remplace un exercice : des secondes ne deviennent pas des répétitions, ni l'inverse. */
export const swapReps = (from: string, to: string, reps: number) => (isHold(to) ? (isHold(from) ? holdValue(to, reps) : HOLDS[to]) : isHold(from) ? 12 : reps);
/** « 20 s / côté » ou « 10 reps » selon l'exercice. */
export const repsText = (id: string, reps: number) => (isHold(id) ? `${holdValue(id, reps)} s${eachSide(id) ? ' / côté' : ''}` : `${reps} reps`);
/** « 3 × 40 s » ou « 3 × 10 ». */
export const aimText = (id: string, sets: number, reps: number) => `${sets} × ${isHold(id) ? repsText(id, reps) : reps}`;
/** « 30 s » ou « 10 rép. » (listes courtes). */
export const repLabel = (id: string, reps: number) => (isHold(id) ? repsText(id, reps) : `${reps} rép.`);

/** Série enregistrée. `unit` : « reps » est une durée en secondes. */
interface Done { reps: number; weightKg: number; unit?: 's' }
const kgText = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
/** Série faite : « 30 s », « 24 kg, 40 s », « 60 × 8 » ou « 12 rép. ». */
export const doneText = (s: Done) => (s.unit === 's' ? `${s.weightKg > 0 ? `${kgText(s.weightKg)} kg, ` : ''}${s.reps} s` : s.weightKg > 0 ? `${kgText(s.weightKg)} × ${s.reps}` : `${s.reps} rép.`);
