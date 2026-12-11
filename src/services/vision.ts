import { Macros } from '../types';
export interface PhotoEstimate { items: { name: string; grams: number }[]; total: Macros; confidence: number } // confidence >= AUTO_ADD_CONFIDENCE -> ajout direct, sinon écran de validation (curseur g par aliment, pas = gramStep)
/**
 * STUB — TODO V1.1 : envoyer la photo (base64) à l'API Claude vision avec la clé de l'utilisateur
 * (stockée via expo-secure-store), demander une liste {aliment, grammes} en JSON, puis résoudre
 * chaque aliment dans la base nutritionnelle (Ciqual / Open Food Facts) pour calculer les macros.
 * Prévoir un écran de correction manuelle avant enregistrement.
 */
export async function estimateMealFromPhoto(_base64: string): Promise<PhotoEstimate> {
  throw new Error('Analyse photo non implémentée (stub).');
}
