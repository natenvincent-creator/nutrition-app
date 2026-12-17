# Musique dans la séance

Module natif local `modules/holmos-media` (Android) :
- lit le morceau en cours de n'importe quel lecteur (YouTube Music, Spotify, Deezer…) : titre, artiste, pochette, lecture en cours ;
- commandes lecture / pause / suivant / précédent (via la session média du lecteur, sinon via les touches média du système).

Le titre demande l'« accès aux notifications » (réglage Android, une seule fois) : le bouton de la barre musique y mène.
Le module n'existe que dans les APK construits après son ajout ; les anciennes versions gardent le bouton « Ouvrir » (liens https qui ouvrent l'appli installée).
iOS : pas de lecture des autres applis possible (restriction Apple) ; seul Apple Music serait pilotable via MusicKit.
