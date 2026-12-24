/**
 * Textes légaux de Holmos (affichés dans l'app, et publiés à l'identique sur le web pour Google Play).
 * Format : paragraphes séparés par une ligne vide ; une ligne qui commence par « ## » est un intertitre,
 * une ligne qui commence par « - » est un élément de liste.
 */

/** Adresse de contact affichée partout (support, données personnelles). À remplacer par l'adresse définitive. */
export const SUPPORT_EMAIL = 'holmos.app@gmail.com';
/** Adresse web publique des pages légales (vide tant qu'elles ne sont pas en ligne). */
export const LEGAL_WEB = 'https://natenvincent-creator.github.io/holmos-legal/';
export const LEGAL_DATE = '24 décembre 2026';

export type LegalId = 'privacy' | 'terms' | 'health' | 'sources' | 'delete';

export const LEGAL: Record<LegalId, { title: string; body: string }> = {
  privacy: {
    title: 'Politique de confidentialité',
    body: `Version du ${LEGAL_DATE}.

Holmos est une application de suivi de la nutrition et de l'entraînement. Cette page explique quelles données sont utilisées, pourquoi, et comment tu gardes la main dessus.

## Données que tu saisis
- Ton profil : sexe, âge, taille, poids, objectif de poids, niveau d'activité, rythme de prise, et les réponses du questionnaire de départ.
- Ton journal : repas et aliments, eau, compléments, pesées, mensurations, séances de sport, sommeil et forme du jour.
- Les photos de tes repas, si tu utilises l'analyse photo.
- Les photos de ton corps, si tu en ajoutes : elles restent uniquement sur ton téléphone et ne sont jamais envoyées.

## Données de compte
Si tu crées un compte : ton adresse e-mail, ton nom d'utilisateur et un mot de passe (chiffré, nous ne le voyons jamais). Le compte sert à sauvegarder tes données, à les retrouver sur un autre téléphone et à utiliser Olos et l'analyse photo.

## Données de santé
Certaines de ces données (poids, alimentation, activité, sommeil) sont des données de santé. Elles ne sont utilisées que pour faire fonctionner l'app pour toi : calcul de tes objectifs, suivi de tes progrès, conseils d'Olos. Elles ne sont jamais vendues, jamais utilisées pour de la publicité et jamais partagées avec des tiers à d'autres fins.

## Santé Connect (Android)
Si tu l'actives, Holmos lit tes pas, ta distance, tes séances, ton sommeil et ton poids, et écrit tes repas et tes séances. Ces données restent sur ton téléphone et dans ta sauvegarde Holmos. Tu peux couper l'accès à tout moment dans Santé Connect. L'utilisation des données de Santé Connect respecte la politique d'utilisation des données de Santé Connect, y compris ses exigences d'usage limité.

## Amis
La course entre amis est facultative et coupée au départ. Si tu la rejoins, seuls les amis que tu as acceptés voient ton prénom, ton objectif de séances et tes jours de séance des 45 derniers jours. Ils ne voient jamais ton poids, tes repas, tes photos, ton sommeil ni ton adresse e-mail. Tu peux retirer, bloquer ou signaler quelqu'un, ou quitter la course : ces données sont alors effacées de nos serveurs, sauf la liste des personnes que tu as bloquées et les signalements.

## Où vont tes données
- Sur ton téléphone : toutes tes données.
- Sauvegarde : si tu es connecté, tes données sont copiées chez notre hébergeur Supabase, protégées par ton compte.
- Intelligence artificielle : quand tu parles à Olos ou analyses une photo, ta question ou ta photo et les informations utiles (profil, objectifs, journal du jour) sont envoyées à Anthropic, qui fournit le modèle d'IA. Anthropic ne les utilise pas pour entraîner ses modèles. Ce traitement peut avoir lieu aux États-Unis, encadré par les clauses contractuelles types de la Commission européenne.
- Code-barres : le code scanné est envoyé à Open Food Facts pour trouver le produit. Rien d'autre n'est transmis.

## Combien de temps
Tes données sont gardées tant que ton compte existe. Si tu supprimes ton compte, tout est effacé de nos serveurs sous 30 jours. Les données restées sur ton téléphone s'effacent en désinstallant l'app.

## Tes droits
Tu peux consulter, corriger, exporter et supprimer tes données directement dans l'app (Mon compte, puis Données). Tu peux aussi écrire à ${SUPPORT_EMAIL} pour toute demande. Tu peux enfin saisir la CNIL (cnil.fr).

## Âge minimum
Holmos s'adresse aux personnes de 16 ans et plus.

## Modifications
Si cette politique change, la nouvelle version est affichée dans l'app avec sa date.`,
  },
  terms: {
    title: "Conditions d'utilisation",
    body: `Version du ${LEGAL_DATE}.

## Le service
Holmos aide à suivre son alimentation, son poids et ses entraînements. Les calculs (calories, macronutriments, dépense) et les réponses d'Olos sont des estimations.

## Ton compte
Tu es responsable de ton mot de passe. Un compte est personnel. Tu peux le supprimer à tout moment depuis l'app.

## Utilisation correcte
Tu t'engages à ne pas détourner le service : pas de contenus illicites, pas de tentative d'accès aux données des autres, pas d'utilisation automatisée de l'IA d'Olos. Dans la course entre amis, utilise ton prénom : les noms insultants, trompeurs ou qui se font passer pour quelqu'un d'autre sont interdits. Une personne signalée peut perdre l'accès à la course.

## Limites d'utilisation
Pour garder le service disponible, Olos et l'analyse photo ont des limites quotidiennes. Elles sont indiquées dans l'app quand tu les atteins.

## Pas un avis médical
Holmos n'est pas un dispositif médical et ne remplace pas un médecin, un diététicien ou un coach diplômé. Consulte un professionnel avant de changer fortement ton alimentation ou ton entraînement, surtout en cas de problème de santé, de grossesse ou de trouble du comportement alimentaire.

## Disponibilité
Nous faisons notre possible pour que l'app fonctionne bien, sans pouvoir garantir l'absence d'erreurs ou d'interruptions. Garde une sauvegarde de tes données (export disponible dans l'app).

## Contenus et sources
La base d'aliments provient de la table Ciqual de l'Anses et d'Open Food Facts. Les valeurs peuvent contenir des erreurs.

## Droit applicable
Ces conditions sont régies par le droit français. Contact : ${SUPPORT_EMAIL}.`,
  },
  health: {
    title: 'Avertissement santé',
    body: `Holmos donne des estimations pour t'aider à suivre ta nutrition et ton entraînement. Ce n'est pas un avis médical.

- Les calories et macronutriments viennent de bases publiques et d'estimations par photo : ils peuvent être faux de 10 à 30 %.
- La dépense énergétique est calculée à partir de formules moyennes (Mifflin-St Jeor, valeurs MET).
- Olos est une intelligence artificielle : ses réponses peuvent contenir des erreurs. Il ne pose pas de diagnostic.

Consulte un professionnel de santé avant de modifier fortement ton alimentation ou ton entraînement, en cas de maladie, de grossesse, de traitement, ou si ton rapport à la nourriture devient difficile.

En cas d'urgence, appelle le 15 ou le 112.`,
  },
  sources: {
    title: 'Sources des données',
    body: `## Aliments
- Table de composition nutritionnelle Ciqual, Anses (licence ouverte Etalab 2.0).
- Open Food Facts (openfoodfacts.org), base collaborative sous licence ODbL ; contenus sous licence DbCL.
- Les valeurs des chaînes de restauration sont approximatives.

## Sport
- Valeurs MET : Compendium of Physical Activities.

## Calculs
- Métabolisme de base : équation de Mifflin-St Jeor.
- Tendance du poids : moyenne mobile exponentielle.

## Intelligence artificielle
- Olos et l'analyse photo utilisent les modèles Claude d'Anthropic.`,
  },
  delete: {
    title: 'Supprimer ton compte Holmos',
    body: `## Depuis l'application
Ouvre Holmos et touche ton avatar en haut à droite pour ouvrir Mon compte. Dans le groupe Données, choisis Supprimer mon compte, puis confirme : c'est immédiat.

## Sans l'application
Écris à ${SUPPORT_EMAIL} depuis l'adresse de ton compte, avec pour objet « Suppression de compte ». La suppression est faite sous 30 jours et confirmée par e-mail.

## Ce qui est supprimé
Ton compte (e-mail, nom d'utilisateur, mot de passe), ta sauvegarde (profil, journal, pesées, séances, réglages) et ton historique d'utilisation d'Olos. Rien n'est conservé, sauf obligation légale.

## Ce qui reste
Les données présentes sur ton téléphone restent tant que l'app est installée. Désinstalle Holmos pour les effacer.`,
  },
};
