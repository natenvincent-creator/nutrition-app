import { claudeText, resolveFood } from './vision';
import { askSystem } from './olos';
import { LIFTS } from '../data/exercises';
import { entryFor, matchFood, sum, today } from '../lib/nutrition';
import { dayShift } from '../lib/progress';
import { Act, DayInput, planFor } from '../lib/dayEdits';

export type OlosReply = { kind: 'acts'; acts: Act[] } | { kind: 'text'; text: string };
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Réponse de l'IA -> actions vérifiées. Tout ce qui est inconnu ou mal formé est ignoré. */
export async function toActs(raw: any[], o: DayInput, find = resolveFood): Promise<Act[]> {
  const slot = (x: any) => o.slots.find((s) => s.id === x)?.id, out: Act[] = [], d = today();
  const plan = planFor(o).plan, prog = plan.program ?? o.programs.find((p) => p.id === o.settings.dayEdits?.programId);
  for (const a of (Array.isArray(raw) ? raw : []).slice(0, 6)) {
    if (a?.type === 'shorten' && +a.minutes > 0) out.push({ type: 'shorten', minutes: +a.minutes });
    else if (a?.type === 'hour' && +a.hour > 0 && +a.hour < 24) out.push({ type: 'hour', hour: +a.hour });
    else if (a?.type === 'skip') out.push({ type: 'skip' });
    else if (a?.type === 'out' && slot(a.slot)) out.push({ type: 'out', slot: a.slot });
    else if (a?.type === 'copy' && slot(a.slot) && DATE.test(a.from) && a.from < d) out.push({ type: 'copy', slot: a.slot, from: a.from, fromSlot: slot(a.fromSlot) });
    else if (a?.type === 'water' && +a.ml > 0) out.push({ type: 'water', ml: +a.ml });
    else if (a?.type === 'weight' && +a.kg > 0) out.push({ type: 'weight', kg: +a.kg });
    else if (a?.type === 'swap') {
      const pool = (prog ?? o.programs[0])?.exercises ?? [];
      const from = matchFood(String(a.from ?? ''), pool), to = matchFood(String(a.to ?? ''), LIFTS);
      if (from && to) out.push({ type: 'swap', from: from.exerciseId, to: { id: to.id, name: to.name } });
    } else if (a?.type === 'add' && slot(a.slot)) {
      const items = (Array.isArray(a.items) ? a.items : []).filter((i: any) => i?.name && +i.grams > 0 && +i.grams <= 3000).slice(0, 10);
      const got = await Promise.all(items.map(async (i: any) => ({ i, f: await find(String(i.name)) })));
      if (got.length) out.push({ type: 'add', slot: a.slot, entries: got.filter((g) => g.f).map((g) => entryFor(g.f!, Math.round(+g.i.grams), a.slot, d)), missing: got.filter((g) => !g.f).map((g) => String(g.i.name)) });
    }
  }
  return out;
}

/** Lit la réponse : du JSON d'actions, ou une réponse en texte. */
export function readReply(t: string): { acts: any[] } | { text: string } {
  const m = t.match(/\{[\s\S]*"actions"[\s\S]*\}/);
  if (m) { try { const j = JSON.parse(m[0]); if (Array.isArray(j.actions) && j.actions.length) return { acts: j.actions }; } catch {} return { text: 'Je n\'ai pas bien compris. Dis-le autrement, par exemple « ma séance en 40 minutes ».' }; }
  return { text: t.trim() };
}

/** Une seule demande à l'IA : elle répond à la question, ou choisit les actions. Les chiffres sont calculés par l'appli. */
export async function askOrAct(history: { role: 'user' | 'olos'; text: string }[], context: string, o: DayInput): Promise<OlosReply> {
  const d = today(), { plan } = planFor(o), at = (s: string) => o.meals.filter((m) => m.date === d && m.meal === s);
  const days = [1, 2, 3, 7].map((n) => dayShift(d, -n)).map((x) => `${x} : ${o.slots.filter((s) => o.meals.some((m) => m.date === x && m.meal === s.id)).map((s) => `${s.id} (${Math.round(sum(o.meals.filter((m) => m.date === x && m.meal === s.id)).kcal)} kcal)`).join(', ') || 'rien'}`).join(' | ');
  const msgs = history.slice(-6).map((m) => `${m.role === 'user' ? 'Utilisateur' : 'Olos'} : ${m.text}`).join('\n');
  const prompt = `Données de l'utilisateur :
${context}
Nous sommes le ${d}, il est ${o.now.getHours()} h ${String(o.now.getMinutes()).padStart(2, '0')}.
Repas du jour (identifiant : nom) : ${o.slots.map((s) => `${s.id} : ${s.name}${at(s.id).length ? ' (noté)' : ''}`).join(' ; ')}.
Jours passés notés : ${days}.
Séance du jour : ${plan.program ? `${plan.program.name}, ${plan.steps.find((s) => s.kind === 'session')?.time ?? ''}, exercices : ${plan.program.exercises.map((e) => e.name).join(', ')}` : plan.sessionDone ? 'déjà faite' : 'aucune prévue'}.

Conversation :
${msgs}

Si le dernier message demande de CHANGER ou de NOTER quelque chose pour aujourd'hui, réponds UNIQUEMENT par ce JSON, sans texte autour : {"actions":[...]}. Actions possibles, et aucune autre :
{"type":"shorten","minutes":n} séance plus courte
{"type":"hour","hour":19.5} séance à une autre heure
{"type":"skip"} pas de séance aujourd'hui
{"type":"swap","from":"exercice de la séance","to":"nom courant de l'exercice voulu"}
{"type":"out","slot":"identifiant"} ce repas sera pris au restaurant ou chez des amis
{"type":"copy","slot":"identifiant","from":"AAAA-MM-JJ","fromSlot":"identifiant"} remettre un repas déjà noté
{"type":"add","slot":"identifiant","items":[{"name":"aliment simple en français","grams":n}]} aliments mangés
{"type":"water","ml":n} eau bue
{"type":"weight","kg":n} pesée du jour
Sinon (question, conseil, douleur, demande impossible avec ces actions), réponds en texte simple, sans JSON. Ne dis jamais que tu as fait un changement dans une réponse en texte.`;
  const r = readReply(await claudeText([{ type: 'text', text: prompt }], 700, askSystem));
  if ('text' in r) return { kind: 'text', text: r.text || '...' };
  const acts = await toActs(r.acts, o);
  return acts.length ? { kind: 'acts', acts } : { kind: 'text', text: 'Je n\'ai pas trouvé quoi changer. Précise le repas, l\'exercice ou l\'heure, et je m\'en occupe.' };
}
