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
