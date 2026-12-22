/** Retour du sélecteur d'exercices vers la page qui l'a ouvert (éditeur ou séance en cours). */
export const pickBus: { onPick: ((ids: string[]) => void) | null } = { onPick: null };

/** Choix d'un finisher dans le catalogue (éditeur, feuille de lancement, séance en direct). */
export const finisherBus: { onPick: ((p: import('../types').FinisherPlan) => void) | null } = { onPick: null };
