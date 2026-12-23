import type { MuscleKey } from '../sport/muscles';

/**
 * Mouvements guidés d'une séance : échauffement sans matériel, étirements, respiration.
 * `anim` : clé du mannequin (src/sport/mannequin/drills.ts). Avec `sides`, la durée ou les répétitions valent pour chaque côté.
 */
export interface DrillDef {
  key: string; name: string; anim: string;
  secs?: number; reps?: number; sides?: boolean;
  /** Mouvement continu (et non une position à tenir). */
  moving?: boolean; breath?: boolean;
  setup: string; cue: string; feel?: string; avoid?: string; why?: string;
}

const D = (d: DrillDef) => d;
export const JACKS = D({ key: 'jacks', name: 'Jumping jacks', anim: 'jacks', secs: 40, moving: true, setup: 'Debout, pieds joints, bras le long du corps.', cue: 'Saute en écartant les pieds et en levant les bras. Allure tranquille, tu dois pouvoir parler.', feel: 'Le souffle accélère un peu et tu as plus chaud.', avoid: 'Retomber lourdement sur les talons.', why: 'Il fait monter la température du corps : les muscles répondent mieux ensuite.' });
export const KNEES = D({ key: 'genoux', name: 'Montées de genoux', anim: 'genoux', secs: 40, moving: true, setup: 'Debout, pieds sous les hanches.', cue: 'Monte un genou après l’autre à hauteur de hanche, bras qui accompagnent.', feel: 'Les hanches se déverrouillent, le souffle accélère un peu.', avoid: 'Partir en arrière avec le buste.', why: 'Il réchauffe les hanches et les cuisses avant de charger.' });
const ARMS = D({ key: 'bras', name: 'Grands cercles de bras', anim: 'bras', secs: 30, moving: true, setup: 'Debout, bras le long du corps, épaules basses.', cue: 'Dessine de grands cercles lents. À mi-temps, change de sens.', feel: 'Les épaules deviennent légères et mobiles.', avoid: 'Hausser les épaules ou aller vite.', why: 'L’épaule passe par toute son amplitude avant de pousser ou de tirer.' });
const OPEN = D({ key: 'ouverture', name: 'Ouverture du buste', anim: 'ouverture', reps: 6, sides: true, moving: true, setup: 'À quatre pattes, mains sous les épaules, genoux sous les hanches.', cue: 'Lève un bras vers le plafond et suis ta main du regard. Souffle en ouvrant.', feel: 'Ça s’ouvre entre les omoplates.', avoid: 'Laisser les hanches tourner avec le buste.', why: 'Un haut du dos mobile protège les épaules.' });
const PUSH = D({ key: 'pompes', name: 'Pompes lentes', anim: 'pompes', reps: 8, moving: true, setup: 'En planche, mains un peu plus larges que les épaules. Pose les genoux si besoin.', cue: 'Descends en 3 secondes, remonte sans à-coup.', feel: 'Pectoraux et triceps se réveillent, sans brûler.', avoid: 'Creuser le bas du dos, ou aller à l’échec.', why: 'C’est le geste de tes développés, avec une charge facile.' });
const CAT = D({ key: 'chat', name: 'Dos rond, dos creux', anim: 'chat', reps: 8, moving: true, setup: 'À quatre pattes, dos plat.', cue: 'Arrondis le dos en soufflant, puis creuse-le doucement en inspirant.', feel: 'Le dos se délie, vertèbre après vertèbre.', avoid: 'Forcer aux extrémités du mouvement.', why: 'Il prépare la colonne à rester solide sous la charge.' });
const SUPER = D({ key: 'superman', name: 'Superman', anim: 'superman', reps: 10, moving: true, setup: 'Allongé sur le ventre, bras tendus devant.', cue: 'Décolle un peu les bras et la poitrine, tiens 1 seconde, repose.', feel: 'Le bas du dos et l’arrière des épaules.', avoid: 'Casser la nuque : regarde le sol.', why: 'Il réveille les muscles qui tiennent ton dos pendant les tirages.' });
const HINGE = D({ key: 'bascule', name: 'Bascule du bassin', anim: 'bascule', reps: 10, moving: true, setup: 'Debout, pieds largeur de hanches, genoux souples.', cue: 'Recule les fesses comme pour fermer une porte, dos plat, puis redresse-toi.', feel: 'Ça tire légèrement derrière les cuisses.', avoid: 'Arrondir le dos ou trop plier les genoux.', why: 'C’est le geste du soulevé de terre et du squat, sans charge.' });
const LUNGE = D({ key: 'fentes', name: 'Fentes', anim: 'fentes', reps: 6, sides: true, moving: true, setup: 'Un grand pas devant toi, buste droit.', cue: 'Descends jusqu’à frôler le sol avec le genou arrière, puis pousse dans le talon avant.', feel: 'Fessier et cuisse de la jambe avant.', avoid: 'Laisser le genou avant rentrer vers l’intérieur.', why: 'Il réveille chaque jambe séparément et travaille l’équilibre.' });
const SQUAT = D({ key: 'squatlibre', name: 'Squats sans charge', anim: 'squatlibre', reps: 12, moving: true, setup: 'Pieds largeur d’épaules, pointes un peu ouvertes.', cue: 'Descends en 3 secondes, talons au sol, puis remonte.', feel: 'Cuisses et fessiers chauffent.', avoid: 'Décoller les talons ou arrondir le dos.', why: 'Il règle ta profondeur et ton équilibre avant de charger.' });
const PLANK = D({ key: 'gainage', name: 'Gainage', anim: 'gainage', secs: 20, setup: 'Sur les avant-bras, coudes sous les épaules.', cue: 'Ventre serré, fesses serrées, respire calmement.', feel: 'Toute la ceinture abdominale.', avoid: 'Laisser tomber les hanches.', why: 'Un tronc verrouillé transmet mieux la force.' });
const BRIDGE = D({ key: 'pont', name: 'Pont fessier', anim: 'pont', reps: 12, moving: true, setup: 'Allongé sur le dos, pieds à plat près des fesses.', cue: 'Monte le bassin, serre les fessiers 1 seconde, redescends.', feel: 'Les fessiers, pas le bas du dos.', avoid: 'Cambrer en haut.', why: 'Il réveille les fessiers, souvent endormis quand on reste assis.' });

export type Zone = 'push' | 'pull' | 'legs' | 'arms' | 'core';
/** Échauffement sans matériel, du plus général au plus proche de la séance. */
export const WARMUP: Record<Zone, DrillDef[]> = {
  push: [JACKS, ARMS, OPEN, PUSH], pull: [JACKS, CAT, OPEN, SUPER], legs: [KNEES, HINGE, LUNGE, SQUAT], arms: [JACKS, ARMS, OPEN, PUSH], core: [KNEES, CAT, PLANK, BRIDGE],
};
/** Version courte : le mouvement le plus proche de la séance. */
export const WARMUP_SHORT: Record<Zone, DrillDef[]> = { push: [ARMS, PUSH], pull: [CAT, SUPER], legs: [HINGE, SQUAT], arms: [ARMS], core: [CAT, BRIDGE] };

const S = (d: Omit<DrillDef, 'secs'>) => D({ secs: 30, ...d });
export const STRETCH: Record<MuscleKey, DrillDef> = {
  pecs: S({ key: 's-pecs', name: 'Pectoraux au mur', anim: 'et-pecs', sides: true, setup: 'De profil à un mur ou un montant, bras tendu derrière toi à hauteur d’épaule.', cue: 'Tourne doucement le buste à l’opposé du bras.', feel: 'Devant l’épaule et sur la poitrine.', avoid: 'Hausser l’épaule ou forcer dans l’articulation.' }),
  delts: S({ key: 's-delts', name: 'Épaule, bras croisé', anim: 'et-delts', sides: true, setup: 'Debout, passe un bras tendu devant la poitrine.', cue: 'Avec l’autre main, rapproche-le de toi. Épaule basse.', feel: 'À l’arrière de l’épaule.', avoid: 'Tourner tout le buste.' }),
  triceps: S({ key: 's-tri', name: 'Triceps derrière la tête', anim: 'et-triceps', sides: true, setup: 'Lève un coude vers le plafond, main dans le dos.', cue: 'Pousse doucement le coude avec l’autre main.', feel: 'À l’arrière du bras.', avoid: 'Cambrer ou baisser la tête.' }),
  lats: S({ key: 's-lats', name: 'Grand dorsal, mains en appui', anim: 'et-lats', setup: 'Mains sur une barre ou un banc, recule jusqu’à avoir le dos à plat.', cue: 'Laisse descendre la poitrine entre les bras, hanches en arrière.', feel: 'Sur les côtés du dos, sous les aisselles.', avoid: 'Bloquer la respiration.' }),
  biceps: S({ key: 's-bi', name: 'Biceps, bras tendu', anim: 'et-biceps', sides: true, setup: 'Paume contre un mur derrière toi, bras tendu un peu plus bas que l’épaule.', cue: 'Avance un pied et tourne doucement le buste.', feel: 'De l’avant du bras jusqu’au coude.', avoid: 'Plier le coude.' }),
  traps: S({ key: 's-traps', name: 'Inclinaison de la tête', anim: 'et-traps', sides: true, setup: 'Debout ou assis, épaules relâchées.', cue: 'Approche l’oreille de l’épaule, la main posée sur la tête sans tirer.', feel: 'Sur le côté du cou, jusqu’à l’épaule.', avoid: 'Tirer sur la tête ou lever l’autre épaule.' }),
  quads: S({ key: 's-quads', name: 'Quadriceps debout', anim: 'et-quads', sides: true, setup: 'Debout, une main au mur. Attrape ta cheville derrière toi.', cue: 'Talon vers la fesse, genoux serrés, bassin rentré.', feel: 'Devant la cuisse, jamais dans le genou.', avoid: 'Cambrer le bas du dos ou tirer par à-coups.' }),
  ischios: S({ key: 's-isch', name: 'Ischios, jambe tendue', anim: 'et-ischios', sides: true, setup: 'Pose un talon devant toi, jambe tendue, l’autre genou souple.', cue: 'Penche-toi depuis les hanches, dos plat.', feel: 'Derrière la cuisse.', avoid: 'Arrondir le dos pour descendre plus bas.' }),
  glutes: S({ key: 's-glut', name: 'Fessiers allongé', anim: 'et-glutes', sides: true, setup: 'Sur le dos, pose une cheville sur le genou opposé.', cue: 'Attrape la cuisse et ramène-la vers toi, tête au sol.', feel: 'Dans le fessier de la jambe croisée.', avoid: 'Forcer sur le genou croisé.' }),
  calves: S({ key: 's-calf', name: 'Mollets au mur', anim: 'et-mollets', sides: true, setup: 'Mains au mur, une jambe loin derrière, tendue.', cue: 'Avance le bassin en gardant le talon arrière au sol.', feel: 'Dans le mollet de la jambe arrière.', avoid: 'Décoller le talon ou tourner le pied.' }),
  lombaires: S({ key: 's-lomb', name: 'Genoux à la poitrine', anim: 'et-lombaires', setup: 'Allongé sur le dos, attrape tes genoux.', cue: 'Ramène-les vers toi et souffle longtemps.', feel: 'Dans le bas du dos, qui se relâche.', avoid: 'Décoller la tête et les épaules.' }),
  abs: S({ key: 's-abs', name: 'Abdos, buste relevé', anim: 'et-abdos', setup: 'Allongé sur le ventre, mains sous les épaules.', cue: 'Pousse doucement dans les mains, hanches au sol.', feel: 'Sur le devant du ventre.', avoid: 'Monter si ça pince dans le bas du dos.' }),
} as Record<MuscleKey, DrillDef>;
const STRETCH_WHY = 'Il fait redescendre la tension et garde ton amplitude. Il n’efface pas les courbatures : reste sur une tension douce, sans douleur.';

/** Respiration lente : 4 s pour inspirer, 6 s pour souffler, soit 6 respirations par minute. */
export const BREATH_IN = 4, BREATH_OUT = 6;
export const BREATH = D({ key: 's-breath', name: 'Respiration lente', anim: 'respiration', secs: 120, breath: true, setup: 'Allonge-toi, une main sur le ventre. Olos te donne le rythme, tu n’as rien à compter.', cue: 'Olos grandit : inspire. Il rétrécit : souffle.', feel: 'Le ventre monte et descend, les épaules ne bougent pas.', avoid: 'Forcer l’inspiration. Si la tête tourne, reprends ton rythme normal.', why: 'Une respiration lente aide le corps à ralentir après l’effort.' });

const ALL: Record<string, DrillDef> = {};
[...Object.values(WARMUP).flat(), ...Object.values(WARMUP_SHORT).flat(), ...Object.values(STRETCH), BREATH].forEach((d) => { ALL[d.key] = d; });
/** Fiche d'un mouvement guidé à partir de l'identifiant de la séance (« drill-jacks »). */
export const drillDef = (exerciseId: string): DrillDef | null => ALL[exerciseId.replace(/^drill-/, '')] ?? null;
export const drillWhy = (d: DrillDef) => d.why ?? STRETCH_WHY;
/** Temps total d'un mouvement, installation comprise (secondes). */
export const drillSecs = (d: DrillDef) => (d.secs ?? (d.reps ?? 10) * 3.5) * (d.sides ? 2 : 1) + 12;
export const drillDetail = (d: DrillDef) => (d.secs ? (d.secs >= 60 ? `${d.secs / 60} min` : `${d.secs} s`) : `${d.reps}`) + (d.sides ? ' par côté' : '');
