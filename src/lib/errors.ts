import { isOfflineError } from '../services/net';

/** Erreur humaine : ce qui s'est passé, et ce qu'on peut faire. */
export type Problem = { kind: 'offline' | 'quota' | 'auth' | 'server' | 'photo' | 'other'; title: string; body: string };
export function humanError(e: any): Problem {
  const msg = String(e?.message ?? e ?? '');
  const status: number | undefined = e?.status;
  if (isOfflineError(e) || /hors-ligne/i.test(msg)) return { kind: 'offline', title: 'Pas de connexion', body: 'Vérifie ton réseau. Tes données restent sur le téléphone et seront envoyées au retour de la connexion.' };
  if (status === 429 || /limite .* atteinte/i.test(msg)) return { kind: 'quota', title: 'Limite du jour atteinte', body: msg && /limite/i.test(msg) ? msg.replace(/, reviens demain\.?$/, '. Elle revient demain à minuit.') : 'Tu as utilisé toutes tes analyses d’aujourd’hui. Elles reviennent demain à minuit.' };
  if (status === 401 || /connecte-toi|clé api|identifiants/i.test(msg)) return { kind: 'auth', title: 'Connexion nécessaire', body: 'Connecte-toi à ton compte Holmos pour utiliser Olos et l’analyse photo.' };
  if (/illisible/i.test(msg)) return { kind: 'photo', title: 'Photo difficile à lire', body: 'Reprends la photo de plus près, avec plus de lumière, en montrant bien chaque aliment.' };
  if ((status && status >= 500) || /erreur (ia|api|de quota)|internal|server/i.test(msg)) return { kind: 'server', title: 'Service momentanément indisponible', body: 'Ce n’est pas de ton fait. Réessaie dans quelques minutes.' };
  // Message déjà écrit pour l'utilisateur (français, une phrase) : on le garde ; sinon, message générique.
  const readable = msg && msg.length < 160 && /[éèàç]|^[A-ZÀ-Ü][^{}<>]*\.$/.test(msg) && !/[{}]|undefined|null|TypeError|JSON/i.test(msg);
  return { kind: 'other', title: 'Ça n’a pas marché', body: readable ? msg : 'Une erreur inattendue s’est produite. Réessaie.' };
}
