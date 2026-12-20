# Mode hors-ligne

Principe : Holmos est local d'abord. Repas, séances, pesées, Ciqual (3 341 aliments embarqués) et aliments déjà vus fonctionnent sans réseau.

- `src/services/net.ts` : état réseau par sondage (sans module natif, donc livrable en mise à jour OTA). `fetchT` ajoute un délai maximal et convertit les échecs en `OfflineError`.
- `src/services/queue.ts` : file persistée (photo de repas, estimation d'aliment par Olos), rejouée au retour du réseau. Le repas est ajouté à la date et au créneau de la prise de vue ; si la confiance est faible, il apparaît en « repas à vérifier ».
- `src/services/cloud.ts` : les clés modifiées hors-ligne sont mémorisées sur disque (`__sync_dirty`) puis envoyées au retour du réseau. Une clé modifiée localement et non envoyée n'est jamais écrasée par le cloud (dernier écrit gagne, par clé).
- `src/NetStatus.tsx` : pastille discrète (point orange, texte 5 s, « Synchronisé » au retour, « N repas à vérifier »).
- Non mis en file : discussion avec Olos, séance Olos, menu de restaurant, fiche d'exercice IA (message clair « Olos a besoin du réseau »).
- Limite connue : deux appareils modifiés hors-ligne → le dernier envoi gagne par clé (pas de fusion fine).
