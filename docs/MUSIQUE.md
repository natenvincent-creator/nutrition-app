# Musique dans la séance

Aujourd'hui : l'utilisateur choisit son service ; un bouton ouvre l'appli (lien profond).

Pour jumeler vraiment les comptes et piloter lecture / pause / titre suivant depuis l'écran de séance (build de développement requis) :
- **Spotify** : SDK App Remote (iOS/Android), inscription d'une appli sur developer.spotify.com, compte Premium requis pour la lecture. Module natif Expo à écrire.
- **Apple Music** : MusicKit (clé développeur Apple, 99 $/an) ; iOS seulement.
- **YouTube Music** : pas d'API officielle de lecture ; seulement lien profond.
Le jumelage (OAuth) se ferait via `expo-auth-session`.
