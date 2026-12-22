import { MicroKey } from '../types';

export type NutrientKey = 'protein' | 'carbs' | 'fat' | MicroKey;
export type NutrientGroup = 'macro' | 'mineral' | 'vitamin' | 'limit' | 'other';
export interface NutrientInfo {
  key: NutrientKey; label: string; unit: string; group: NutrientGroup;
  /** true : à ne pas dépasser (sodium, sucres) */
  limit?: boolean;
  /** Où en trouver : aliment et teneur approximative pour 100 g (table Ciqual 2025, Anses). */
  where: [string, number][];
  /** Idées simples pour compléter la journée. */
  ideas: string[];
  why: string;
  /** Source du repère, affichée sous le texte. */
  ref: string;
}

const GEN = 'Information générale, non médicale.';

export const NUTRIENTS: Record<NutrientKey, NutrientInfo> = {
  protein: { key: 'protein', label: 'Protéines', unit: 'g', group: 'macro',
    where: [['Filet de poulet grillé', 30], ['Thon au naturel', 27], ['Bœuf haché 5 %, cuit', 26], ['Saumon cuit', 23], ['Tofu nature', 15], ['Œuf dur', 13.5]],
    ideas: ['poulet', 'thon', 'œufs'],
    why: 'Les protéines apportent les acides aminés qui servent à réparer et à construire le muscle. Les répartir sur plusieurs repas aide l\'organisme à mieux les utiliser.',
    ref: `Repère général adulte : 0,83 g/kg/j (EFSA, 2012). Ton objectif est calculé par l'app pour ta prise de masse. ${GEN}` },
  carbs: { key: 'carbs', label: 'Glucides', unit: 'g', group: 'macro',
    where: [['Miel', 82], ['Avoine crue', 56], ['Pain complet', 41], ['Riz blanc cuit', 33], ['Pomme de terre cuite', 17], ['Patate douce cuite', 16]],
    ideas: ['riz', 'flocons d\'avoine', 'pain complet'],
    why: 'Les glucides sont le carburant principal du muscle et du cerveau. Ils reconstituent les réserves d\'énergie après une séance.',
    ref: `Repère général : 40 à 55 % de l'énergie, en privilégiant les aliments riches en fibres (Anses). ${GEN}` },
  fat: { key: 'fat', label: 'Lipides', unit: 'g', group: 'macro',
    where: [['Huile d\'olive', 100], ['Noix', 67], ['Amande', 51], ['Beurre de cacahuète', 51], ['Avocat', 21], ['Saumon cuit', 12]],
    ideas: ['huile d\'olive', 'amandes', 'avocat'],
    why: 'Les lipides participent aux membranes des cellules, à l\'absorption des vitamines A, D, E, K et apportent des acides gras essentiels (oméga 3 et 6).',
    ref: `Repère général : 35 à 40 % de l'énergie pour l'adulte (Anses, 2011). Ton objectif est calculé par l'app. ${GEN}` },
  fiber: { key: 'fiber', label: 'Fibres', unit: 'g', group: 'other',
    where: [['Haricot blanc sec', 15], ['Amande', 12.5], ['Pois chiche cuit', 8.2], ['Pain complet', 7.3], ['Framboise', 4.3], ['Brocoli cuit', 2.2]],
    ideas: ['légumineuses', 'pain complet', 'fruits rouges'],
    why: 'Les fibres soutiennent le transit et la satiété. Elles viennent des légumes, des fruits, des légumineuses et des céréales complètes.',
    ref: `Repère adulte : 30 g/j (Anses), 25 g/j (EFSA, 2010). ${GEN}` },
  sugar: { key: 'sugar', label: 'Sucres', unit: 'g', group: 'limit', limit: true,
    where: [['Miel', 81], ['Chocolat au lait', 56], ['Pomme', 11], ['Jus d\'orange', 9.6]],
    ideas: [],
    why: 'Les sucres comptés ici incluent ceux des fruits et du lait. Les sucres ajoutés (boissons sucrées, confiseries) sont ceux à garder modérés.',
    ref: `Repère : sucres totaux hors lactose et fruits à limiter, environ 100 g/j (Anses, 2016). ${GEN}` },
  sodium: { key: 'sodium', label: 'Sodium', unit: 'mg', group: 'limit', limit: true,
    where: [['Sauce soja', 5250], ['Saucisson sec', 1900], ['Jambon cuit fumé', 797], ['Chips', 652], ['Pizza margherita', 493], ['Pain complet', 470]],
    ideas: [],
    why: 'Le sodium vient surtout du sel ajouté et des produits transformés (charcuterie, plats préparés, pain). Un excès régulier n\'est pas conseillé.',
    ref: `2 000 mg de sodium correspondent à 5 g de sel (EFSA, 2019). ${GEN}` },
  calcium: { key: 'calcium', label: 'Calcium', unit: 'mg', group: 'mineral',
    where: [['Sardine à l\'huile d\'olive', 432], ['Amande', 260], ['Fromage blanc 0 %', 150], ['Lait demi-écrémé', 121], ['Haricot blanc cuit', 120], ['Tofu nature', 100]],
    ideas: ['fromage blanc', 'amandes', 'sardines'],
    why: 'Le calcium est un constituant des os et des dents. Il intervient aussi dans la contraction musculaire.',
    ref: `Repère adulte : 950 à 1 000 mg/j selon l'âge (Anses, 2021). ${GEN}` },
  iron: { key: 'iron', label: 'Fer', unit: 'mg', group: 'mineral',
    where: [['Boudin noir', 17.4], ['Foie de volaille cuit', 12], ['Chocolat noir 50 %', 3.5], ['Bœuf haché cuit', 2.8], ['Tofu nature', 2.4], ['Épinard cuit', 2.1]],
    ideas: ['viande rouge', 'lentilles', 'tofu'],
    why: 'Le fer sert à transporter l\'oxygène dans le sang vers les muscles. Le fer des végétaux est mieux absorbé avec un aliment riche en vitamine C.',
    ref: `Repère homme adulte : 11 mg/j (Anses, 2021 ; EFSA, 2015). ${GEN}` },
  magnesium: { key: 'magnesium', label: 'Magnésium', unit: 'mg', group: 'mineral',
    where: [['Amande', 270], ['Noix de cajou', 260], ['Chocolat noir 50 %', 100], ['Huître', 90], ['Riz complet cuit', 58], ['Épinard cuit', 54]],
    ideas: ['amandes', 'chocolat noir', 'riz complet'],
    why: 'Le magnésium participe au fonctionnement des muscles et du système nerveux et à la production d\'énergie par les cellules.',
    ref: `Repère homme adulte : environ 350 à 380 mg/j (EFSA, 2015 ; Anses, 2021). ${GEN}` },
  zinc: { key: 'zinc', label: 'Zinc', unit: 'mg', group: 'mineral',
    where: [['Huître', 22.5], ['Bœuf haché cuit', 6.4], ['Noix de cajou', 5], ['Foie de veau cuit', 4.6], ['Cacahuète', 3], ['Noix', 2.7]],
    ideas: ['viande', 'noix de cajou', 'fruits de mer'],
    why: 'Le zinc intervient dans la défense de l\'organisme, la cicatrisation et la synthèse des protéines.',
    ref: `Repère homme adulte : de l'ordre de 9 à 16 mg/j selon les phytates de l'alimentation (EFSA, 2014). ${GEN}` },
  potassium: { key: 'potassium', label: 'Potassium', unit: 'mg', group: 'mineral',
    where: [['Filet de poulet grillé', 440], ['Pomme de terre cuite', 457], ['Avocat', 430], ['Épinard cuit', 396], ['Saumon cuit', 383], ['Abricot', 260]],
    ideas: ['pommes de terre', 'épinards', 'avocat'],
    why: 'Le potassium participe au fonctionnement des muscles et des nerfs et à l\'équilibre en eau. Les apports sont souvent bas quand on mange peu de légumes, de légumineuses et de fruits.',
    ref: `Repère adulte : 3 500 mg/j (EFSA, 2016). ${GEN}` },
  vitD: { key: 'vitD', label: 'Vitamine D', unit: 'µg', group: 'vitamin',
    where: [['Sardine à l\'huile d\'olive', 10.3], ['Saumon cuit vapeur', 8.7], ['Maquereau cuit', 7.7], ['Foie de veau cuit', 2.5], ['Fromage blanc 0 %', 1.3], ['Œuf dur', 1.1]],
    ideas: ['poissons gras', 'œufs'],
    why: 'La vitamine D favorise l\'absorption du calcium et contribue au maintien des os et au fonctionnement des muscles. Elle est aussi produite par la peau au soleil, ce que l\'app ne mesure pas.',
    ref: `Repère adulte : 15 µg/j (Anses, 2021 ; EFSA, 2016). ${GEN}` },
  b12: { key: 'b12', label: 'Vitamine B12', unit: 'µg', group: 'vitamin',
    where: [['Foie de veau cuit', 53], ['Huître', 28.6], ['Sardine à l\'huile d\'olive', 20], ['Maquereau cuit', 19], ['Saumon cuit', 2.8], ['Bœuf haché cuit', 2.5]],
    ideas: ['poisson', 'œufs', 'viande'],
    why: 'La vitamine B12 contribue à la formation des globules rouges et au fonctionnement du système nerveux. Elle est présente presque uniquement dans les aliments d\'origine animale.',
    ref: `Repère adulte : 4 µg/j (Anses, 2021 ; EFSA, 2015). ${GEN}` },
};

export const MICRO_GROUPS: { title: string; keys: MicroKey[] }[] = [
  { title: 'Minéraux', keys: ['potassium', 'magnesium', 'calcium', 'iron', 'zinc'] },
  { title: 'Vitamines et fibres', keys: ['vitD', 'b12', 'fiber'] },
  { title: 'À surveiller', keys: ['sodium', 'sugar'] },
];
