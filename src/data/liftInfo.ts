import { Group, LIFTS } from './exercises';

/** Posture dessinée pour l'illustration de l'exercice (voir src/sport/Figure.tsx). */
export type Pose =
  | 'bench' | 'incline' | 'dips' | 'fly' | 'pushup' | 'deadlift' | 'pullup' | 'row' | 'latpull' | 'cablerow'
  | 'ohp' | 'lateral' | 'facepull' | 'shrug' | 'curl' | 'triext' | 'skull' | 'overhead' | 'squat' | 'legpress'
  | 'lunge' | 'legext' | 'legcurl' | 'calf' | 'hipthrust' | 'crunch' | 'plank' | 'legraise' | 'abwheel';

export interface LiftInfo {
  pose: Pose;
  muscles: string;      // muscles travaillés, en clair
  gear: string;         // matériel
  rest: number;         // repos conseillé (s)
  tips: string[];       // astuces d'exécution, de la plus importante à la plus fine
}

const I = (pose: Pose, muscles: string, gear: string, rest: number, tips: string[]): LiftInfo => ({ pose, muscles, gear, rest, tips });

/** Fiches d'exercices : posture, muscles, matériel, repos conseillé et astuces techniques. */
export const LIFT_INFO: Record<string, LiftInfo> = {
  bench: I('bench', 'Pectoraux, triceps, épaules avant', 'Barre + banc', 150, [
    'Serre les omoplates et abaisse-les : tes épaules restent collées au banc.',
    'Coudes à environ 45° du buste, jamais à 90° : tu protèges tes épaules.',
    'Descends la barre sur le bas des pectoraux, touche sans rebondir.',
    'Pieds bien ancrés au sol, pousse dans les talons pendant la montée.',
    'Inspire en descendant, souffle en passant le point le plus dur.',
  ]),
  'bench-inc': I('incline', 'Haut des pectoraux, épaules avant', 'Haltères + banc incliné', 120, [
    'Banc à 30° environ : plus haut, ce sont les épaules qui travaillent.',
    'Descends les haltères sur les côtés du haut de la poitrine, coudes sous les poignets.',
    'Rapproche les haltères en haut sans les cogner : la tension reste dans le muscle.',
    'Omoplates serrées pendant toute la série.',
  ]),
  dips: I('dips', 'Pectoraux bas, triceps', 'Barres parallèles', 120, [
    'Penche légèrement le buste en avant pour cibler les pectoraux, reste droit pour les triceps.',
    'Descends jusqu\'à ce que les épaules passent un peu sous les coudes, pas plus.',
    'Épaules basses, loin des oreilles.',
    'Monte sans verrouiller les coudes violemment.',
  ]),
  fly: I('fly', 'Pectoraux', 'Haltères ou poulies', 90, [
    'Coudes légèrement fléchis et fixes : c\'est un mouvement d\'arc, pas une poussée.',
    'Descends jusqu\'à sentir l\'étirement des pectoraux, sans forcer l\'épaule.',
    'Pense à serrer les bras l\'un vers l\'autre, comme pour enlacer un arbre.',
    'Charge modérée, tempo lent en descente.',
  ]),
  pushup: I('pushup', 'Pectoraux, triceps, gainage', 'Poids du corps', 60, [
    'Corps gainé en planche : fesses et abdos serrés, pas de bassin qui tombe.',
    'Mains un peu plus larges que les épaules, coudes à 45°.',
    'Poitrine jusqu\'à quelques centimètres du sol.',
    'Trop facile ? Pieds surélevés ou tempo lent de 3 secondes en descente.',
  ]),
  'pec-deck': I('fly', 'Pectoraux', 'Machine', 90, [
    'Règle le siège pour que les poignées soient à hauteur de poitrine.',
    'Garde la poitrine sortie et les épaules en arrière.',
    'Marque une pause d\'une seconde bras serrés.',
    'Retour lent, sans laisser les charges claquer.',
  ]),
  deadlift: I('deadlift', 'Chaîne arrière : dos, fessiers, ischios', 'Barre', 180, [
    'Barre au-dessus du milieu du pied, tibias presque contre la barre.',
    'Dos neutre du début à la fin : poitrine fière, regard un peu devant.',
    'Pousse le sol avec les jambes, puis amène les hanches vers la barre.',
    'Barre collée au corps pendant toute la montée.',
    'Ne te cambre pas en haut : debout, fessiers serrés, c\'est fini.',
  ]),
  pullup: I('pullup', 'Grand dorsal, biceps', 'Barre fixe', 120, [
    'Commence bras tendus, épaules engagées (descends-les avant de tirer).',
    'Tire les coudes vers les hanches, poitrine vers la barre.',
    'Pas d\'élan : jambes calmes, gainage serré.',
    'Descente contrôlée de 2 secondes.',
  ]),
  'row-bar': I('row', 'Dos (épaisseur), biceps', 'Barre', 120, [
    'Buste penché à 45° environ, dos plat, genoux un peu fléchis.',
    'Tire la barre vers le nombril en ramenant les coudes en arrière.',
    'Serre les omoplates en haut une seconde.',
    'Pas d\'à-coup du buste : s\'il bouge, la charge est trop lourde.',
  ]),
  'row-db': I('row', 'Dos, biceps', 'Haltère + banc', 90, [
    'Main et genou en appui sur le banc, dos parallèle au sol.',
    'Tire l\'haltère vers la hanche, pas vers l\'épaule.',
    'Garde le buste immobile, pas de rotation.',
    'Étire bien en bas pour une amplitude complète.',
  ]),
  'lat-pull': I('latpull', 'Grand dorsal, biceps', 'Poulie haute', 90, [
    'Cuisses bien calées sous les boudins.',
    'Tire la barre vers le haut de la poitrine, buste légèrement incliné.',
    'Pense « coudes vers les poches » plutôt que « mains vers le bas ».',
    'Remonte lentement jusqu\'à l\'étirement complet.',
  ]),
  'row-cable': I('cablerow', 'Dos, arrière d\'épaules', 'Poulie basse', 90, [
    'Dos droit, poitrine sortie, genoux légèrement fléchis.',
    'Tire la poignée vers le ventre, coudes près du corps.',
    'Serre les omoplates à la fin, sans te pencher en arrière.',
    'Laisse les épaules s\'avancer au retour pour bien étirer.',
  ]),
  ohp: I('ohp', 'Épaules, triceps', 'Barre', 150, [
    'Fessiers et abdos serrés : tu ne te cambres pas.',
    'Barre qui part du haut de la poitrine, avant-bras verticaux.',
    'Recule légèrement la tête pour laisser passer la barre, puis avance-la sous la barre.',
    'Termine bras tendus, barre au-dessus du milieu du pied.',
  ]),
  'lat-raise': I('lateral', 'Épaules (moyen)', 'Haltères', 60, [
    'Monte les bras sur les côtés jusqu\'à hauteur d\'épaules, pas plus haut.',
    'Coudes légèrement fléchis, menés par les coudes plutôt que les mains.',
    'Charge légère, aucun élan : c\'est un muscle petit.',
    'Descente lente, ne laisse pas les haltères tomber.',
  ]),
  'face-pull': I('facepull', 'Arrière d\'épaules, haut du dos', 'Poulie + corde', 60, [
    'Poulie à hauteur de visage, corde prise pouces vers l\'arrière.',
    'Tire vers le front en écartant les mains, coudes hauts.',
    'Finis en position « double biceps », une seconde.',
    'Excellent pour la santé des épaules : léger et propre.',
  ]),
  shrug: I('shrug', 'Trapèzes', 'Haltères ou barre', 60, [
    'Monte les épaules vers les oreilles, tout droit.',
    'Ne fais pas rouler les épaules.',
    'Pause d\'une seconde en haut.',
    'Bras détendus : ce ne sont pas eux qui tirent.',
  ]),
  'ohp-db': I('ohp', 'Épaules, triceps', 'Haltères', 120, [
    'Assis dos calé ou debout gainé.',
    'Haltères à hauteur d\'oreilles, coudes un peu vers l\'avant.',
    'Pousse vers le haut en rapprochant légèrement les haltères.',
    'Contrôle la descente jusqu\'aux oreilles.',
  ]),
  'curl-bar': I('curl', 'Biceps', 'Barre droite ou EZ', 90, [
    'Coudes collés au corps et immobiles.',
    'Monte sans balancer le buste.',
    'Serre fort en haut, puis descente en 2 secondes.',
    'Tends complètement les bras en bas.',
  ]),
  'curl-db': I('curl', 'Biceps', 'Haltères', 60, [
    'Tourne le poignet en montant (paume vers le ciel en haut).',
    'Coudes fixes le long du corps.',
    'Alterné ou simultané, mais jamais d\'élan.',
    'Descente lente : c\'est là que le muscle grandit.',
  ]),
  hammer: I('curl', 'Biceps, avant-bras', 'Haltères', 60, [
    'Prise neutre, pouces vers le haut pendant tout le mouvement.',
    'Coudes collés au corps.',
    'Monte jusqu\'à l\'épaule, sans tourner le poignet.',
    'Idéal pour épaissir le bras et l\'avant-bras.',
  ]),
  preacher: I('curl', 'Biceps', 'Pupitre + barre EZ', 90, [
    'Aisselles bien calées en haut du pupitre.',
    'Ne tends pas complètement en bas avec une charge lourde.',
    'Monte sans décoller les coudes.',
    'Contrôle total, aucun rebond.',
  ]),
  'tri-ext': I('triext', 'Triceps', 'Poulie haute', 60, [
    'Coudes collés au corps, ils ne bougent pas.',
    'Pousse jusqu\'à l\'extension complète, serre une seconde.',
    'Buste légèrement penché en avant, gainé.',
    'Remonte jusqu\'à 90° au coude, pas plus.',
  ]),
  skull: I('skull', 'Triceps', 'Barre EZ + banc', 90, [
    'Bras légèrement inclinés vers l\'arrière, pas à la verticale.',
    'Descends la barre vers le front ou juste derrière la tête.',
    'Seuls les avant-bras bougent.',
    'Charge modérée : les coudes n\'aiment pas les à-coups.',
  ]),
  'close-bench': I('bench', 'Triceps, pectoraux', 'Barre + banc', 120, [
    'Mains à largeur d\'épaules, pas plus serrées.',
    'Coudes près du corps pendant la descente.',
    'Touche le bas des pectoraux.',
    'Pousse en tendant fort les bras en haut.',
  ]),
  'tri-over': I('overhead', 'Triceps (longue portion)', 'Haltère', 60, [
    'Tiens l\'haltère à deux mains au-dessus de la tête.',
    'Coudes pointés vers le haut, proches de la tête.',
    'Descends derrière la nuque pour bien étirer.',
    'Gainage serré, ne te cambre pas.',
  ]),
  squat: I('squat', 'Quadriceps, fessiers', 'Barre + cage', 180, [
    'Pieds largeur d\'épaules, pointes légèrement ouvertes.',
    'Genoux qui suivent la direction des pieds.',
    'Descends au moins cuisses parallèles, dos neutre.',
    'Gaine-toi : grande inspiration bloquée avant de descendre.',
    'Pousse le sol avec tout le pied, talons ancrés.',
  ]),
  'leg-press': I('legpress', 'Quadriceps, fessiers', 'Machine', 120, [
    'Bas du dos collé au dossier, il ne décolle jamais.',
    'Pieds au milieu du plateau, largeur d\'épaules.',
    'Descends jusqu\'à 90° aux genoux environ.',
    'Ne verrouille pas les genoux en haut.',
  ]),
  rdl: I('deadlift', 'Ischios, fessiers', 'Barre ou haltères', 120, [
    'Genoux légèrement fléchis et fixes.',
    'Recule les hanches comme pour fermer une porte avec les fesses.',
    'Barre qui glisse le long des cuisses, dos plat.',
    'Descends jusqu\'à sentir l\'étirement des ischios, pas plus.',
  ]),
  lunge: I('lunge', 'Quadriceps, fessiers', 'Haltères', 90, [
    'Grand pas, buste droit.',
    'Genou arrière qui frôle le sol.',
    'Pousse dans le talon avant pour remonter.',
    'Genou avant aligné avec le pied.',
  ]),
  'leg-ext': I('legext', 'Quadriceps', 'Machine', 60, [
    'Axe de la machine aligné avec tes genoux.',
    'Tends complètement et serre une seconde en haut.',
    'Descente lente, sans laisser claquer.',
    'Tiens les poignées pour rester calé.',
  ]),
  'leg-curl': I('legcurl', 'Ischios', 'Machine', 60, [
    'Bassin plaqué contre le banc.',
    'Ramène les talons vers les fesses sans décoller les hanches.',
    'Pause en haut, descente contrôlée.',
    'Pointes de pieds vers toi pour plus d\'intensité.',
  ]),
  calf: I('calf', 'Mollets', 'Machine ou marche', 60, [
    'Amplitude complète : talons bien en bas, puis sur la pointe.',
    'Pause d\'une seconde en haut et en bas.',
    'Genoux tendus mais pas verrouillés.',
    'Séries plutôt longues (12 à 20 reps).',
  ]),
  'hip-thrust': I('hipthrust', 'Fessiers', 'Barre + banc', 120, [
    'Haut du dos calé sur le banc, juste sous les omoplates.',
    'Tibias verticaux en haut du mouvement.',
    'Menton rentré, regard devant toi.',
    'Serre fort les fessiers en haut, sans te cambrer.',
  ]),
  bulgarian: I('lunge', 'Quadriceps, fessiers', 'Haltères + banc', 90, [
    'Pied arrière posé sur le banc, pied avant assez loin.',
    'Descends à la verticale, buste légèrement penché.',
    'Pousse dans le talon avant.',
    'Commence par ta jambe la plus faible.',
  ]),
  crunch: I('crunch', 'Abdominaux', 'Tapis', 45, [
    'Enroule le buste vertèbre par vertèbre.',
    'Mains derrière la tête sans tirer sur la nuque.',
    'Souffle en montant, contracte en haut.',
    'Petit mouvement, grande contraction.',
  ]),
  plank: I('plank', 'Gainage, abdominaux', 'Tapis', 45, [
    'Coudes sous les épaules.',
    'Corps aligné de la tête aux talons.',
    'Serre fesses et abdos, respire normalement.',
    'Mieux vaut 30 s parfaites qu\'une minute bassin bas.',
  ]),
  'leg-raise': I('legraise', 'Abdominaux bas', 'Barre fixe ou banc', 60, [
    'Pas de balancement : contrôle la descente.',
    'Enroule le bassin en haut pour vraiment travailler les abdos.',
    'Genoux fléchis si c\'est trop dur.',
    'Souffle en montant.',
  ]),
  'ab-wheel': I('abwheel', 'Abdominaux, gainage', 'Roue', 60, [
    'Commence à genoux.',
    'Dos légèrement arrondi, jamais creusé.',
    'Avance seulement tant que tu tiens le gainage.',
    'Reviens en contractant les abdos, pas en tirant avec les bras.',
  ]),
};

export const info = (id: string): LiftInfo => LIFT_INFO[id] ?? I('bench', '', '', 90, ['Mouvement contrôlé, amplitude complète.', 'Garde une marge d\'une ou deux répétitions sur les premières séries.']);
export const liftName = (id: string) => LIFTS.find((l) => l.id === id)?.name ?? id;
export const liftGroup = (id: string): Group | undefined => LIFTS.find((l) => l.id === id)?.group;

/** Illustration et couleur représentatives de chaque groupe musculaire. */
export const GROUP_LOOK: Record<Group, { pose: Pose; color: string }> = {
  Pectoraux: { pose: 'bench', color: '#A78BFA' }, Dos: { pose: 'pullup', color: '#22D3EE' }, 'Épaules': { pose: 'ohp', color: '#FBBF24' },
  Biceps: { pose: 'curl', color: '#F472B6' }, Triceps: { pose: 'triext', color: '#FB7185' }, Jambes: { pose: 'squat', color: '#34D399' }, Abdos: { pose: 'plank', color: '#818CF8' },
};
