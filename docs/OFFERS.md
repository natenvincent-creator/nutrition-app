# Offres compléments

L'app lit `${SUPABASE_URL}/storage/v1/object/public/offers/offers.json` (bucket public `offers`), au plus toutes les 6 h.
Format : `{ "updatedAt": "2026-12-18T08:00:00Z", "offers": [{ "id", "supplement": "creatine|whey|vitd|omega3|magnesium|casein", "brand", "product", "url", "price", "unit", "oldPrice", "promo", "checkedAt" }] }`.
`url` = lien affilié de la marque (à obtenir via le programme d'affiliation de chaque marque : Nutrimuscle, MyProtein, Prozis…).
Tant que le flux est absent, l'app affiche les marques sans prix (`SEED_OFFERS` dans `src/data/supplements.ts`) : aucun prix n'est inventé.
Pour des prix frais, une tâche planifiée (Supabase cron) doit réécrire ce fichier chaque jour à partir des flux produits affiliés des marques.
