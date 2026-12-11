# Widgets écran d'accueil (à finaliser côté natif)

État : l'application publie déjà un instantané des données du jour (`src/widgets/snapshot.ts`, clé `widget_snapshot`).
Il reste la couche native, qui exige un build de développement (hors Expo Go) :

- **iOS** : WidgetKit (SwiftUI) via `@bacons/apple-targets` (target widget + App Group `group.com.holmos.app`). L'instantané doit être écrit dans le `UserDefaults(suiteName:)` de l'App Group (module natif minimal ou `expo-shared-preferences`-like) puis `WidgetCenter.reloadAllTimelines()`.
- **Android** : `react-native-android-widget` (widget React Native, plugin Expo) lisant l'instantané via SharedPreferences.
- Alternative : passer à Expo SDK 55 et utiliser `expo-widgets` (non disponible pour SDK 54).

Widgets prévus : anneau kcal restantes (petit), kcal + 3 macros (moyen), avec la couleur d'humeur d'Olos.
