# Build Android (EAS development build)

1. `npm install -g eas-cli` puis `eas login` (compte gratuit expo.dev).
2. Dans le dossier du projet : `eas init` puis `eas build --profile development --platform android`.
3. À la fin, EAS donne un lien/QR vers l'APK : l'installer sur le téléphone.
4. Ensuite : `npx expo start --dev-client` ; le JS se recharge en direct.

Rebuild nécessaire uniquement quand un module natif est ajouté (Health Connect, widgets, SDK musique).
Health Connect n'est pas encore inclus : à ajouter avec le code V1.3 (puis rebuild).
