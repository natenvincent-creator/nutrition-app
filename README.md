# NutriBulk — squelette V1 (Expo / React Native, TypeScript, français)

## Lancer
```
cd /mnt/project-files/app   # (ou copier le dossier sur ton PC)
npm install
npx expo start              # scanner le QR avec Expo Go (iOS/Android)
npm run typecheck
```

## Contenu
- `src/lib/nutrition.ts` : BMR (Mifflin-St Jeor), TDEE, surplus (+0,5 kg/sem), cibles macros (~3 200 kcal, ~150 g P), MET, micronutriments, 1RM estimé.
- `src/db.ts` : interface `Repository` (stockage local AsyncStorage) — remplaçable par SQLite / cloud sans toucher aux écrans.
- `src/screens/` : Aujourd'hui (kcal, macros, micros), Journal, Ajouter (portions rapides + grammes), Cardio (MET), Carnet (séries/charges/progression), Profil.
- `src/services/vision.ts` : STUB analyse photo (API Claude vision, clé perso). `openFoodFacts.ts` : recherche par code-barres.

## À faire ensuite (cf. nutrition/features-recherche.md)
Scanner caméra, import Ciqual/OFF, photo -> Claude, saisie vocale des séances, TDEE adaptatif, correction en 2 touches.
