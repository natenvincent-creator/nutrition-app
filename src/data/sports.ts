/** Sports proposés à l'onboarding ; `nudge` = message qu'Olos peut glisser un jour sans séance enregistrée. */
export const SPORTS: { id: string; label: string; nudge: string }[] = [
  { id: 'muscu', label: 'Musculation', nudge: 'Pas encore de séance aujourd’hui. La salle t’attend ?' },
  { id: 'course', label: 'Course à pied', nudge: 'Un petit footing aujourd’hui ? Pense à recharger en glucides après.' },
  { id: 'velo', label: 'Vélo', nudge: 'Petite sortie vélo aujourd’hui ? Je compte les calories pour toi.' },
  { id: 'natation', label: 'Natation', nudge: 'Quelques longueurs aujourd’hui ? Ça creuse, prévois une collation.' },
  { id: 'foot', label: 'Football', nudge: 'Match ou entraînement de foot aujourd’hui ? Mange bien avant.' },
  { id: 'basket', label: 'Basket', nudge: 'Un peu de basket aujourd’hui ? Je garde un œil sur tes glucides.' },
  { id: 'combat', label: 'Sports de combat', nudge: 'Entraînement de combat aujourd’hui ? Protéines au rendez-vous ce soir.' },
  { id: 'escalade', label: 'Escalade', nudge: 'Une session de grimpe aujourd’hui ? Tes avant-bras vont réclamer des protéines.' },
  { id: 'tennis', label: 'Tennis / padel', nudge: 'Un tennis ou un padel aujourd’hui ? Pense à boire.' },
  { id: 'yoga', label: 'Yoga / mobilité', nudge: 'Dix minutes de mobilité aujourd’hui ? Tes séances te diront merci.' },
  { id: 'marche', label: 'Marche / rando', nudge: 'Une bonne marche aujourd’hui ? Chaque pas compte dans ton bilan.' },
  { id: 'autre', label: 'Autre', nudge: 'Tu bouges aujourd’hui ? Enregistre ton activité, je m’occupe du calcul.' },
];
export const DIETS = ['Omnivore', 'Végétarien', 'Végétalien', 'Sans porc', 'Halal', 'Sans lactose', 'Sans gluten'];
