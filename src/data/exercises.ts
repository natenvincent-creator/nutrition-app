import { Exercise } from '../types';
// Valeurs MET (Compendium of Physical Activities), arrondies. Activités de dépense calorique.
export const EXERCISES: Exercise[] = [
  { id: 'wl-vigorous', name: 'Musculation (intense)', met: 6 }, { id: 'wl-light', name: 'Musculation (modérée)', met: 3.5 },
  { id: 'crossfit', name: 'CrossFit / circuit', met: 8 }, { id: 'hiit', name: 'HIIT', met: 8 }, { id: 'calis', name: 'Callisthénie', met: 4 },
  { id: 'run-8', name: 'Course 8 km/h', met: 8.3 }, { id: 'run-10', name: 'Course 10 km/h', met: 10 }, { id: 'run-12', name: 'Course 12 km/h', met: 11.8 },
  { id: 'walk', name: 'Marche rapide', met: 4.3 }, { id: 'walk-slow', name: 'Marche tranquille', met: 3 }, { id: 'hike', name: 'Randonnée', met: 6 },
  { id: 'bike-mod', name: 'Vélo modéré', met: 8 }, { id: 'bike-easy', name: 'Vélo tranquille', met: 4 }, { id: 'swim', name: 'Natation', met: 6 },
  { id: 'rowing', name: 'Rameur', met: 7 }, { id: 'elliptical', name: 'Elliptique', met: 5 }, { id: 'jump-rope', name: 'Corde à sauter', met: 11 }, { id: 'stairs', name: 'Escaliers (machine)', met: 9 },
  { id: 'football', name: 'Football', met: 7 }, { id: 'basket', name: 'Basket', met: 6.5 }, { id: 'tennis', name: 'Tennis', met: 7.3 }, { id: 'badminton', name: 'Badminton', met: 5.5 },
  { id: 'rugby', name: 'Rugby', met: 8.3 }, { id: 'volley', name: 'Volley', met: 4 }, { id: 'boxing', name: 'Boxe (sac)', met: 5.5 }, { id: 'boxing-spar', name: 'Boxe / MMA (combat)', met: 9 },
  { id: 'judo', name: 'Judo / arts martiaux', met: 10 }, { id: 'climb', name: 'Escalade', met: 8 }, { id: 'yoga', name: 'Yoga', met: 2.5 }, { id: 'stretch', name: 'Étirements', met: 2.3 },
  { id: 'dance', name: 'Danse', met: 5 }, { id: 'skate', name: 'Skate / roller', met: 7 }, { id: 'ski', name: 'Ski', met: 7 }, { id: 'padel', name: 'Padel', met: 6 },
];
/** Intensité -> coefficient appliqué au MET (questionnaire guidé après séance). */
export const INTENSITY = [{ id: 'low', label: 'Léger', k: 0.75 }, { id: 'mid', label: 'Modéré', k: 1 }, { id: 'high', label: 'Intense', k: 1.25 }];

export type Group = 'Pectoraux' | 'Dos' | 'Épaules' | 'Biceps' | 'Triceps' | 'Jambes' | 'Abdos';
export interface Lift { id: string; name: string; group: Group }
const L = (id: string, name: string, group: Group): Lift => ({ id, name, group });
/** Bibliothèque d'exercices de musculation pour le carnet. */
export const LIFTS: Lift[] = [
  L('bench', 'Développé couché', 'Pectoraux'), L('bench-inc', 'Développé incliné haltères', 'Pectoraux'), L('dips', 'Dips', 'Pectoraux'), L('fly', 'Écarté poulie / haltères', 'Pectoraux'), L('pushup', 'Pompes', 'Pectoraux'), L('pec-deck', 'Pec deck', 'Pectoraux'),
  L('deadlift', 'Soulevé de terre', 'Dos'), L('pullup', 'Tractions', 'Dos'), L('row-bar', 'Rowing barre', 'Dos'), L('row-db', 'Rowing haltère', 'Dos'), L('lat-pull', 'Tirage vertical', 'Dos'), L('row-cable', 'Tirage horizontal', 'Dos'),
  L('ohp', 'Développé militaire', 'Épaules'), L('lat-raise', 'Élévations latérales', 'Épaules'), L('face-pull', 'Face pull', 'Épaules'), L('shrug', 'Shrugs', 'Épaules'), L('ohp-db', 'Développé épaules haltères', 'Épaules'),
  L('curl-bar', 'Curl barre', 'Biceps'), L('curl-db', 'Curl haltères', 'Biceps'), L('hammer', 'Curl marteau', 'Biceps'), L('preacher', 'Curl pupitre', 'Biceps'),
  L('tri-ext', 'Extension triceps poulie', 'Triceps'), L('skull', 'Barre au front', 'Triceps'), L('close-bench', 'Développé couché prise serrée', 'Triceps'), L('tri-over', 'Extension nuque haltère', 'Triceps'),
  L('squat', 'Squat', 'Jambes'), L('leg-press', 'Presse à cuisses', 'Jambes'), L('rdl', 'Soulevé de terre roumain', 'Jambes'), L('lunge', 'Fentes', 'Jambes'), L('leg-ext', 'Leg extension', 'Jambes'), L('leg-curl', 'Leg curl', 'Jambes'), L('calf', 'Mollets debout', 'Jambes'), L('hip-thrust', 'Hip thrust', 'Jambes'), L('bulgarian', 'Squat bulgare', 'Jambes'),
  L('db-bench', 'Développé couché haltères', 'Pectoraux'), L('decline', 'Développé décliné', 'Pectoraux'), L('cable-cross', 'Écarté poulie vis-à-vis', 'Pectoraux'), L('chest-press', 'Presse pectorale machine', 'Pectoraux'),
  L('chinup', 'Tractions supination', 'Dos'), L('tbar', 'Rowing T-bar', 'Dos'), L('pullover', 'Pull-over poulie', 'Dos'), L('hyperext', 'Extensions lombaires', 'Dos'), L('seal-row', 'Rowing machine', 'Dos'),
  L('arnold', 'Développé Arnold', 'Épaules'), L('front-raise', 'Élévations frontales', 'Épaules'), L('rear-fly', 'Oiseau (arrière d\'épaules)', 'Épaules'), L('upright-row', 'Rowing menton', 'Épaules'), L('cable-lat', 'Élévation latérale poulie', 'Épaules'),
  L('cable-curl', 'Curl poulie', 'Biceps'), L('incline-curl', 'Curl incliné haltères', 'Biceps'), L('conc-curl', 'Curl concentré', 'Biceps'),
  L('kickback', 'Kickback triceps', 'Triceps'), L('bench-dips', 'Dips sur banc', 'Triceps'), L('rope-ext', 'Extension triceps corde', 'Triceps'),
  L('front-squat', 'Squat avant', 'Jambes'), L('goblet', 'Goblet squat', 'Jambes'), L('hack', 'Hack squat', 'Jambes'), L('sumo-dl', 'Soulevé de terre sumo', 'Jambes'), L('step-up', 'Montées sur banc', 'Jambes'), L('adductor', 'Adducteurs machine', 'Jambes'), L('abductor', 'Abducteurs machine', 'Jambes'), L('seated-calf', 'Mollets assis', 'Jambes'),
  L('russian', 'Rotations russes', 'Abdos'), L('cable-crunch', 'Crunch poulie', 'Abdos'), L('side-plank', 'Gainage latéral', 'Abdos'), L('mountain', 'Mountain climbers', 'Abdos'),
  L('crunch', 'Crunch', 'Abdos'), L('plank', 'Gainage', 'Abdos'), L('leg-raise', 'Relevé de jambes', 'Abdos'), L('ab-wheel', 'Roue abdominale', 'Abdos'),
];
export const GROUPS: Group[] = ['Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Jambes', 'Abdos'];
