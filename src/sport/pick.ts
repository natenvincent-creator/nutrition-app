/** Retour du sélecteur d'exercices vers la page qui l'a ouvert (éditeur ou séance en cours). */
export const pickBus: { onPick: ((ids: string[]) => void) | null } = { onPick: null };

/** Choix d'un finisher dans le catalogue (éditeur, feuille de lancement, séance en direct). */
export const finisherBus: { onPick: ((p: import('../types').FinisherPlan) => void) | null } = { onPick: null };

/** Relecture d'Olos : la page rend la séance ajustée (ou inchangée) à l'éditeur, qui l'enregistre. */
export const reviewBus: { onDone: ((ex: import('../types').ProgramExercise[]) => void) | null } = { onDone: null };
