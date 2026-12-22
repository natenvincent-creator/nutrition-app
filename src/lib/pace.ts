/** Part de la journée « normalement » écoulée pour les repas et l'eau (7 h -> 22 h). */
export const expectedShare = (hour: number) => Math.max(0, Math.min(1, (hour - 7) / 15));
