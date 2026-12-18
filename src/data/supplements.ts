/** Compléments proposés au départ (doses usuelles indicatives, modifiables : Olos n'est pas un professionnel de santé). */
export interface SupplCatalog { key: string; name: string; dose: string; doses: number; time: string; why: string }
export const SUPPL_CATALOG: SupplCatalog[] = [
  { key: 'creatine', name: 'Créatine monohydrate', dose: '3 à 5 g', doses: 1, time: '09:00', why: 'Force et volume musculaire, le mieux documenté.' },
  { key: 'whey', name: 'Whey protéine', dose: '25 à 30 g', doses: 1, time: '17:30', why: 'Pratique pour atteindre tes protéines du jour.' },
  { key: 'vitd', name: 'Vitamine D3', dose: '1000 à 2000 UI', doses: 1, time: '12:30', why: 'Utile surtout en hiver, avec un repas gras.' },
  { key: 'omega3', name: 'Oméga-3 (EPA/DHA)', dose: '1 à 2 g', doses: 1, time: '12:30', why: 'Si tu manges peu de poisson gras.' },
  { key: 'magnesium', name: 'Magnésium', dose: '300 mg', doses: 1, time: '21:30', why: 'Récupération et sommeil, forme bisglycinate bien tolérée.' },
  { key: 'casein', name: 'Caséine', dose: '30 g', doses: 1, time: '22:00', why: 'Protéine lente avant le coucher.' },
];

/** Marques cibles pour les offres : sites marchands reconnus (les prix viennent du flux, voir docs/OFFERS.md). */
export interface Offer { id: string; supplement: string; brand: string; product: string; url: string; price?: number; unit?: string; oldPrice?: number; promo?: string; checkedAt?: string }
export const SEED_OFFERS: Offer[] = [
  { id: 's-cre-nutri', supplement: 'creatine', brand: 'Nutrimuscle', product: 'Créatine Creapure', url: 'https://www.nutrimuscle.com' },
  { id: 's-cre-my', supplement: 'creatine', brand: 'MyProtein', product: 'Créatine monohydrate', url: 'https://www.myprotein.fr' },
  { id: 's-whey-nutri', supplement: 'whey', brand: 'Nutrimuscle', product: 'Whey native', url: 'https://www.nutrimuscle.com' },
  { id: 's-whey-prozis', supplement: 'whey', brand: 'Prozis', product: 'Whey protéine', url: 'https://www.prozis.com/fr/fr' },
  { id: 's-vitd-my', supplement: 'vitd', brand: 'MyProtein', product: 'Vitamine D3', url: 'https://www.myprotein.fr' },
  { id: 's-om-nutri', supplement: 'omega3', brand: 'Nutrimuscle', product: 'Oméga-3', url: 'https://www.nutrimuscle.com' },
  { id: 's-mag-prozis', supplement: 'magnesium', brand: 'Prozis', product: 'Magnésium bisglycinate', url: 'https://www.prozis.com/fr/fr' },
];
