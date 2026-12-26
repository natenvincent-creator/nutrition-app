import { eachSide, holdSecs } from './holds';
import { info, Pose } from './liftInfo';
import { LIFTS } from './exercises';
import { liftMuscles } from '../sport/muscles';

/** Familles de mouvement : elles portent les repères communs (erreurs, respiration, effort, courbatures). */
type Pattern = 'press' | 'fly' | 'hinge' | 'vpull' | 'row' | 'ohp' | 'raise' | 'rear' | 'shrug' | 'curl' | 'triceps' | 'squat' | 'lunge' | 'kneeExt' | 'kneeFlex' | 'calf' | 'hip' | 'flexion' | 'core';
const OF_POSE: Record<Pose, Pattern> = {
  bench: 'press', incline: 'press', dips: 'press', pushup: 'press', fly: 'fly', deadlift: 'hinge', pullup: 'vpull', latpull: 'vpull', row: 'row', cablerow: 'row',
  ohp: 'ohp', lateral: 'raise', facepull: 'rear', shrug: 'shrug', curl: 'curl', triext: 'triceps', skull: 'triceps', overhead: 'triceps', squat: 'squat', legpress: 'squat',
  lunge: 'lunge', legext: 'kneeExt', legcurl: 'kneeFlex', calf: 'calf', hipthrust: 'hip', crunch: 'flexion', legraise: 'flexion', plank: 'core', abwheel: 'core',
};

interface PatternGuide {
  compound: boolean; reps: [number, number]; tempo: string; rpe: [number, number];
  setup: string; errors: string[]; breath: string; safety: string;
  feel: string; wrongFeel: string;
  doms: { level: 1 | 2 | 3; peak: string; back: string; note: string };
}
const G: Record<Pattern, PatternGuide> = {
  press: { compound: true, reps: [6, 10], tempo: '3-1-1', rpe: [8, 9], setup: 'Omoplates serrées et basses, pieds ancrés, poignets droits au-dessus des coudes.',
    errors: ['Coudes ouverts à 90° : l\'épaule encaisse. Garde-les vers 45°.', 'Rebond en bas : la charge n\'est plus contrôlée.', 'Épaules qui remontent vers les oreilles en fin de mouvement.', 'Poignets cassés vers l\'arrière.'],
    breath: 'Inspire et bloque avant de descendre, souffle en passant le point dur de la montée.', safety: 'Charge lourde : pareur ou sécurités réglées. Douleur à l\'avant de l\'épaule : resserre la prise et les coudes, sinon passe aux haltères.',
    feel: 'Les pectoraux s\'étirent en bas et se contractent en poussant ; les triceps finissent le mouvement.', wrongFeel: 'Si tu le sens surtout à l\'avant des épaules : abaisse les omoplates et rentre les coudes.',
    doms: { level: 2, peak: '24 à 48 h', back: '48 à 72 h', note: 'La descente lente (3 s) donne plus de courbatures les premières fois ; elles baissent dès la 2e séance.' } },
  fly: { compound: false, reps: [10, 15], tempo: '3-1-1', rpe: [8, 9], setup: 'Coudes légèrement fléchis et figés, omoplates serrées, poitrine sortie.',
    errors: ['Plier les coudes pour pousser : ça devient un développé.', 'Descendre trop bas : l\'épaule part vers l\'avant.', 'Charge trop lourde, mouvement saccadé.'],
    breath: 'Inspire en ouvrant, souffle en refermant.', safety: 'Arrête l\'étirement dès que l\'avant de l\'épaule tire.',
    feel: 'Un étirement net de la poitrine en ouverture, puis une contraction en refermant.', wrongFeel: 'Si les biceps ou l\'avant des épaules brûlent : allège et ouvre moins.',
    doms: { level: 3, peak: '24 à 48 h', back: '48 à 72 h', note: 'Mouvement très étiré : courbatures fréquentes au début, surtout près de l\'aisselle.' } },
  hinge: { compound: true, reps: [4, 8], tempo: '2-1-1', rpe: [7, 8], setup: 'Pieds largeur de hanches, barre au-dessus du milieu du pied, dos plat et gainé avant de tirer.',
    errors: ['Dos qui s\'arrondit en bas ou en tirant.', 'Barre qui s\'éloigne des jambes.', 'Hanches qui montent avant les épaules.', 'Hyperextension du dos en haut.'],
    breath: 'Grande inspiration et gainage avant chaque répétition, souffle une fois debout.', safety: 'Technique avant charge. Douleur vive dans le bas du dos : arrête la série.',
    feel: 'Fessiers et ischios travaillent, le dos reste dur comme un bloc.', wrongFeel: 'Si le bas du dos fatigue en premier : allège, rapproche la barre, pousse le sol.',
    doms: { level: 3, peak: '36 à 48 h', back: '72 h', note: 'Ischios et fessiers peuvent rester sensibles 2 à 3 jours. Évite les jambes lourdes le lendemain.' } },
  vpull: { compound: true, reps: [6, 12], tempo: '2-1-2', rpe: [8, 9], setup: 'Prise légèrement plus large que les épaules, épaules basses avant de tirer.',
    errors: ['Tirer avec les bras sans engager le dos.', 'Élan avec les jambes ou le buste.', 'Amplitude incomplète en bas.'],
    breath: 'Souffle en tirant, inspire en redescendant.', safety: 'Descente contrôlée, jamais de lâcher brusque en bas.',
    feel: 'Le dos s\'élargit sous les aisselles ; les coudes descendent vers les hanches.', wrongFeel: 'Si seuls les biceps brûlent : pense « coudes vers les poches ».',
    doms: { level: 2, peak: '24 à 48 h', back: '48 à 72 h', note: 'Courbatures souvent sous l\'aisselle et dans les avant-bras.' } },
  row: { compound: true, reps: [8, 12], tempo: '2-1-2', rpe: [8, 9], setup: 'Dos plat, poitrine fière, gainage serré avant de tirer.',
    errors: ['Dos qui s\'arrondit.', 'Buste qui se relève pour tricher.', 'Coudes trop écartés sans le vouloir.'],
    breath: 'Souffle en tirant, inspire en tendant les bras.', safety: 'Si le bas du dos fatigue, prends un appui (banc, poitrine sur le support).',
    feel: 'Les omoplates se serrent en fin de tirage ; le milieu du dos travaille.', wrongFeel: 'Si les trapèzes hauts prennent tout : épaules loin des oreilles.',
    doms: { level: 2, peak: '24 à 48 h', back: '48 à 60 h', note: 'Courbatures modérées au milieu du dos et aux biceps.' } },
  ohp: { compound: true, reps: [6, 10], tempo: '2-1-1', rpe: [8, 9], setup: 'Fessiers et abdos serrés, barre ou haltères au niveau du menton, coudes un peu devant.',
    errors: ['Cambrer le bas du dos pour finir.', 'Pousser la barre vers l\'avant au lieu de la verticale.', 'Élan des jambes.'],
    breath: 'Bloque avant de pousser, souffle au-dessus de la tête.', safety: 'Douleur dans l\'épaule en haut : réduis l\'amplitude ou passe aux haltères.',
    feel: 'L\'avant et le milieu des épaules poussent, les triceps verrouillent.', wrongFeel: 'Si le bas du dos travaille : allège et serre les fessiers.',
    doms: { level: 2, peak: '24 à 48 h', back: '48 h', note: 'Courbatures modérées sur l\'avant des épaules.' } },
  raise: { compound: false, reps: [12, 20], tempo: '2-1-3', rpe: [9, 10], setup: 'Léger buste en avant, coudes un peu fléchis, petits doigts légèrement hauts.',
    errors: ['Élan du buste.', 'Monter au-dessus des épaules.', 'Hausser les épaules (trapèzes).'],
    breath: 'Souffle en montant, inspire en redescendant lentement.', safety: 'Charge légère : la technique compte plus que le poids.',
    feel: 'Une brûlure sur le côté de l\'épaule.', wrongFeel: 'Si le cou ou les trapèzes chauffent : descends la charge et les épaules.',
    doms: { level: 1, peak: '24 h', back: '24 à 48 h', note: 'Peu de courbatures : tu peux en refaire 2 à 3 fois par semaine.' } },
  rear: { compound: false, reps: [12, 20], tempo: '2-1-2', rpe: [8, 9], setup: 'Bras tendus devant, épaules basses, coudes hauts.',
    errors: ['Tirer avec les biceps.', 'Charge trop lourde, buste qui recule.'],
    breath: 'Souffle en ouvrant, inspire en revenant.', safety: 'Mouvement de santé des épaules : reste léger et propre.',
    feel: 'L\'arrière des épaules et le haut du dos.', wrongFeel: 'Si les trapèzes hauts dominent : épaules basses.',
    doms: { level: 1, peak: '24 h', back: '24 à 48 h', note: 'Courbatures légères.' } },
  shrug: { compound: false, reps: [10, 15], tempo: '1-2-2', rpe: [8, 9], setup: 'Bras tendus le long du corps, regard droit.',
    errors: ['Rouler les épaules.', 'Plier les coudes.', 'Amplitude trop courte.'],
    breath: 'Souffle en montant, tiens 1 s, redescends lentement.', safety: 'Cou relâché, pas de mouvement de tête.',
    feel: 'Le haut des trapèzes se contracte en haut.', wrongFeel: 'Si les avant-bras lâchent : sangles.',
    doms: { level: 1, peak: '24 h', back: '36 h', note: 'Courbatures légères à la base du cou.' } },
  curl: { compound: false, reps: [8, 12], tempo: '2-1-3', rpe: [8, 9], setup: 'Coudes collés au corps, poignets neutres, buste immobile.',
    errors: ['Élan du dos pour monter.', 'Coudes qui avancent.', 'Descente trop rapide.'],
    breath: 'Souffle en montant, inspire en descendant.', safety: 'Douleur au coude : prise plus neutre (marteau) et charge plus légère.',
    feel: 'Le biceps se contracte en haut et s\'étire en bas.', wrongFeel: 'Si l\'avant des épaules travaille : coudes fixes.',
    doms: { level: 2, peak: '24 à 48 h', back: '48 h', note: 'La descente lente marque le biceps, surtout près du coude.' } },
  triceps: { compound: false, reps: [10, 15], tempo: '2-1-2', rpe: [8, 9], setup: 'Coudes fixes et serrés, seul l\'avant-bras bouge.',
    errors: ['Coudes qui s\'écartent.', 'Épaules qui participent.', 'Verrouillage brutal du coude.'],
    breath: 'Souffle en tendant, inspire en pliant.', safety: 'Douleur au coude : réduis l\'amplitude et la charge.',
    feel: 'L\'arrière du bras brûle à l\'extension.', wrongFeel: 'Si les épaules bougent : allège.',
    doms: { level: 2, peak: '24 à 48 h', back: '48 h', note: 'Les extensions au-dessus de la tête donnent plus de courbatures.' } },
  squat: { compound: true, reps: [5, 10], tempo: '3-1-1', rpe: [7, 9], setup: 'Pieds largeur d\'épaules, gainage serré, regard droit.',
    errors: ['Genoux qui rentrent vers l\'intérieur.', 'Talons qui décollent.', 'Dos qui s\'arrondit en bas.', 'Descente trop haute.'],
    breath: 'Grande inspiration et gainage avant de descendre, souffle en haut.', safety: 'Sécurités de la cage réglées. Douleur au genou : réduis la profondeur et la charge.',
    feel: 'Quadriceps et fessiers poussent le sol.', wrongFeel: 'Si le bas du dos fatigue : gainage plus fort, charge plus basse.',
    doms: { level: 3, peak: '36 à 48 h', back: '72 h', note: 'Les jambes sont souvent les plus courbaturées : 10 min de marche le lendemain aident.' } },
  lunge: { compound: true, reps: [8, 12], tempo: '2-1-1', rpe: [8, 9], setup: 'Grand pas, buste droit, genou avant au-dessus du pied.',
    errors: ['Genou avant qui rentre.', 'Pas trop court.', 'Buste qui tombe en avant.'],
    breath: 'Inspire en descendant, souffle en remontant.', safety: 'Équilibre d\'abord : commence sans charge.',
    feel: 'Fessier et quadriceps de la jambe avant.', wrongFeel: 'Si le genou avant gêne : allonge le pas.',
    doms: { level: 3, peak: '36 à 48 h', back: '72 h', note: 'Fessiers très courbaturés les premières fois.' } },
  kneeExt: { compound: false, reps: [10, 15], tempo: '2-1-2', rpe: [9, 10], setup: 'Dos collé au dossier, axe de la machine aligné avec le genou.',
    errors: ['Élan.', 'Fesses qui décollent.', 'Amplitude partielle.'],
    breath: 'Souffle en tendant.', safety: 'Douleur au genou : charge plus légère, amplitude réduite.',
    feel: 'Brûlure sur le devant de la cuisse en haut.', wrongFeel: 'Si le genou tire : ajuste l\'axe.',
    doms: { level: 2, peak: '24 à 48 h', back: '48 h', note: 'Courbatures modérées.' } },
  kneeFlex: { compound: false, reps: [10, 15], tempo: '2-1-3', rpe: [9, 10], setup: 'Hanches plaquées, axe aligné avec le genou.',
    errors: ['Hanches qui décollent.', 'Descente non contrôlée.'],
    breath: 'Souffle en pliant.', safety: 'Crampe à l\'arrière de la cuisse : arrête et étire doucement.',
    feel: 'L\'arrière de la cuisse se contracte.', wrongFeel: 'Si le bas du dos travaille : hanches au contact.',
    doms: { level: 2, peak: '24 à 48 h', back: '48 à 72 h', note: 'Ischios sensibles 2 jours après une première séance.' } },
  calf: { compound: false, reps: [10, 20], tempo: '2-2-2', rpe: [9, 10], setup: 'Avant du pied sur la marche, talons libres.',
    errors: ['Rebond en bas.', 'Amplitude courte.'],
    breath: 'Respire librement, pause en haut et en bas.', safety: 'Monte la charge progressivement : le tendon d\'Achille s\'adapte lentement.',
    feel: 'Le mollet se contracte fort en haut.', wrongFeel: 'Si tu ne sens rien : ralentis et marque les pauses.',
    doms: { level: 2, peak: '24 à 48 h', back: '48 h', note: 'Mollets raides le lendemain : marche et étirement doux.' } },
  hip: { compound: true, reps: [8, 12], tempo: '2-1-2', rpe: [8, 9], setup: 'Haut du dos sur le banc, pieds à plat, menton rentré.',
    errors: ['Cambrer au lieu de pousser avec les hanches.', 'Pieds trop loin ou trop près.'],
    breath: 'Inspire en bas, souffle en poussant.', safety: 'Coussin sur la barre pour les hanches.',
    feel: 'Les fessiers se serrent en haut.', wrongFeel: 'Si les ischios crampent : rapproche les pieds.',
    doms: { level: 2, peak: '24 à 48 h', back: '48 h', note: 'Fessiers sensibles au début.' } },
  flexion: { compound: false, reps: [10, 20], tempo: '2-1-2', rpe: [8, 9], setup: 'Bas du dos plaqué, menton légèrement rentré.',
    errors: ['Tirer sur la nuque.', 'Élan.', 'Bas du dos qui se cambre.'],
    breath: 'Souffle en enroulant, inspire en revenant.', safety: 'Gêne lombaire : réduis l\'amplitude.',
    feel: 'Les abdominaux se contractent en enroulant.', wrongFeel: 'Si les hanches tirent : enroule plus, lève moins.',
    doms: { level: 1, peak: '24 h', back: '24 à 36 h', note: 'Abdos vite récupérés : 3 séances par semaine possibles.' } },
  core: { compound: false, reps: [8, 15], tempo: 'contrôlé', rpe: [8, 9], setup: 'Bassin neutre, fessiers et abdos serrés.',
    errors: ['Hanches qui tombent.', 'Dos qui se creuse.', 'Bloquer la respiration.'],
    breath: 'Respire court et régulier, gainage maintenu.', safety: 'Arrête dès que le bas du dos prend le relais.',
    feel: 'Tout le tronc travaille, surtout l\'avant.', wrongFeel: 'Si les lombaires chauffent : réduis l\'amplitude.',
    doms: { level: 1, peak: '24 h', back: '24 à 36 h', note: 'Peu de courbatures, sauf avec la roue au début.' } },
};

export type GearCat = 'Barre' | 'Haltères' | 'Poulie' | 'Machine' | 'Poids du corps';
export const GEAR_CATS: GearCat[] = ['Barre', 'Haltères', 'Poulie', 'Machine', 'Poids du corps'];
export function gearCat(id: string): GearCat {
  const g = info(id).gear.toLowerCase();
  if (g.includes('machine') || g.includes('presse')) return 'Machine';
  if (g.includes('poulie')) return 'Poulie';
  if (g.includes('haltère') || g.includes('kettlebell')) return 'Haltères';
  if (g.includes('barre') && !g.includes('barre fixe') && !g.includes('parallèles')) return 'Barre';
  return 'Poids du corps';
}

export interface Guide {
  pattern: Pattern; compound: boolean; level: 'Débutant' | 'Intermédiaire' | 'Avancé'; sets: string; reps: string; tempo: string; rpe: [number, number];
  steps: { t: string; d: string }[]; errors: string[]; breath: string; safety: string; feel: string; wrongFeel: string;
  doms: PatternGuide['doms']; goals: { goal: string; reps: string; rest: string }[]; progress: string[]; alternatives: string[];
}

/** Le retour précède l'effort : « descente » serait faux au tirage ou à la poulie, où la charge monte pendant le retour. */
export const TEMPO_LABEL = ['Retour', 'Pause', 'Effort'];
/** Fiche complète d'un exercice, à partir de sa posture, de son matériel et de ses astuces. */
export function guide(id: string): Guide {
  const inf = info(id), pt = OF_POSE[inf.pose] ?? 'press', p = G[pt], cat = gearCat(id);
  const level = p.compound && (cat === 'Barre' || pt === 'hinge') ? (pt === 'hinge' || pt === 'squat' ? 'Avancé' : 'Intermédiaire') : cat === 'Machine' ? 'Débutant' : p.compound ? 'Intermédiaire' : 'Débutant';
  const tempo = p.tempo.split('-');
  const steps = [{ t: 'Installation', d: p.setup }, ...inf.tips.map((d, i) => ({ t: i === 0 ? 'Le geste' : i === inf.tips.length - 1 ? 'Le détail qui change tout' : `Repère ${i}`, d }))];
  if (tempo.length === 3) steps.splice(2, 0, { t: 'Rythme', d: tempo.map((s, i) => `${TEMPO_LABEL[i]} ${s} s`).join(' · ') });
  const [lo, hi] = p.reps, secs = holdSecs(id), side = eachSide(id) ? ' par côté' : '';
  const ms = liftMuscles(id);
  const alternatives = LIFTS.filter((l) => l.id !== id && liftMuscles(l.id).primary === ms.primary).sort((a, b) => Number(gearCat(a.id) === cat) - Number(gearCat(b.id) === cat)).slice(0, 3).map((l) => l.id);
  return {
    pattern: pt, compound: p.compound, level, sets: p.compound ? '3 à 5' : '3 à 4', reps: secs ? `${secs} à ${secs + 25} s` : `${lo} à ${hi}`, tempo: secs ? 'tenu' : p.tempo, rpe: p.rpe,
    steps, errors: p.errors, breath: p.breath, safety: p.safety, feel: p.feel, wrongFeel: p.wrongFeel, doms: p.doms,
    goals: secs ? [
      { goal: 'Débuter', reps: `${secs} s`, rest: '1 min' },
      { goal: 'Tenir plus', reps: `${secs + 10} à ${secs + 25} s`, rest: '1 min' },
      { goal: 'Endurance', reps: `${secs + 30} s et plus`, rest: '45 s' },
    ] : [
      { goal: 'Force', reps: p.compound ? '3 à 6 rép.' : '6 à 8 rép.', rest: p.compound ? '3 min' : '2 min' },
      { goal: 'Masse musculaire', reps: `${lo} à ${hi} rép.`, rest: `${Math.floor(inf.rest / 60)} min${inf.rest % 60 ? ` ${inf.rest % 60}` : ''}` },
      { goal: 'Endurance', reps: `${hi + 2} à ${hi + 10} rép.`, rest: '1 min' },
    ],
    progress: secs ? [
      `Trop facile : la durée prévue${side} sans que la position bouge, ajoute 5 s la fois suivante.`,
      'Trop dur : arrête dès que le bassin tombe, même après 10 s. Une série courte et propre compte.',
      'Deux séances sans progrès : une série de plus, un peu plus courte.',
    ] : [
      `Trop facile : ${hi} répétitions propres sur toutes les séries, ajoute ${cat === 'Haltères' ? '1 à 2 kg par haltère' : cat === 'Poids du corps' ? 'une répétition ou un lest' : '2,5 kg'} la fois suivante.`,
      `Trop dur : moins de ${lo} répétitions, garde la charge et prends 30 s de repos en plus.`,
      'Deux séances sans progrès : baisse de 10 % et remonte en 3 semaines.',
    ],
    alternatives,
  };
}
