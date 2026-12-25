# Mannequins à la plume

Les corps, les gestes et le matériel sont entièrement décrits ici (aucun modèle tiers).

- `sdf.c` : rendu du corps. À compiler : `gcc -O3 -march=native -ffast-math -fopenmp sdf.c -lm -o sdf`
- `body.py` : squelette, muscles, mains calées sur la prise. `SEXE=f` pour le corps de femme.
- `exos.py`, `lot1.py` à `lot6.py` : un geste par exercice (`e` = 0 au départ, 1 à la contraction), caméra et muscles allumés.
- `plume.py`, `style.py` : dégradé de noir, lignes à la plume, violet sur les muscles qui travaillent.
- `python3 ctrl1.py <id>` : contrôle d'un geste (angles, écart main/matériel, matériel dans le corps, sol).
- `python3 make2.py 61 <id>[,<id>] app` : calcule les 31 poses (dossiers `fr/` et `fg/`).
- `python3 pl.py planche.jpg <ids> 0,30,60 <colonnes>` : planche à relire avant d'exporter.
- `python3 export_app.py <dépôt> <id de l'app>[:<id du geste>] …` : écrit `assets/plume/` et `src/sport/plumeMap.ts`.

Le film est un WebP animé décodé par Skia : `useVideo` de Skia n'est pas calé sur l'horloge sous Android et ne boucle pas.
