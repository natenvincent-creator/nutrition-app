import type { LiveItem } from './live';
import { BREATH_IN, BREATH_OUT, drillDef, drillWhy } from '../data/drills';
import { finisher } from '../data/finishers';

/**
 * Le déroulé d'un mouvement guidé, étape par étape : c'est Holmos qui compte (durées, côtés, pauses, respiration).
 * ready : on s'installe ; hold : on tient ; count : répétitions au rythme du mannequin ; breathe : respiration ;
 * rest : pause ; effort : série à valider soi-même ; minute : une minute d'EMOM ; chrono : temps qui monte.
 */
export type PhaseKind = 'ready' | 'hold' | 'count' | 'breathe' | 'rest' | 'effort' | 'minute' | 'chrono';
export interface Phase {
  kind: PhaseKind; title: string; text: string;
  /** Durée en secondes ; sans durée, on passe à la suite d'un appui. */
  secs?: number; reps?: number;
  /** Série terminée quand cette étape s'achève. */
  set?: number;
  /** Côté gauche : le mannequin est retourné. */
  mirror?: boolean;
}
/** Rythme d'une répétition guidée, celui du mannequin (REP_S). */
export const REP_SECS = 3.6;
const kgText = (kg: number) => `${String(kg).replace('.', ',')} kg`;

function drillPhases(it: LiveItem): Phase[] {
  const d = drillDef(it.exerciseId), t = it.sets[0];
  // séance commencée avant la mise à jour : mouvement inconnu, on garde sa durée et sa consigne
  if (!d) {
    const text = it.drill?.cue ?? '';
    return [{ kind: 'ready', title: 'Installe-toi', text, secs: 6 }, ...it.sets.map((s, k): Phase => (s.unit === 's' ? { kind: 'hold', title: it.name, text, secs: s.reps, set: k } : { kind: 'count', title: it.name, text, reps: s.reps, secs: s.reps * REP_SECS, set: k }))];
  }
  const ready: Phase = { kind: 'ready', title: 'Installe-toi', text: d.setup, secs: d.moving ? 6 : 8 };
  if (d.breath) return [ready, { kind: 'breathe', title: 'Respire avec Olos', text: d.cue, secs: d.secs, set: 0 }];
  const work = (title: string, x: Partial<Phase> = {}): Phase => (d.secs ? { kind: 'hold', title, text: d.cue, secs: d.secs, ...x } : { kind: 'count', title, text: d.cue, reps: d.reps, secs: (d.reps ?? 10) * REP_SECS, ...x });
  if (d.sides) return [ready, work('Côté droit'), { kind: 'ready', title: 'Change de côté', text: 'Même position, de l’autre côté.', secs: 5, mirror: true }, work('Côté gauche', { mirror: true, set: 0 })];
  if (d.key === 'bras') return [ready, work('Vers l’avant', { secs: d.secs! / 2 }), work('Vers l’arrière', { secs: d.secs! / 2, text: 'Change de sens, toujours lentement.', set: 0 })];
  return [ready, work(d.moving && !t?.unit ? 'À ton rythme, avec le mannequin' : d.moving ? 'C’est parti' : 'Tiens la position', { set: 0 })];
}

/** Ce qu'il faut faire à chaque série d'un finisher, en une phrase. */
function effortText(id: string, k: number, kg: number, reps: number): string {
  const load = kg ? ` avec ${kgText(kg)}` : '';
  if (id === 'myo') return k === 0 ? `${reps} reps${load}. Arrête-toi quand il t’en reste une seule en réserve.` : `${reps} reps, même charge. Si tu n’y arrives plus, le finisher est terminé.`;
  if (id === '21') return ['Seulement la moitié basse : du départ jusqu’à mi-hauteur, puis redescends.', 'Seulement la moitié haute : de mi-hauteur jusqu’en haut. Ne pose pas la charge.', 'Le mouvement complet, de tout en bas à tout en haut. Ce sont les dernières.'][k] ?? '';
  if (id === 'drop') return k === 0 ? `Enchaîne les reps${load} jusqu’à ne plus pouvoir en faire une propre.` : `Repars tout de suite${load}, encore jusqu’à la dernière rep propre.`;
  return '';
}

function finisherPhases(it: LiveItem): Phase[] {
  const f = finisher(it.fin!.id), kg = it.sets[0]?.kg ?? 0, load = kg ? `Prépare ${kgText(kg)}. ` : 'Choisis une charge légère. ';
  const intro: Record<string, string> = {
    myo: 'Une série longue, puis des mini-séries de 4 avec 5 respirations entre elles.',
    '21': '7 reps en bas, 7 en haut, 7 complètes, sans poser la charge.',
    drop: 'Trois séries sans repos, en baissant la charge à chaque fois. Garde les deux charges suivantes à portée de main.',
    '100': '100 reps le plus vite possible. Tu peux poser la charge, mais le chrono continue.',
    emom: '8 reps au début de chaque minute. Le temps qui reste est ton repos.',
    iso: 'Trois tenues immobiles, au milieu du mouvement, avec 20 s de pause.',
  };
  const out: Phase[] = [{ kind: 'ready', title: 'Prépare-toi', text: load + (intro[f.id] ?? f.short) }];
  it.sets.forEach((s, k) => {
    if (f.score === 'time') { out.push({ kind: 'chrono', title: '100 répétitions', text: 'Pose la charge quelques secondes si besoin, puis reprends où tu en étais.', set: k }); return; }
    if (f.score === 'rounds') { out.push({ kind: 'minute', title: `Minute ${k + 1} sur ${it.sets.length}`, text: `Fais ${s.reps} reps${s.kg ? ` avec ${kgText(s.kg)}` : ''}, puis pose la charge. Le temps qui reste est ton repos.`, secs: 60, reps: s.reps, set: k }); return; }
    if (s.unit === 's') out.push({ kind: 'hold', title: s.label ?? `Tenue ${k + 1}`, text: 'Bloque à mi-hauteur, muscle contracté. Ne retiens pas ton souffle.', secs: s.reps, set: k });
    else out.push({ kind: 'effort', title: s.label ?? `Série ${k + 1}`, text: effortText(f.id, k, s.kg, s.reps) || `${s.reps} reps.`, reps: s.reps, set: k });
    const next = it.sets[k + 1]; if (!next) return;
    if (s.rest) out.push(f.id === 'myo' ? { kind: 'rest', title: 'Respire 5 fois', text: 'Pose la charge. Inspire par le nez, souffle par la bouche.', secs: s.rest } : { kind: 'rest', title: 'Pause', text: `Relâche tout. Ensuite : ${(next.label ?? 'série suivante').toLowerCase()}.`, secs: s.rest });
    else if (next.kg && next.kg !== s.kg) out.push({ kind: 'rest', title: `Passe à ${kgText(next.kg)}`, text: 'Change la charge le plus vite possible : c’est le seul repos.', secs: 10 });
  });
  return out;
}

export const phasesOf = (it: LiveItem): Phase[] => (it.fin ? finisherPhases(it) : drillPhases(it));
/** Reprise : la première étape qui mène à une série pas encore faite. */
export function firstPhase(it: LiveItem, ph: Phase[]): number {
  const j = it.sets.findIndex((s) => !s.done);
  if (j <= 0) return 0;
  return Math.max(0, ph.findIndex((p) => p.set === j));
}

/** Où en est la respiration après `t` secondes : inspire ou souffle, et combien de secondes il reste. */
export function breathAt(t: number) {
  const x = Math.max(0, t) % (BREATH_IN + BREATH_OUT), inhale = x < BREATH_IN;
  const left = inhale ? BREATH_IN - x : BREATH_IN + BREATH_OUT - x;
  return { inhale, left, count: Math.max(1, Math.ceil(left)) };
}

/** La fiche complète d'un mouvement : ce qu'il faut sentir, éviter, et pourquoi. */
export function sheetOf(it: LiveItem): { feel?: string; avoid?: string; why?: string } {
  if (it.fin) {
    const f = finisher(it.fin.id);
    const stop: Record<string, string> = { myo: 'Continuer quand tu ne fais plus les 4 reps.', '21': 'Prendre trop lourd : le geste complet doit rester propre.', drop: 'Donner des à-coups pour finir une rep.', '100': 'Accélérer au point de raccourcir le mouvement.', emom: 'Continuer si tu ne finis plus tes 8 reps dans la minute.', iso: 'Bloquer ta respiration pendant la tenue.' };
    return { feel: 'Le muscle visé brûle. Une douleur vive dans l’articulation, non : arrête-toi.', avoid: stop[f.id], why: f.why };
  }
  const d = drillDef(it.exerciseId);
  return d ? { feel: d.feel, avoid: d.avoid, why: drillWhy(d) } : {};
}
