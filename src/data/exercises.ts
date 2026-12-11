import { Exercise } from '../types';
// Valeurs MET (Compendium of Physical Activities) — à étendre fortement (cf. liste de features).
export const EXERCISES: Exercise[] = [
  { id: 'wl-vigorous', name: 'Musculation (intense)', met: 6 },
  { id: 'wl-light', name: 'Musculation (modérée)', met: 3.5 },
  { id: 'run-8', name: 'Course 8 km/h', met: 8.3 },
  { id: 'run-10', name: 'Course 10 km/h', met: 10 },
  { id: 'bike-mod', name: 'Vélo modéré', met: 8 },
  { id: 'swim', name: 'Natation', met: 6 },
  { id: 'walk', name: 'Marche rapide', met: 4.3 },
  { id: 'hiit', name: 'HIIT / Circuit training', met: 8 },
  { id: 'football', name: 'Football', met: 7 },
  { id: 'boxing', name: 'Boxe (sac)', met: 5.5 },
];
