import { estimateFood } from './olos';
import { rememberFoods } from '../lib/foodSearch';
export { analyzePhoto } from './vision';
/** Estime un aliment inconnu et le garde dans la recherche locale. */
export async function rememberEstimate(name: string) { await rememberFoods([await estimateFood(name)]); }
