# Points contrôlés par exercice (ctrl.py les mesure sur le squelette dessiné)
Communs : main sur la prise (écart 0), coude à 172-174° bras tendus, matériel jamais dans le corps (dist), pieds à plat, coudes sans à-coup, effort 1 s / tenue 0,5 s / retour 2 s.
- Curl haltères : coude déplacé de 1,7 cm, 174° en bas et 44° en haut, supination finie avant l'horizontale, prise à 140,6 cm pour une épaule à 142,2 cm.
- Développé couché : barre à 0,3 cm du bas des pectoraux, avant-bras à 2° de la verticale en bas, bras à 66° du buste, prise 1,8 x épaules, courbe en J finissant à l'aplomb de l'épaule, supports 9 cm sous la barre bras tendus.
- Tirage vertical : câble vertical, barre à 3,4 cm du haut de la poitrine, passe à 5,6 cm du visage au plus près, buste de 8 à 15°, épaules abaissées dans la première moitié, charge qui monte d'autant que la barre descend.
Sources : ACE (curl), Stronger by Science et PubMed 38974522 (développé couché), NASM (tirage).

## Lot 1 (17 exercices, homme), 2026-12-25
Mesures : `python3 ctrl1.py [exercice]` (coude, genou, écart main/prise, acier dans le corps, pieds sous le sol). Écart main/prise nul, aucun matériel dans le corps sur les 17.
Sources : NSCA (soulevé de terre roumain : barre jusque sous les genoux, genoux à peine fléchis et fixes) ; cours CSCS achievable.me parties 2 et 5 (développés, écarté à angle de coude fixe, tirage horizontal buste droit, curls, élévations latérales bras parallèles au sol, triceps poulie prise 15 à 30 cm).
Relus ensuite et corrigés : squat, rowing barre, développé épaules assis et pompes (fiches ACE), soulevé de terre et leg extension (cours CSCS parties 2 à 5).
Ajouter un exercice : fonction dans lot1.py + CAM, ACT1, CEN, puis OFF dans vid3.py (flèche).

## Lots 2 à 6 (181 exercices, homme), 2026-12-25
Mesures : ctrl1.py sur chaque geste (31 poses) puis relecture d'une planche départ / contraction de chacun.
Sources relues : NASM (face pull), Breaking Muscle (hip thrust, hack squat), CSCS partie 5 (développés épaules, élévations, extensions triceps), UWO (presse, leg curls, mollets), ACE (crunch, bûcheron à la poulie).
Relecture du 2026-12-25 (planches départ / contraction des 201) : les 51 exercices de priorité 1 sont tous comparés à une source.
- ACE : tractions, rowing haltère un bras, shrugs, gainage, squat bulgare, goblet squat (hanches sous les genoux).
- CSCS partie 2 : curls, mollets debout et assis, développés, écarté ; partie 5 : presse épaules, barre au front (bras verticaux), triceps poulie.
- NASM : écarté poulie vis-à-vis (poulies à hauteur d'épaule), développé prise serrée.
- StrengthLog : presse pectorale machine, dips (épaule sous le coude : 155 contre 157 cm), oiseau haltères et machine, fentes (pas en avant puis retour), crunch poulie, relevés de jambes et de genoux, curl poulie, extension corde.
Corrigés : écarté poulie vis-à-vis (était identique à la poulie haute), fentes haltères (vrai pas en avant), fentes marchées (la jambe arrière passe devant), curl araignée (haltères et non barre), mollets unilatéral et rotations russes (poids du corps, sans charge), curl concentré et flexions latérales (main libre qui flottait).
Gestes voisins par nature : pull-over poulie / tirage bras tendus, tirage vertical / prise large, extension triceps barre / barre V / prise inversée (seule la prise change).

## Relecture des 200 exercices, 2026-12-25 (mouvement entier, 5 poses par exercice)
Chaque exercice est comparé à une description écrite : fiches free-exercise-db (domaine public) ou RepDB (lues pour contrôle, rien de copié), et les sources ci-dessus pour la priorité 1. Position, prise, matériel, amplitude, trajectoire, muscle principal.
Sans fiche équivalente trouvée, jugés sur le principe du geste : pull-over machine, pendulum, belt squat, hack squat inversé, kickback fessiers machine, rotation du buste machine, abduction à la poulie, mountain climbers, gainage touches d'épaules.
Gestes corrigés : élévation frontale poulie (dos à la poulie, sinon le câble aide au départ), fentes barre (vrai pas en avant), développé landmine (coudes 160° en haut au lieu de 117°), pompes pike (tête près du sol, coudes 80° au lieu de 97°), dips triceps et dips triceps lestés (coudes 89° en bas au lieu de 54°), trap bar (hanches plus hautes, genoux 82° au lieu de 71°), kickback (départ coudes 92° au lieu de 109°).
Muscle ou angle de vue corrigés : dips assistés, pull-over haltère, floor press, élévations en Y, rack pull, fentes latérales, hack squat inversé, kettlebell swing, marche du fermier (muscles allumés accordés à exercices.json) ; dips machine assise et dips lestés (vus de côté pour voir les triceps).
Jamais relu par un coach. À lui montrer en premier : soulevé de terre trap bar, pendulum, hack squat inversé, nordic curl, glute ham raise, pull-over machine, rotation du buste, pompes pike, landmine.

## Rotation des avant-bras et pouce (2026-12-25)

Signalé par Nathan : au curl haltères, la paume tournait vers l'extérieur mais l'haltère vers l'intérieur. Corrigé sur curl-db (homme et femme) et incline-curl.

- `python3 rota.py [exercice]` : la paume reste perpendiculaire à la poignée (perp proche de 0), le pouce est du bon côté du poing, et l'angle de rotation de l'avant-bras avance sans saut (supination +90, neutre 0, pronation -90).
- Restent signalés sans effet à l'image (main cachée ou derrière la tête) : front-squat, side-plank, bicycle.
- `python3 mains.py sortie.jpg exercices` : planche des mains agrandies, à relire à l'œil.
- Le pouce était du mauvais côté sur 113 exercices, surtout en prise paume vers le bas. Règle dans `body.py`. lat-uni : paume remise face à la poignée.

## Femme, 200 exercices, 2026-12-25
Mêmes gestes que l'homme, avec son corps (SEXE=f). Mesures : `SEXE=f python3 ctrl1.py` sur chaque geste, comparées à celles de l'homme, et `hairf.py` pour les cheveux contre le matériel. Prises resserrées de 2,4 cm (épaules plus étroites), bras un peu plus écartés du corps (hanches plus larges), chignon quand la queue de cheval traverserait un banc ou une barre, pectoraux visibles à travers la brassière. Relecture des planches départ / milieu / contraction (`pf.py`).
Restent de légers contacts : haltère contre la cuisse au kickback et à la flexion latérale (moins de 3,5 cm, comme l'homme), corde contre le chignon au crunch poulie.
