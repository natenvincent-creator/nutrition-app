/** Prix moyens en grande surface (€/kg ou €/L), ordre de grandeur 2025, et protéines pour 100 g. Modifiables par l'utilisateur. */
export interface PriceItem { id: string; name: string; pricePerKg: number; protein100: number; note?: string }
export const PRICES: PriceItem[] = [
  { id: 'oeufs', name: 'Œufs', pricePerKg: 5, protein100: 12.7 },
  { id: 'fromage-blanc', name: 'Fromage blanc 0 %', pricePerKg: 2.6, protein100: 8 },
  { id: 'lentilles', name: 'Lentilles (sèches)', pricePerKg: 3.2, protein100: 25 },
  { id: 'pois-chiches', name: 'Pois chiches (secs)', pricePerKg: 3, protein100: 20 },
  { id: 'thon-boite', name: 'Thon au naturel (boîte)', pricePerKg: 12, protein100: 26 },
  { id: 'poulet', name: 'Blanc de poulet', pricePerKg: 11, protein100: 23 },
  { id: 'dinde', name: 'Escalope de dinde', pricePerKg: 10.5, protein100: 22 },
  { id: 'steak-5', name: 'Steak haché 5 %', pricePerKg: 12.5, protein100: 21 },
  { id: 'skyr', name: 'Skyr nature', pricePerKg: 4.8, protein100: 11 },
  { id: 'yaourt-grec', name: 'Yaourt grec', pricePerKg: 3.6, protein100: 6 },
  { id: 'jambon', name: 'Jambon blanc', pricePerKg: 14, protein100: 20 },
  { id: 'whey', name: 'Whey (poudre)', pricePerKg: 32, protein100: 80, note: 'selon la marque, de 25 à 55 € le kilo' },
  { id: 'tofu', name: 'Tofu ferme', pricePerKg: 8, protein100: 14 },
  { id: 'saumon', name: 'Saumon (pavé)', pricePerKg: 24, protein100: 20 },
  { id: 'emmental', name: 'Emmental', pricePerKg: 10, protein100: 28 },
  { id: 'lait', name: 'Lait demi-écrémé', pricePerKg: 1.1, protein100: 3.3 },
  { id: 'flocons', name: "Flocons d'avoine", pricePerKg: 2.2, protein100: 13 },
  { id: 'beurre-cacahuete', name: 'Beurre de cacahuète', pricePerKg: 7, protein100: 25 },
  { id: 'barre', name: 'Barre protéinée', pricePerKg: 28, protein100: 33 },
];
/** Grammes d'aliment pour 20 g de protéines. */
export const gramsFor20g = (p: { protein100: number }) => Math.round((20 / p.protein100) * 100);
/** Coût de 20 g de protéines (€). */
export const costFor20g = (p: { pricePerKg: number; protein100: number }) => ((20 / p.protein100) * 100 / 1000) * p.pricePerKg;
