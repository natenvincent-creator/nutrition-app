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

Non comparés à une source un par un : les variantes de priorité 2 et 3. Elles reprennent un geste déjà vérifié avec un autre matériel, une autre prise ou un autre angle. À montrer en premier au coach : soulevé de terre trap bar, pendulum, hack squat inversé, nordic curl, glute ham raise, pull-over machine, rotation du buste, pompes pike, landmine.
