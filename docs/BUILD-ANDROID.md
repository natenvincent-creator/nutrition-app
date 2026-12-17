# App Android autonome + mises à jour automatiques

- **APK autonome** (profil `preview`) : le JavaScript est dans l'app, aucun PC ni wifi nécessaire.
- **EAS Update** : à chaque push sur `main`, GitHub Actions publie la nouvelle version (canal `preview`) ;
  l'app la charge toute seule à l'ouverture suivante (si connexion), sinon garde la dernière version.
- `runtimeVersion` = version de l'app (`app.json`) : une mise à jour JS ne touche que les APK de même version.
  Ajouter un module natif (Health Connect, widgets, SDK musique) = monter `version` + nouveau build.

Réglages à faire une fois :
1. Secret GitHub `EXPO_TOKEN` (jeton créé sur expo.dev > Settings > Access tokens).
2. `extra.eas.projectId` et `updates.url` dans `app.json` (id du projet expo.dev).
3. Lancer le workflow « Nouvelle app Android » (Actions > Run workflow), installer l'APK depuis le lien expo.dev.

Build local de dev (ancien mode) : `eas build --profile development --platform android`, puis `npx expo start --dev-client`.
