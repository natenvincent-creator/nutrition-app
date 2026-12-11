# Stubs / roadmap (structure prête)
- Sauvegarde cloud : implémenter `Repository` avec Supabase (auth + tables miroir des modèles), activer via `Settings.cloudBackup`.
- Notifications intelligentes : expo-notifications, déclenchées seulement si repas oublié / retard calories (Settings.notifications).
- Widgets écran d'accueil : nécessite un build natif (expo-dev-client) — pas possible dans Expo Go.
- Chaînes de restauration : table `Food` avec `source: 'chain'` (à ajouter) importée d'une base dédiée.
- Bilans hebdo / récap journalier : calculés depuis meals + weighIns + sessions.
