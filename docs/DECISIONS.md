# Décisions techniques (construction autonome V1)

- **Photo IA** : Claude vision (modèle `claude-sonnet-5-5`, moins coûteux) ne renvoie que aliments + grammes + boîtes. Les valeurs nutritionnelles viennent de la base locale (type Ciqual, 60 aliments) puis Open Food Facts ; un aliment introuvable n'est jamais inventé (marqué « ignoré », ajout manuel). Auto-ajout si tous les aliments sont résolus et confiance min ≥ 0,8.
- **Base Ciqual** : seule une base locale réduite est embarquée (valeurs de référence arrondies). Import complet Ciqual à prévoir (fichier officiel, à convertir en JSON).
- **Chaînes de restauration** : valeurs par portion approximatives (enseignes), à vérifier avant usage précis.
- **Clé API Claude** : saisie dans Profil/onboarding, stockée dans `expo-secure-store`. Appel direct depuis l'appli (usage personnel). Pour une publication, passer par un proxy serveur.
- **Musique** : le contrôle direct de Spotify/Apple Musique n'est pas possible sans module natif ; l'écran de séance ouvre l'appli musique par lien profond.
- **Dictée vocale** : non implémentée (nécessite un module natif de reconnaissance) ; le micro du clavier fait l'affaire pour l'instant.
- **Notifications intelligentes** : planifiées en local et recalculées à chaque modification (repas oublié / retard de calories seulement si la condition n'est pas remplie à ce moment). Sans tâche de fond, elles ne se recalculent que quand l'appli s'ouvre.
- **Objectif adaptatif** : `kcalAdjust` ajouté au profil ; proposition = cible + (rythme visé − rythme de tendance) × 7700 / 7, validée par l'utilisateur.
- **Cloud** : Supabase, table `kv` (une ligne par clé de données, dernier écrit gagne), RLS par utilisateur ; config saisie dans Profil, rien en dur. Voir `docs/supabase.sql`.
- **Widgets** : instantané de données prêt ; couche native à faire (voir `docs/WIDGETS.md`).
- **Typographie** : Inter (Satoshi non distribuée librement via npm).
- **Sons** : générés par `scripts/gen-sounds.js` (synthèse de cloches de verre, originaux).
- **Polices/éléments non vérifiés sur téléphone** : tout est typé et le bundle Android compile, mais rien n'a été exécuté sur appareil dans cette session.
- **Ciqual complet** : `node scripts/import-ciqual.js Table_Ciqual.xlsx` (fichier ANSES, licence Etalab 2.0) génère `src/data/ciqual.json`, lu automatiquement (recherche, photo, recettes). Fichier vide tant que l'import n'est pas lancé. Attribution : `CIQUAL_ATTRIBUTION` dans `src/data/ciqual.ts` (à afficher dans Profil).
- **Dictée** : reconnaissance native via `expo-speech-recognition` (build de dev uniquement) ; sous Expo Go, repli sur le micro du clavier. L'IA structure ensuite le texte (repas ou séance), valeurs nutritionnelles toujours issues des bases.
- **Aperçu web** : `npx expo start --web` (CanvasKit wasm dans `public/`, secrets via repli navigateur). Sert aux tests visuels ; l'appli cible reste mobile.
- **Tests** : `npm test` (vitest) couvre BMR/TDEE/macros, MET, pas du curseur, tendance, saisie rapide, recherche floue.
- **Open Food Facts** : injoignable depuis l'environnement de build, donc aucun enrichissement de la base locale (pas de valeurs non sourcées).

## Saisie manuelle en portions naturelles (2026-12-11)
- `src/lib/portions.ts` : unités du quotidien (tranche, œuf, bol…) avec poids moyens, questions de précision (type de pain, taille des œufs…). Ajouter un aliment courant = une entrée dans `QUICK`.
- Écran `Portion` (`QuickPortion.tsx`) : questions, compteur − / +, kcal en direct, « Préciser en grammes » en option.
- `PortionStepper` partagé : sert aussi à corriger les portions après analyse photo (le curseur de grammes reste accessible).

## Direction artistique, tour 2 (2026-12-11)
- **Olos** (`src/orb/OlosArt.tsx`) : dessin validé par Nathan (matière organique qui ondule, flamme en 3 couches, lumière plasma intérieure, yeux blancs sans bouche, bandana en mode coach). Maquettes : canvas « Olos, 5 propositions de design » (version « épuré et lumineux »).
- **Position** : fixé en bas à gauche (`useOlosAnchor`), non déplaçable ; toucher = il parle.
- **Énergie** : `energy` dans `OrbContext`, incrémenté à chaque changement d'écran. `EnergyFX` (vague de lumière), `useReveal` (cartes, tuiles, jauges) et `Ring` (anneaux redessinés) réagissent, en < 1 s.
- **Intro** : remplacée le 2026-12-24, voir « La descente dans la jungle » en bas de page.
- **Onboarding** : 9 étapes ; réponses dans `profile.about` (prénom, corpulence, sports, niveau, habitudes). `sportNudge` : une relance par jour sur un sport déclaré si aucune activité n'est enregistrée.
- **Aperçu web** : les canvases Skia doivent être enveloppés dans une `View pointerEvents="none"` (sinon ils bloquent les touches sur le web).

## Direction artistique, tour 3 : Source et Racines (2026-12-11)
- Tout vient d'Olos. À chaque changement d'onglet : éclat (onde de lumière + rayons brefs), filets de fluide (gouttes fusionnées) vers chaque élément, qui se remplit à l'arrivée.
- Source : le fluide d'Olos remplit l'arrière-plan jusqu'au niveau des calories du jour (src/orb/SourcePool.tsx), immobile une fois posé.
- Racines : une sève monte d'Olos et pousse une branche vers chaque carte (FluxRail dans src/flux.tsx) sur l'accueil, le journal et le sport ; discrète après l'envoi.
- Calme : une fois la lumière envoyée, plus aucune animation continue (demande de Nathan). Seul Olos reste vivant.
- Olos se déplace pour expliquer un élément (hint/fkey des cartes) ou de lui-même de temps en temps, puis revient en bas à gauche. Jamais déplaçable par l'utilisateur.

## Intro « La descente dans la jungle » (2026-12-24)
- Dessin : `src/orb/intro/Stage.tsx` déplace des images fixes (vues natives, transformations et opacité seulement) ; `film.ts` garde les instants et le petit canevas Skia où Olos naît. Images : `node scripts/intro/render.mjs`, à relancer quand `scripts/intro/art.js` change ; il dessine aussi la serre et la jungle de l'accueil, pour que l'intro se termine exactement dessus.
- Un canevas Skia plein écran redessiné à chaque image saccadait beaucoup sur le téléphone de Nathan (première version, PR 142) : ne pas y revenir.
- Mesure sur téléphone : Outils développeur > Fluidité de l'intro. Si les premières images durent plus de 45 ms en moyenne, l'intro s'écourte d'elle-même.
- Fluidité : l'intro attend que l'accueil soit construit, l'accueil reste caché derrière elle, et la préparation des autres onglets attend sa fin (`src/orb/intro/gate.ts`). Ne rien lancer de lourd avant `afterIntro`.

## Olos vivant (2026-12-25)
- Demande de Nathan : Olos s'occupe quand on ne touche plus l'écran, puis vient voir si on est là ; il taquine après une douceur au lieu de rappeler à l'ordre. Prototypes validés avant le code.
- `src/vie` : `moteur.ts` (ressorts, sans dépendance à l'app), `scenes.ts` (mises en scène), `peinture.ts` (Skia), `VieHost.tsx` (quand et où). Le canevas n'existe que pendant une scène.
- Rythme : un jeu après 20 s sans toucher, la veille après 2 min et une fois par heure au plus. Jamais pendant une séance, une recette en cours, une saisie ou l'intro. Réglage dans Préférences, coupé avec les animations allégées.
- Canevas : bande du bas à pleine finesse pour les jeux, plein écran à demi-finesse agrandi pour la veille (un plein écran à pleine finesse saccade, voir l'intro). Mesure : Outils développeur > Fluidité des scènes d'Olos.
- L'écran est retenu allumé seulement jusqu'à ce qu'Olos s'endorme, et seulement si une veille est attendue.
- La phrase dans la buée est tracée par `src/vie/doigt.ts` (gestes, pas de police, demande de Nathan) : ajouter une lettre à `LETTRES` avant de changer `QUESTION`.
- `src/lib/gourmand.ts` : jamais un reproche ni un chiffre. Après une douceur, le message de calories dépassées se tait un moment.
- Relais entre repos et scène : deux dessins (`OlosArt` et `src/vie/peinture.ts`) qui se superposent dans la même pose, grâce à la même heure (`horloge`) et à `Vie.repos`, puis un fondu (`src/vie/relais.ts`). Changer une forme, une couleur ou un mouvement de l'un oblige à changer l'autre, sinon la coupure revient.
- Moments (`src/vie/moments.ts` pour la mise en scène, `src/lib/olosMoments.ts` pour le choix) : une grande scène par jour et deux petites au plus, chacune avec une raison réelle dans les données, jamais pendant une séance. Aucun appel à l'IA, y compris pour le mot de la semaine. Ce qui a été joué est gardé dans `olosMoments` (AsyncStorage).
- Ses questions (rituel du soir, séance d'hier) partagent `settings.askedOn` avec la carte de l'accueil : une question par jour en tout. Après trois soirs sans réponse, le rituel ne revient qu'une fois par semaine. « Trop dure » empêche la hausse de charge ou enlève 2,5 kg (`src/lib/feel.ts`).
- Les accessoires (`src/vie/accessoires.ts`) n'existent que pendant une scène : rien ne s'ajoute au dessin d'Olos au repos.
- Au repos (`src/orb/vivant.ts`) : une seule horloge par Olos (30 images par seconde, 20 en mode économe), dont tout se déduit. Ne pas revenir à `withRepeat` pour lui : après une pause, une boucle repart de la valeur où elle s'est arrêtée, sa course rétrécit à chaque fois et il finit figé.
- Déplacements : Olos vole d'une place à l'autre (coin, perchoir d'une page). C'est toujours le dessin du coin qui voyage (`useVoyage` dans Orb.tsx, transformations pures) ; celui de la page n'apparaît qu'une fois posé (`useLanded`). Même taille partout, centré sur son socle.
