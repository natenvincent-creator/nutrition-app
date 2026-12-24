/** Que faire des données du téléphone et du compte juste après une connexion. */
export type SyncPlan = 'sync' | 'push' | 'pull' | 'ask';
type Data = Record<string, unknown>;
const len = (v: unknown) => (Array.isArray(v) ? v.length : 0);
/** Vrai si ces données contiennent autre chose que ce que l'inscription remplit toute seule (profil, première pesée). */
export const hasContent = (d: Data) => ['meals', 'sessions', 'workouts', 'recipes', 'favorites', 'programs', 'measures'].some((k) => len(d[k]) > 0) || len(d.weighIns) > 1;
/**
 * sync : même compte qu'avant, synchro habituelle. push : compte vide, on y envoie le téléphone.
 * pull : téléphone neuf, on récupère le compte. ask : les deux contiennent des données, l'utilisateur choisit.
 */
export function syncPlan(owner: string | null, uid: string, phone: Data, cloud: Data | null): SyncPlan {
  if (owner === uid) return 'sync';
  if (!cloud || !Object.keys(cloud).length) return 'push';
  if (!hasContent(phone)) return 'pull';
  return hasContent(cloud) ? 'ask' : 'push';
}
