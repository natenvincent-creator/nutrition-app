import { alert } from '../kit';
import { applyPlan, planAfterSignIn } from '../services/cloud';

const FAIL = () => alert('Sauvegarde pas encore active', 'Tu es bien connecté, mais tes données n\'ont pas pu être synchronisées. Ouvre Mon compte, puis Sauvegarde, pour réessayer.');
/** Après une connexion : active la sauvegarde. Si le téléphone et le compte ont chacun des données, demande lesquelles garder. */
export async function linkAccount(): Promise<boolean> {
  try {
    const plan = await planAfterSignIn();
    if (plan !== 'ask') { await applyPlan(plan); return true; }
    const pick = (p: 'push' | 'pull') => () => { applyPlan(p).catch(FAIL); };
    alert('Quelles données garder ?', 'Ce téléphone et ton compte contiennent chacun des données différentes. Celles que tu ne gardes pas seront remplacées.', [
      { text: 'Garder celles du compte', onPress: pick('pull') }, { text: 'Garder celles du téléphone', onPress: pick('push') }, { text: 'Décider plus tard', style: 'cancel' }]);
    return false;
  } catch { FAIL(); return false; }
}
