# Widgets d'écran d'accueil et Santé Connect (Android)

Cinq widgets, via `react-native-android-widget` (plugin Expo dans app.json, code dans `src/widgets/androidWidgets.tsx`) :
Poids (courbe de tendance + IMC), Aujourd'hui (calories, macros, eau), Photo, Séance, Raccourcis.
Les données viennent de l'instantané `widget_snapshot` (AsyncStorage), publié par `src/widgets/snapshot.ts` à chaque changement ; le gestionnaire
est enregistré dans `index.js` (fonctionne app fermée). Les clics ouvrent l'app par liens profonds `holmos://photo|ajouter|scan|dictee|seance|progres|accueil`
(voir `LINKING` dans App.tsx ; `seance` passe par l'écran `RaccourciSeance`).

Santé Connect : `src/services/health.ts` (lecture pas, sommeil, poids ; écriture repas et séances, identifiants stables donc sans doublon),
`src/services/useHealthSync.tsx` (synchro automatique + carte dans le Profil). Tout est protégé : un ancien APK sans module natif continue de fonctionner.

iOS : non fait (WidgetKit et HealthKit demandent un build Apple).
