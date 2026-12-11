# Spécification produit : décisions de Nathan

Holmos : application mobile (Expo / React Native, TypeScript), iOS + Android, en français uniquement. Usage personnel d'abord, architecture prête pour la publication (comptes, synchronisation). Objectif : prise de masse (18 ans, 73 kg, 184 cm, cible 85 kg, +0,5 kg/semaine ajustable).

## Fondations
- Cibles de départ : ~3 200 kcal/j, ~150 g protéines, ~85 g lipides, ~400 g glucides. Calculs : Mifflin-St Jeor, TDEE hors sport + calories des séances (MET), surplus ~+400 à 550 kcal.
- Stockage local derrière une interface `Repository` ; sauvegarde cloud automatique (Supabase) prévue.
- Micronutriments suivis dès la V1.
- Bases : Ciqual, Open Food Facts (code-barres), chaînes de restauration / fast-food.

## Saisie des repas
- Bouton central de la barre du bas : ouvre directement l'appareil photo ; autres saisies à côté (code-barres, recherche, voix).
- Analyse photo (Claude vision, clé de Nathan) : ajout direct si l'IA est confiante, sinon écran de validation. Chaque aliment a un curseur de grammes dont le pas est proportionnel à la portion (200 g → 10 g, 50 g → 2 g).
- Saisie rapide par portions par défaut, correction en 2 touches, grammes accessibles.
- Recettes complètes (ingrédients, portions) et repas favoris.
- Journée en repas personnalisables (créneaux créés par l'utilisateur, ex. pré/post-training).
- Journal : gestes rapides (glisser pour supprimer, dupliquer hier, appui long pour modifier).

## Sport
- Carnet complet : exercices, séries, charges, progression + calories.
- Mode séance guidé : aides, minuteurs de repos intelligents, contrôle de l'appli musique dans l'écran d'exercice.
- Saisie rapide mais précise après séance.
- Programmes créés par l'utilisateur ; l'IA peut proposer, très discrètement, jamais insistante.
- Description de séance aussi par questions guidées ou voix.

## Suivi et progression
- Pesée hebdo avec graphique et courbe de tendance, stats riches.
- Objectif calorique adaptatif proposé chaque semaine, validé par l'utilisateur.
- Mensurations et photos corps privées (verrou Face ID uniquement sur les photos corps).
- Hydratation avec objectif ; compléments (whey, créatine) avec suivi et rappels.
- Bilans hebdo détaillés, récap journalier, séries et badges.
- Objectif atteint : célébration puis nouvel objectif proposé (plus ambitieux ou reconduire).
- Notifications intelligentes : seulement si repas oublié ou retard de calories. Widgets écran d'accueil en V1 (build natif requis, hors Expo Go).

## Design
- Thème sombre premium, violet, surfaces en verre dépoli, typographie géométrique (Inter / Satoshi), icônes au trait fin avec lueur violette, pas d'emojis.
- Animations riches et fluides (Reanimated + Skia) : anneaux façon LED, chiffres qui défilent, transitions ressort. Haptique subtile (tap, curseur, objectif atteint).
- Accueil : grand anneau calories + 3 anneaux macros. Graphiques : courbe pour le poids, barres pour calories/macros.
- Barre du bas, 5 onglets : Accueil, Journal, [Caméra centrale], Sport, Progrès ; profil en haut. Onboarding guidé de 5-6 écrans animés.

## Orbe LED (coach IA)
- Orbe d'énergie lumineuse originale, vivante, qui flotte, se cache dans les coins et réagit aux touches. Composant global, performant, économe en batterie ; simple lueur discrète sur les écrans de saisie.
- Énergie constante dans le temps ; elle alimente anneaux et graphes, intensité proportionnelle à l'avancement de l'objectif (30 % faible, 100 % plein).
- En retard : violet → orange → rouge, elle « s'énerve » un peu pour remotiver. Ton humoristique mais pro ; conseils du jour pour compléter les macros (pas de plan hebdo, pas de liste de courses). Rappels et messages sortent d'elle, dans une bulle près d'elle.
- Sons doux et cristallins (esprit Ori, création originale).
- Analyse photo : elle balaie l'image d'un faisceau et entoure chaque aliment ; après validation, le repas se transforme en particules qu'elle absorbe, puis les anneaux se remplissent.
- Section Sport : elle porte un petit bandana de coach.

## Nommage
- L'appli s'appelle **Holmos**. L'orbe (coach IA) s'appelle **Olos**.

## Animation d'ouverture
- « HOLMOS » apparaît en grand ; de petits faisceaux de lumière arrivent peu à peu de tous les côtés et se concentrent.
- Le H et le M disparaissent, il reste « OLOS » qui s'illumine et prend vie : il devient l'orbe.
- Petits jets et transitions, puis l'orbe illumine tout l'écran et on arrive sur l'accueil. Le tout assez rapide.
