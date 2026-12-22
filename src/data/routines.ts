import { MuscleKey } from '../sport/muscles';

/** Un mouvement de récupération active : durée (s), par côté ou non, consigne, mannequin (posture de base). */
export interface RoutineMove { name: string; secs: number; sides?: boolean; cue: string; pose: string }
export interface Routine { id: string; title: string; focus: MuscleKey[]; color: string; pose: string; moves: RoutineMove[] }

/** Routines guidées, légères : elles font circuler le sang sans ajouter de fatigue. */
export const ROUTINES: Routine[] = [
  { id: 'hanches', title: 'Mobilité hanches et jambes', focus: ['quads', 'ischios', 'glutes', 'adductors', 'calves'], color: '#8FD9B6', pose: 'lunge', moves: [
    { name: 'Fente basse, étirement du psoas', secs: 40, sides: true, cue: 'Bassin qui avance doucement, buste droit. Relâche à chaque expiration.', pose: 'lunge' },
    { name: 'Pont fessier lent', secs: 45, cue: 'Monte en 2 secondes, serre les fessiers en haut, redescends sans poser.', pose: 'hipthrust' },
    { name: 'Squat au poids du corps, très lent', secs: 45, cue: 'Descends en 4 secondes, talons au sol, genoux dans l\'axe des pieds.', pose: 'squat' },
    { name: 'Montées sur pointes', secs: 40, cue: 'Amplitude complète, pause d\'une seconde en haut et en bas.', pose: 'calf' },
    { name: 'Relevés de jambes allongé', secs: 30, cue: 'Bas du dos collé au sol, jambes qui descendent lentement.', pose: 'legraise' },
  ] },
  { id: 'dos', title: 'Dos et biceps', focus: ['lats', 'biceps', 'traps', 'lombaires', 'forearms'], color: '#BCD9F5', pose: 'pullup', moves: [
    { name: 'Suspension à la barre', secs: 30, cue: 'Bras tendus, épaules relâchées : laisse le dos s\'étirer.', pose: 'pullup' },
    { name: 'Tirage léger vers le visage', secs: 40, cue: 'Charge très légère, coudes hauts, serre les omoplates une seconde.', pose: 'facepull' },
    { name: 'Haussements d\'épaules relâchés', secs: 30, cue: 'Monte, tiens, puis laisse tomber les épaules en soufflant.', pose: 'shrug' },
    { name: 'Gainage, respiration lente', secs: 40, cue: 'Corps aligné, inspire 4 s, souffle 6 s.', pose: 'plank' },
  ] },
  { id: 'haut', title: 'Épaules et pectoraux', focus: ['pecs', 'delts', 'triceps'], color: '#C9B8FF', pose: 'facepull', moves: [
    { name: 'Rotations avec élastique', secs: 40, cue: 'Très léger, coudes au corps : ouvre et ferme lentement.', pose: 'facepull' },
    { name: 'Élévations latérales à vide', secs: 40, cue: 'Bras légèrement fléchis, monte jusqu\'aux épaules, descends en 3 s.', pose: 'lateral' },
    { name: 'Pompes lentes, amplitude courte', secs: 30, cue: 'Descente en 3 s, sans aller à l\'échec.', pose: 'pushup' },
    { name: 'Écarté à vide, ouverture de poitrine', secs: 40, cue: 'Ouvre les bras jusqu\'à sentir l\'étirement, sans forcer.', pose: 'fly' },
  ] },
  { id: 'gainage', title: 'Gainage doux et respiration', focus: ['abs', 'obliques', 'lombaires'], color: '#818CF8', pose: 'plank', moves: [
    { name: 'Gainage sur les avant-bras', secs: 30, cue: 'Bassin neutre, ventre rentré, respire calmement.', pose: 'plank' },
    { name: 'Crunch lent', secs: 40, cue: 'Enroule le haut du dos, souffle en montant, pas d\'à-coups.', pose: 'crunch' },
    { name: 'Relevés de jambes', secs: 30, cue: 'Lombaires plaquées au sol, mouvement contrôlé.', pose: 'legraise' },
    { name: 'Pont fessier tenu', secs: 40, cue: 'Hanches hautes, respire par le ventre.', pose: 'hipthrust' },
  ] },
];
export const routineSecs = (r: Routine) => r.moves.reduce((a, m) => a + m.secs * (m.sides ? 2 : 1) + 10, 0);
