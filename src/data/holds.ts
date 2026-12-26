/**
 * Exercices qui se comptent en secondes (tenues, gainage, marche chargée), pas en répétitions.
 * La valeur est la durée conseillée pour un débutant. Pour le gainage latéral, c'est par côté.
 */
export const HOLDS: Record<string, number> = {
  plank: 30, 'side-plank': 20, hollow: 20, 'plank-tap': 30, mountain: 30, farmer: 40,
};
const EACH_SIDE = new Set(['side-plank']);

export const isHold = (id: string) => id in HOLDS;
/** Durée de départ conseillée (s), ou undefined pour un exercice en répétitions. */
export const holdSecs = (id: string) => HOLDS[id];
/**
 * Valeur à afficher ou à utiliser : une ancienne séance enregistrée avec « 10 reps » pour un gainage
 * devient la durée conseillée (en dessous de 15, ce n'était pas des secondes).
 */
export const holdValue = (id: string, reps: number) => (isHold(id) ? (reps >= 15 ? reps : HOLDS[id]) : reps);
/** « 40 s » ou « 10 reps » selon l'exercice. */
export const repsText = (id: string, reps: number, short = false) => (isHold(id) ? `${holdValue(id, reps)} s${EACH_SIDE.has(id) ? ' / côté' : ''}` : `${reps}${short ? '' : ' reps'}`);
/** « 3 × 40 s » ou « 3 × 10 ». */
export const aimText = (id: string, sets: number, reps: number) => `${sets} × ${isHold(id) ? repsText(id, reps) : reps}`;
/** « 30 s » ou « 10 rép. » (listes courtes). */
export const repLabel = (id: string, reps: number) => (isHold(id) ? repsText(id, reps) : `${reps} rép.`);
