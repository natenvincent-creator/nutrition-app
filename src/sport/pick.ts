/** Retour du sélecteur d'exercices vers la page qui l'a ouvert (éditeur ou séance en cours). */
export const pickBus: { onPick: ((ids: string[]) => void) | null } = { onPick: null };
