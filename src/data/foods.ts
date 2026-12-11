import { Food } from '../types';
// Mini base locale de démarrage (valeurs /100 g). À remplacer par import Ciqual / Open Food Facts.
const f = (id: string, name: string, kcal: number, protein: number, carbs: number, fat: number): Food =>
  ({ id, name, kcal, protein, carbs, fat, per100g: true, source: 'ciqual' });
const withP = (food: Food, portions: Food['portions'], micros?: Food['micros']): Food => ({ ...food, portions, micros });
export const FOODS: Food[] = [
  withP(f('riz', 'Riz blanc cuit', 130, 2.7, 28, 0.3), [{ label: '1 bol', grams: 200 }, { label: '1 assiette', grams: 300 }], { fiber: 0.4, magnesium: 12, iron: 0.2 }), withP(f('poulet', 'Blanc de poulet cuit', 165, 31, 0, 3.6), [{ label: '1 filet', grams: 150 }], { potassium: 256, b12: 0.3, zinc: 1 }),
  withP(f('oeuf', 'Œuf entier', 143, 12.6, 0.7, 9.5), [{ label: '1 œuf', grams: 60 }], { iron: 1.8, vitD: 2, b12: 1.1, sodium: 140 }), f('avoine', "Flocons d'avoine", 372, 13, 60, 7),
  f('pates', 'Pâtes cuites', 158, 5.8, 31, 0.9), withP(f('banane', 'Banane', 89, 1.1, 23, 0.3), [{ label: '1 banane', grams: 120 }], { fiber: 2.6, potassium: 358, sugar: 12 }),
  f('lait', 'Lait demi-écrémé', 46, 3.3, 4.8, 1.6), f('beurre-cac', 'Beurre de cacahuète', 588, 25, 20, 50),
  f('thon', 'Thon au naturel', 116, 26, 0, 1), f('huile-olive', "Huile d'olive", 884, 0, 0, 100),
];
