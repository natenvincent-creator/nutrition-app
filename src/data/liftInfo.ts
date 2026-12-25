import { Group, LIFTS, Lift } from './exercises';
import { EXTRA_LIFTS } from './extraLifts';
import { NEW_LIFTS, RENAMED, RETIRED, SYNONYMS } from './libraryPlan';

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
  'db-bench': I('bench', 'Pectoraux, triceps', 'Haltères + banc', 120, ['Haltères au-dessus de la poitrine, poignets droits.', 'Descends jusqu\'à l\'étirement des pectoraux, coudes à 45°.', 'Pousse en rapprochant légèrement les haltères.', 'Omoplates serrées contre le banc.']),
  decline: I('bench', 'Bas des pectoraux, triceps', 'Barre + banc décliné', 120, ['Jambes bien calées sous les boudins.', 'Descends la barre sur le bas des pectoraux.', 'Coudes à 45°, trajectoire contrôlée.', 'Toujours avec un pareur si la charge est lourde.']),
  'cable-cross': I('fly', 'Pectoraux', 'Poulies', 60, ['Un pied en avant, buste légèrement penché.', 'Bras presque tendus, ramène les mains devant le bas de la poitrine.', 'Serre une seconde, mains qui se croisent à peine.', 'Retour lent jusqu\'à l\'étirement.']),
  'chest-press': I('bench', 'Pectoraux, triceps', 'Machine', 90, ['Poignées à hauteur du milieu de la poitrine.', 'Dos collé au dossier, omoplates serrées.', 'Ne verrouille pas les coudes en fin de poussée.', 'Retour lent sans laisser toucher les charges.']),
  chinup: I('pullup', 'Biceps, grand dorsal', 'Barre fixe', 120, ['Paumes vers toi, mains largeur d\'épaules.', 'Tire la poitrine vers la barre.', 'Descente complète et contrôlée.', 'Pas d\'élan avec les jambes.']),
  tbar: I('row', 'Dos (épaisseur)', 'Barre T', 120, ['Dos plat, poitrine sortie.', 'Tire vers le bas du ventre en serrant les omoplates.', 'Genoux fléchis, buste fixe.', 'Prise serrée pour le milieu du dos.']),
  pullover: I('latpull', 'Grand dorsal', 'Poulie haute', 60, ['Bras presque tendus, léger penché en avant.', 'Ramène la barre vers les cuisses en arc de cercle.', 'Sens l\'étirement en haut.', 'Charge modérée, mouvement fluide.']),
  hyperext: I('deadlift', 'Lombaires, fessiers', 'Banc à lombaires', 60, ['Bassin calé, buste qui descend dos plat.', 'Remonte jusqu\'à l\'alignement, pas au-delà.', 'Serre les fessiers en haut.', 'Ajoute un disque contre la poitrine quand c\'est facile.']),
  'seal-row': I('cablerow', 'Dos', 'Machine', 90, ['Poitrine contre l\'appui.', 'Tire les coudes vers l\'arrière.', 'Serre les omoplates une seconde.', 'Étire bien au retour.']),
  arnold: I('ohp', 'Épaules (avant et moyen)', 'Haltères', 90, ['Départ paumes vers toi devant le visage.', 'Tourne les poignets en poussant vers le haut.', 'Paumes vers l\'avant en haut.', 'Descente lente avec la rotation inverse.']),
  'front-raise': I('lateral', 'Épaules avant', 'Haltères ou disque', 60, ['Monte devant toi jusqu\'à hauteur des yeux.', 'Bras presque tendus.', 'Pas de balancement du buste.', 'Charge légère, contrôle total.']),
  'rear-fly': I('facepull', 'Arrière d\'épaules', 'Haltères', 60, ['Buste penché, dos plat.', 'Écarte les bras sur les côtés, coudes légèrement fléchis.', 'Pense à écarter, pas à serrer les omoplates.', 'Charge légère, beaucoup de reps.']),
  'upright-row': I('shrug', 'Épaules, trapèzes', 'Barre ou haltères', 60, ['Prise largeur d\'épaules ou plus large.', 'Monte les coudes jusqu\'à hauteur d\'épaules, pas plus.', 'Barre proche du corps.', 'Arrête si ça pince dans l\'épaule.']),
  'cable-lat': I('lateral', 'Épaules (moyen)', 'Poulie basse', 60, ['Poulie basse, câble devant ou derrière toi.', 'Monte jusqu\'à hauteur d\'épaule.', 'Tension constante : excellent en fin de séance.', 'Descente lente.']),
  'cable-curl': I('curl', 'Biceps', 'Poulie basse', 60, ['Coudes fixes le long du corps.', 'Tension constante du début à la fin.', 'Serre en haut une seconde.', 'Recule d\'un pas pour garder le câble tendu en bas.']),
  'incline-curl': I('curl', 'Biceps (longue portion)', 'Haltères + banc incliné', 60, ['Banc à 45°, bras qui pendent derrière le buste.', 'Monte sans avancer les coudes.', 'Étirement complet en bas.', 'Charge plus légère qu\'au curl debout.']),
  'conc-curl': I('curl', 'Biceps', 'Haltère', 60, ['Coude calé contre l\'intérieur de la cuisse.', 'Monte en tournant le poignet.', 'Pic de contraction une seconde.', 'Descente lente.']),
  kickback: I('triext', 'Triceps', 'Haltère', 60, ['Buste penché, bras collé au corps à l\'horizontale.', 'Seul l\'avant-bras bouge.', 'Tends complètement et serre.', 'Charge légère.']),
  'bench-dips': I('dips', 'Triceps', 'Banc', 60, ['Mains au bord du banc, doigts vers l\'avant.', 'Descends jusqu\'à 90° aux coudes.', 'Dos proche du banc.', 'Pieds surélevés pour corser.']),
  'rope-ext': I('triext', 'Triceps', 'Poulie + corde', 60, ['Coudes collés au corps.', 'Écarte la corde en bas.', 'Serre une seconde bras tendus.', 'Remonte jusqu\'à 90°.']),
  'front-squat': I('squat', 'Quadriceps', 'Barre', 150, ['Barre sur l\'avant des épaules, coudes hauts.', 'Buste très droit.', 'Descends entre les talons.', 'Gainage maximal.']),
  goblet: I('squat', 'Quadriceps, fessiers', 'Haltère ou kettlebell', 90, ['Haltère contre la poitrine.', 'Coudes entre les genoux en bas.', 'Buste droit, talons au sol.', 'Parfait pour apprendre le squat.']),
  hack: I('legpress', 'Quadriceps', 'Machine', 120, ['Dos et épaules bien calés.', 'Pieds au milieu du plateau.', 'Descends profond, genoux dans l\'axe.', 'Ne verrouille pas en haut.']),
  'sumo-dl': I('deadlift', 'Fessiers, adducteurs, dos', 'Barre', 180, ['Pieds larges, pointes ouvertes.', 'Mains entre les jambes, bras tendus.', 'Écarte les genoux en poussant le sol.', 'Dos neutre, barre collée.']),
  'step-up': I('lunge', 'Quadriceps, fessiers', 'Banc + haltères', 90, ['Pied entier sur le banc.', 'Monte en poussant sur la jambe du haut, pas sur celle du bas.', 'Redescends lentement.', 'Banc à hauteur de genou.']),
  adductor: I('legext', 'Adducteurs', 'Machine', 60, ['Dos collé au dossier.', 'Serre les jambes, pause une seconde.', 'Retour lent.', 'Amplitude confortable.']),
  abductor: I('legext', 'Moyen fessier', 'Machine', 60, ['Buste légèrement penché pour plus de fessiers.', 'Écarte, pause, reviens lentement.', 'Pas d\'à-coups.', 'Séries longues.']),
  'seated-calf': I('calf', 'Mollets (soléaire)', 'Machine', 60, ['Genoux sous les boudins.', 'Amplitude complète.', 'Pause en bas et en haut.', '15 à 20 reps.']),
  russian: I('crunch', 'Obliques', 'Disque ou rien', 45, ['Buste incliné en arrière, dos droit.', 'Tourne les épaules, pas seulement les bras.', 'Pieds au sol pour commencer.', 'Souffle à chaque rotation.']),
  'cable-crunch': I('crunch', 'Abdominaux', 'Poulie haute + corde', 60, ['À genoux, corde près de la tête.', 'Enroule le buste vers les genoux.', 'Les hanches ne bougent pas.', 'Contracte fort en bas.']),
  'side-plank': I('plank', 'Obliques, gainage', 'Tapis', 45, ['Coude sous l\'épaule.', 'Corps aligné, hanches hautes.', 'Respire normalement.', 'Même temps de chaque côté.']),
  mountain: I('plank', 'Abdos, cardio', 'Poids du corps', 45, ['Position de pompe, mains sous les épaules.', 'Ramène les genoux vers la poitrine en alternance.', 'Hanches basses et stables.', 'Rythme soutenu mais propre.']),
  "bench-inc-bb": I('incline', 'Haut des pectoraux, épaules avant', 'Barre + banc incliné', 150, ["Banc à 30° : plus haut, ce sont surtout les épaules.", "Descends la barre sur le haut de la poitrine, coudes à 45°.", "Omoplates serrées, pieds ancrés au sol."]),
  "fly-inc": I('fly', 'Haut des pectoraux', 'Haltères + banc incliné', 90, ["Coudes légèrement fléchis et fixes pendant tout le mouvement.", "Descends jusqu'à l'étirement, sans forcer l'épaule.", "Ramène les haltères en arc, comme pour enlacer."]),
  "pushup-feet": I('pushup', 'Haut des pectoraux, épaules, triceps', 'Poids du corps + banc', 60, ["Pieds sur un banc : plus c'est haut, plus les épaules travaillent.", "Corps gainé de la tête aux talons.", "Poitrine à quelques centimètres du sol."]),
  "pushup-dia": I('pushup', 'Triceps, intérieur des pectoraux', 'Poids du corps', 60, ["Mains rapprochées sous la poitrine, pouces et index en losange.", "Coudes près du corps pendant la descente.", "Passe sur les genoux si tu perds le gainage."]),
  "smith-bench": I('bench', 'Pectoraux, triceps', 'Machine Smith + banc', 120, ["Place le banc pour que la barre descende au bas des pectoraux.", "Omoplates serrées, dos naturellement cambré.", "Machine guidée : parfait pour pousser lourd en sécurité."]),
  "db-pullover": I('bench', 'Pectoraux, grand dorsal', 'Haltère + banc', 75, ["Bras presque tendus, haltère tenu à deux mains.", "Descends derrière la tête jusqu'à l'étirement des côtes.", "Remonte en arc, sans plier les coudes."]),
  "landmine-press": I('ohp', 'Haut des pectoraux, épaules', 'Barre + landmine', 90, ["Barre calée dans un coin ou une landmine.", "Pousse en diagonale vers le haut, buste droit.", "Excellent pour les épaules sensibles."]),
  "pendlay": I('row', 'Dos (épaisseur), lombaires', 'Barre', 120, ["Buste parallèle au sol, la barre repart du sol à chaque rep.", "Tire explosif vers le bas du ventre.", "Dos plat, pas d'élan du bassin."]),
  "row-cable-uni": I('cablerow', "Dos, arrière d'épaules", 'Poulie basse', 75, ["Une main à la fois pour bien corriger les déséquilibres.", "Tire le coude vers la hanche.", "Étire complètement au retour, épaule libre."]),
  "lat-close": I('latpull', 'Grand dorsal (bas), biceps', 'Poulie haute + poignée triangle', 90, ["Poignée triangle, buste légèrement incliné.", "Tire vers le haut de la poitrine, coudes le long du corps.", "Contrôle la remontée complète."]),
  "lat-uni": I('latpull', 'Grand dorsal', 'Poulie haute', 75, ["Un bras après l'autre pour une meilleure connexion musculaire.", "Épaule basse, loin de l'oreille.", "Tire le coude vers la hanche."]),
  "pullup-weighted": I('pullup', 'Grand dorsal, biceps', 'Barre fixe + ceinture lestée', 150, ["Maîtrise d'abord 10 tractions propres au poids du corps.", "Même amplitude qu'à vide : bras complètement tendus.", "Charge progressive de 2,5 kg."]),
  "pullup-aus": I('row', 'Dos, biceps', 'Barre basse', 60, ["Corps gainé en planche sous une barre à hauteur de taille.", "Tire la poitrine vers la barre.", "Plus les pieds sont loin, plus c'est dur."]),
  "good-morning": I('deadlift', 'Lombaires, ischios, fessiers', 'Barre', 120, ["Barre sur les trapèzes, genoux légèrement fléchis.", "Recule les hanches, dos plat, jusqu'à l'étirement des ischios.", "Charge modérée : mouvement de précision."]),
  "rack-pull": I('deadlift', 'Dos, trapèzes, fessiers', 'Barre + cage', 150, ["Barre posée à hauteur de genou sur les sécurités.", "Dos neutre, barre contre les jambes.", "Verrouille en haut sans te cambrer."]),
  "smith-ohp": I('ohp', 'Épaules, triceps', 'Machine Smith', 120, ["Banc à 80° ou debout, barre devant le visage.", "Pousse jusqu'à la verticale du milieu du pied.", "Gaine les abdos pour protéger le dos."]),
  "seated-ohp": I('ohp', 'Épaules, triceps', 'Barre + banc', 120, ["Dos bien appuyé, fessiers collés au banc.", "Descends au niveau du menton.", "Coudes légèrement devant la barre."]),
  "lateral-seated": I('lateral', 'Épaules (moyen)', 'Haltères', 60, ["Assis, pas d'élan possible : le muscle fait tout.", "Monte jusqu'à l'horizontale.", "Pense à pousser les coudes vers l'extérieur."]),
  "rear-cable": I('facepull', "Arrière d'épaules", 'Poulies vis-à-vis', 60, ["Poignées croisées, bras presque tendus.", "Écarte les bras en gardant l'axe de l'épaule.", "Pause d'une seconde bras ouverts."]),
  "rear-machine": I('facepull', "Arrière d'épaules, trapèzes", 'Machine pec deck inversée', 60, ["Poitrine contre le dossier.", "Ouvre les bras jusqu'à l'alignement du dos.", "Charge légère, beaucoup de reps."]),
  "y-raise": I('lateral', 'Bas du trapèze, épaules', 'Haltères légers', 45, ["Allongé ou penché, bras en forme de Y.", "Pouces vers le haut, mouvement lent.", "Très léger : le plus petit haltère de la salle."]),
  "shrug-bar": I('shrug', 'Trapèzes', 'Barre', 60, ["Haussement vertical, sans rouler les épaules.", "Pause d'une seconde en haut.", "Prise un peu plus large que les épaules."]),
  "push-press": I('ohp', 'Épaules, jambes, triceps', 'Barre', 120, ["Fléchis les genoux de 10 cm puis pousse avec les jambes.", "Verrouille la barre bras tendus au-dessus de la tête.", "Descends sous contrôle pour protéger les épaules."]),
  "zottman": I('curl', 'Biceps, avant-bras', 'Haltères', 60, ["Monte paumes vers le haut, tourne les poignets en haut.", "Descends paumes vers le bas, lentement.", "Travaille biceps et avant-bras en un mouvement."]),
  "curl-ez": I('curl', 'Biceps', 'Barre EZ', 75, ["Prise sur les courbes de la barre : poignets plus confortables.", "Coudes fixes, pas d'élan.", "Descente en 2 secondes."]),
  "spider": I('curl', 'Biceps (chef court)', 'Haltères + banc incliné', 60, ["Poitrine contre le banc incliné, bras pendants.", "Bras à la verticale, seuls les avant-bras bougent.", "Contraction forte en haut."]),
  "curl-reverse": I('curl', 'Avant-bras, brachial', 'Barre EZ', 60, ["Paumes vers le bas.", "Poignets droits, charge plus légère qu'au curl classique.", "Monte jusqu'aux épaules sans balancer."]),
  "curl-high": I('curl', 'Biceps', 'Poulies hautes', 60, ["Bras à l'horizontale, comme un double biceps.", "Ramène les poignées vers les oreilles.", "Serre fort en haut une seconde."]),
  "curl-drag": I('curl', 'Biceps (longue portion)', 'Barre', 60, ["La barre glisse contre le corps pendant tout le mouvement.", "Coudes qui reculent légèrement en montant.", "Charge modérée, tension continue."]),
  "tri-uni": I('triext', 'Triceps', 'Poulie haute', 45, ["Coude collé au flanc.", "Pousse jusqu'à l'extension complète.", "Paume vers le haut (supination) pour varier."]),
  "skull-db": I('skull', 'Triceps', 'Haltères + banc', 75, ["Haltères en prise marteau.", "Descends de chaque côté de la tête.", "Garde les coudes pointés vers le plafond."]),
  "dips-weighted": I('dips', 'Triceps, pectoraux', 'Barres parallèles + lest', 120, ["Buste droit pour cibler les triceps.", "Descends jusqu'à 90° au coude.", "Ajoute du poids seulement quand les dips à vide sont faciles."]),
  "pushup-close": I('pushup', 'Triceps, pectoraux', 'Poids du corps', 60, ["Mains à largeur d'épaules, coudes collés.", "Descends poitrine entre les mains.", "Poussée complète, coudes tendus."]),
  "jm-press": I('bench', 'Triceps', 'Barre + banc', 90, ["Entre le développé serré et la barre au front.", "Descends la barre vers le haut de la poitrine, coudes en avant.", "Charge modérée, technique stricte."]),
  "tri-vbar": I('triext', 'Triceps', 'Poulie haute + barre V', 60, ["Prise serrée, coudes collés au corps.", "Tends complètement et serre.", "Remonte lentement à 90°."]),
  "smith-squat": I('squat', 'Quadriceps, fessiers', 'Machine Smith', 150, ["Pieds légèrement devant la barre.", "Descends cuisses parallèles ou plus bas.", "Dos plaqué, regard devant."]),
  "pause-squat": I('squat', 'Quadriceps, fessiers', 'Barre + cage', 180, ["Marque 2 secondes en bas, gainage maximal.", "Remonte sans rebond.", "Charge 10 à 15 % plus légère qu'un squat normal."]),
  "box-squat": I('squat', 'Fessiers, ischios, quadriceps', 'Barre + box', 150, ["Assieds-toi sur la box sans relâcher les abdos.", "Pousse fort dans les talons pour remonter.", "Excellent pour apprendre la profondeur."]),
  "legpress-uni": I('legpress', 'Quadriceps, fessiers', 'Machine', 90, ["Une jambe après l'autre, même nombre de reps.", "Ne verrouille pas le genou en haut.", "Bas du dos collé au dossier."]),
  "sldl": I('deadlift', 'Ischios, fessiers', 'Barre ou haltères', 120, ["Jambes quasi tendues mais pas verrouillées.", "Descends dos plat jusqu'à mi-tibia.", "Pousse les hanches vers l'avant en haut."]),
  "lunge-walk": I('lunge', 'Quadriceps, fessiers', 'Haltères', 90, ["Grands pas, buste droit.", "Genou arrière qui frôle le sol.", "Garde l'équilibre : regard devant toi."]),
  "lunge-rev": I('lunge', 'Fessiers, quadriceps', 'Haltères', 90, ["Plus doux pour les genoux que les fentes avant.", "Recule d'un grand pas, descends droit.", "Pousse dans le talon avant."]),
  "lunge-side": I('lunge', 'Adducteurs, fessiers, quadriceps', 'Haltère', 75, ["Grand pas sur le côté, hanches qui reculent.", "Jambe d'appui tendue, pied à plat.", "Poitrine fière, haltère contre la poitrine."]),
  "legcurl-seated": I('legcurl', 'Ischios', 'Machine', 60, ["Dos plaqué au dossier.", "Ramène les talons sous toi, pause en bas.", "Remonte lentement."]),
  "legcurl-uni": I('legcurl', 'Ischios', 'Machine', 60, ["Une jambe à la fois pour corriger l'écart de force.", "Bassin plaqué.", "Contrôle total à la descente."]),
  "hipthrust-uni": I('hipthrust', 'Fessiers', 'Banc', 75, ["Une jambe tendue en l'air, l'autre pousse.", "Bassin à l'horizontale en haut.", "Serre le fessier plutôt que cambrer."]),
  "glute-bridge": I('hipthrust', 'Fessiers, ischios', 'Tapis', 60, ["Dos au sol, pieds près des fesses.", "Monte le bassin en serrant les fessiers.", "Pause de 2 secondes en haut."]),
  "jump-squat": I('squat', 'Quadriceps, fessiers, explosivité', 'Poids du corps', 75, ["Descends en squat puis saute le plus haut possible.", "Réception douce, genoux fléchis.", "Séries courtes (5 à 8 reps), explosives."]),
  "calf-press": I('calf', 'Mollets', 'Presse à cuisses', 60, ["Pointes de pieds en bas du plateau.", "Étire complètement, monte sur la pointe.", "Ne verrouille pas les genoux."]),
  "calf-uni": I('calf', 'Mollets', 'Marche ou haltère', 45, ["Une jambe, une main en appui pour l'équilibre.", "Amplitude complète, pause en haut.", "Séries de 15 à 20 reps."]),
  "stepup-high": I('lunge', 'Fessiers, quadriceps', 'Banc + haltères', 75, ["Banc à hauteur de genou.", "Pousse sur la jambe du dessus uniquement.", "Redescends lentement."]),
  "crunch-rev": I('crunch', 'Abdominaux bas', 'Tapis', 45, ["Ramène les genoux vers la poitrine en décollant le bassin.", "Mouvement lent, sans élan.", "Redescends jusqu'à frôler le sol."]),
  "crunch-decl": I('crunch', 'Abdominaux', 'Banc décliné', 60, ["Pieds calés, descends sans te laisser tomber.", "Enroule le buste en soufflant.", "Un disque sur la poitrine pour progresser."]),
  "knee-raise": I('legraise', 'Abdominaux bas, fléchisseurs de hanches', 'Barre fixe', 60, ["Pas de balancement : stabilise les épaules.", "Enroule le bassin en haut.", "Descente lente."]),
  "plank-dyn": I('plank', 'Abdominaux, épaules, gainage', 'Tapis', 45, ["Alterne planche sur les coudes et sur les mains.", "Bassin stable, pas de balancement.", "Respire sans bloquer."]),
  "dead-bug": I('crunch', 'Abdominaux profonds', 'Tapis', 45, ["Dos plaqué au sol pendant tout le mouvement.", "Étends bras et jambe opposés lentement.", "Souffle en étendant."]),
  "bicycle": I('crunch', 'Obliques, abdominaux', 'Tapis', 45, ["Coude vers le genou opposé, en tournant les épaules.", "Menton décollé de la poitrine.", "Rythme lent et contrôlé."]),
  "hollow": I('crunch', 'Abdominaux, gainage', 'Tapis', 45, ["Bas du dos plaqué au sol, bras et jambes tendus.", "Monte épaules et jambes de quelques centimètres.", "Tiens 20 à 40 secondes."]),
  "toes-bar": I('legraise', 'Abdominaux, fléchisseurs, grip', 'Barre fixe', 75, ["Commence par les relevés de genoux.", "Balancement minimal, contrôle les jambes.", "Touche la barre avec les orteils."]),
  "pallof": I('facepull', 'Obliques, gainage anti-rotation', 'Poulie', 45, ["Debout de profil à la poulie, mains à la poitrine.", "Pousse devant toi sans te laisser tourner.", "Tiens 2 secondes bras tendus."]),
  "woodchop": I('facepull', 'Obliques', 'Poulie', 45, ["Tourne le buste, pas seulement les bras.", "Pivote les pieds pour protéger les genoux.", "Diagonale du haut vers le bas."]),
};

for (const [id, name, group, pose, muscles, gear, rest, tips] of EXTRA_LIFTS) {
  if (!LIFTS.some((l) => l.id === id)) LIFTS.push({ id, name, group });
  LIFT_INFO[id] = I(pose, muscles, gear, rest, tips);
}
for (const [id, name, group, pose, muscles, gear, rest, tips] of NEW_LIFTS) {
  if (!LIFTS.some((l) => l.id === id)) LIFTS.push({ id, name, group });
  LIFT_INFO[id] = I(pose, muscles, gear, rest, tips);
}
/** Tous les exercices connus, retirés compris : sert à retrouver un nom depuis l'historique, les records et les séances. */
export const ALL_LIFTS: Lift[] = LIFTS.map((l) => ({ ...l, name: RENAMED[l.id] ?? l.name }));
// LIFTS (listes, recherche, suggestions) ne garde que les exercices courants, sous leur nom précisé.
for (let i = LIFTS.length - 1; i >= 0; i--) {
  const l = LIFTS[i];
  if (RETIRED.has(l.id)) LIFTS.splice(i, 1);
  else if (RENAMED[l.id]) LIFTS[i] = { ...l, name: RENAMED[l.id] };
}

export const info = (id: string): LiftInfo => LIFT_INFO[id] ?? I('bench', '', '', 90, ['Mouvement contrôlé, amplitude complète.', 'Garde une marge d\'une ou deux répétitions sur les premières séries.']);
export const liftName = (id: string) => ALL_LIFTS.find((l) => l.id === id)?.name ?? id;
export const liftGroup = (id: string): Group | undefined => ALL_LIFTS.find((l) => l.id === id)?.group;

const flat = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').trim();
/** Recherche d'exercices par nom ou synonyme (pec fly, butterfly, lat pulldown...), sans accents, tous les mots du texte tapé. */
export function matchesLift(l: { id: string; name: string }, q: string): boolean {
  const w = flat(q).split(/\s+/).filter(Boolean);
  if (!w.length) return true;
  const hay = flat([l.name, ...(SYNONYMS[l.id] ?? [])].join(' '));
  return w.every((x) => hay.includes(x));
}

/** Illustration et couleur représentatives de chaque groupe musculaire. */
export const GROUP_LOOK: Record<Group, { pose: Pose; color: string }> = {
  Pectoraux: { pose: 'bench', color: '#C9B8FF' }, Dos: { pose: 'pullup', color: '#BCD9F5' }, 'Épaules': { pose: 'ohp', color: '#E9B872' },
  Biceps: { pose: 'curl', color: '#E8A1C4' }, Triceps: { pose: 'triext', color: '#F08A6C' }, Jambes: { pose: 'squat', color: '#8FD9B6' }, Abdos: { pose: 'plank', color: '#818CF8' },
};

// ───── Exercices créés par l'utilisateur (complétés par Olos), gardés sur le téléphone ─────
import { useSyncExternalStore } from 'react';
import { GROUPS } from './exercises';
import { localRepo, reloadListeners } from '../db';
export const POSES: Pose[] = ['bench', 'incline', 'dips', 'fly', 'pushup', 'deadlift', 'pullup', 'row', 'latpull', 'cablerow', 'ohp', 'lateral', 'facepull', 'shrug', 'curl', 'triext', 'skull', 'overhead', 'squat', 'legpress', 'lunge', 'legext', 'legcurl', 'calf', 'hipthrust', 'crunch', 'plank', 'legraise', 'abwheel'];
export interface CustomLift { id: string; name: string; group: Group; info: LiftInfo }
let custom: CustomLift[] = [];
let ver = 0;
const subs = new Set<() => void>();
const apply = (c: CustomLift) => {
  if (!LIFTS.some((l) => l.id === c.id)) LIFTS.push({ id: c.id, name: c.name, group: c.group });
  LIFT_INFO[c.id] = c.info;
};
const loadCustom = () => { localRepo.load<CustomLift[]>('custom-lifts', []).then((l) => { if (l.length) { custom = l; custom.forEach(apply); ver++; subs.forEach((f) => f()); } }).catch(() => {}); };
loadCustom(); reloadListeners.push(loadCustom);
export const useCustomLifts = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => ver);
export const isCustom = (id: string) => id.startsWith('perso-');
export function addCustomLift(c: Omit<CustomLift, 'id'>): string {
  const id = 'perso-' + Date.now().toString(36);
  const x = { ...c, id }; custom = [...custom, x]; apply(x); ver++;
  localRepo.save('custom-lifts', custom).catch(() => {});
  subs.forEach((f) => f());
  return id;
}
/** Valeurs sûres si l'IA répond mal ou si aucune clé API n'est configurée. */
export function sanitizeCustom(raw: any, name: string, fallbackGroup: Group): Omit<CustomLift, 'id'> {
  const group: Group = GROUPS.includes(raw?.group) ? raw.group : fallbackGroup;
  const pose: Pose = POSES.includes(raw?.pose) ? raw.pose : GROUP_LOOK[group].pose;
  const tips = Array.isArray(raw?.tips) ? raw.tips.filter((t: any) => typeof t === 'string' && t.trim()).slice(0, 5) : [];
  return {
    name: (typeof raw?.name === 'string' && raw.name.trim()) || name, group,
    info: { pose, muscles: String(raw?.muscles ?? group), gear: String(raw?.gear ?? 'Libre'), rest: Math.max(30, Math.min(300, Number(raw?.rest) || 90)), tips: tips.length ? tips : ['Mouvement contrôlé, amplitude complète.', 'Garde une marge d\'une ou deux répétitions sur les premières séries.'] },
  };
}
