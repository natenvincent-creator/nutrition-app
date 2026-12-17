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
};

export const info = (id: string): LiftInfo => LIFT_INFO[id] ?? I('bench', '', '', 90, ['Mouvement contrôlé, amplitude complète.', 'Garde une marge d\'une ou deux répétitions sur les premières séries.']);
export const liftName = (id: string) => LIFTS.find((l) => l.id === id)?.name ?? id;
export const liftGroup = (id: string): Group | undefined => LIFTS.find((l) => l.id === id)?.group;

/** Illustration et couleur représentatives de chaque groupe musculaire. */
export const GROUP_LOOK: Record<Group, { pose: Pose; color: string }> = {
  Pectoraux: { pose: 'bench', color: '#A78BFA' }, Dos: { pose: 'pullup', color: '#22D3EE' }, 'Épaules': { pose: 'ohp', color: '#FBBF24' },
  Biceps: { pose: 'curl', color: '#F472B6' }, Triceps: { pose: 'triext', color: '#FB7185' }, Jambes: { pose: 'squat', color: '#34D399' }, Abdos: { pose: 'plank', color: '#818CF8' },
};

// ───── Exercices créés par l'utilisateur (complétés par Olos), gardés sur le téléphone ─────
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { GROUPS } from './exercises';
export const POSES: Pose[] = ['bench', 'incline', 'dips', 'fly', 'pushup', 'deadlift', 'pullup', 'row', 'latpull', 'cablerow', 'ohp', 'lateral', 'facepull', 'shrug', 'curl', 'triext', 'skull', 'overhead', 'squat', 'legpress', 'lunge', 'legext', 'legcurl', 'calf', 'hipthrust', 'crunch', 'plank', 'legraise', 'abwheel'];
export interface CustomLift { id: string; name: string; group: Group; info: LiftInfo }
let custom: CustomLift[] = [];
let ver = 0;
const subs = new Set<() => void>();
const apply = (c: CustomLift) => {
  if (!LIFTS.some((l) => l.id === c.id)) LIFTS.push({ id: c.id, name: c.name, group: c.group });
  LIFT_INFO[c.id] = c.info;
};
AsyncStorage.getItem('custom-lifts').then((s) => { if (s) { custom = JSON.parse(s); custom.forEach(apply); ver++; subs.forEach((f) => f()); } }).catch(() => {});
export const useCustomLifts = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => ver);
export const isCustom = (id: string) => id.startsWith('perso-');
export function addCustomLift(c: Omit<CustomLift, 'id'>): string {
  const id = 'perso-' + Date.now().toString(36);
  const x = { ...c, id }; custom = [...custom, x]; apply(x); ver++;
  AsyncStorage.setItem('custom-lifts', JSON.stringify(custom)).catch(() => {});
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
