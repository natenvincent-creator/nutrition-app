import { Food } from '../types';
// Chaînes de restauration rapide : valeurs par portion (ordre de grandeur publié par les enseignes, à affiner), converties en /100 g.
const x = (chain: string, name: string, grams: number, kcal: number, p: number, g: number, l: number): Food => {
  const k = 100 / grams, r = (n: number) => Math.round(n * k * 10) / 10;
  return { id: `chain-${chain}-${name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: `${name} (${chain})`, per100g: true, source: 'chain', kcal: Math.round(kcal * k), protein: r(p), carbs: r(g), fat: r(l), portions: [{ label: '1 portion', grams }] };
};
export const CHAIN_FOODS: Food[] = [
  x('McDonald\'s', 'Big Mac', 215, 503, 26, 41, 26), x('McDonald\'s', 'McChicken', 190, 400, 20, 41, 18), x('McDonald\'s', 'Cheeseburger', 119, 300, 16, 32, 12),
  x('McDonald\'s', 'Frites moyennes', 114, 337, 4, 44, 16), x('McDonald\'s', 'Nuggets x6', 108, 260, 15, 16, 15), x('McDonald\'s', 'McFlurry Oreo', 190, 330, 7, 50, 11),
  x('KFC', 'Tenders x3', 120, 270, 21, 14, 14), x('KFC', 'Zinger Burger', 205, 470, 24, 41, 23), x('KFC', 'Pilon de poulet', 80, 190, 14, 7, 11), x('KFC', 'Frites', 120, 330, 4, 42, 16),
  x('Burger King', 'Whopper', 290, 660, 28, 49, 40), x('Burger King', 'Long Chicken', 200, 500, 21, 46, 26), x('Burger King', 'Frites moyennes', 117, 360, 4, 46, 18),
  x('Quick', 'Giant', 250, 560, 27, 40, 33), x('Quick', 'Frites', 130, 380, 5, 47, 19),
  x('Subway', 'Sub poulet teriyaki 15 cm', 230, 350, 26, 47, 5), x('Subway', 'Sub thon 15 cm', 235, 430, 21, 44, 19), x('Subway', 'Sub dinde jambon 15 cm', 220, 280, 18, 42, 4),
  x('Domino\'s', 'Pizza Reine (part)', 110, 250, 12, 30, 9), x('Domino\'s', 'Pizza Pepperoni (part)', 110, 280, 12, 29, 12),
  x('O\'Tacos', 'Tacos XL poulet', 500, 1000, 55, 95, 42), x('Five Guys', 'Cheeseburger', 275, 840, 47, 40, 55), x('Five Guys', 'Frites petites', 220, 530, 8, 72, 23),
  x('Paul', 'Sandwich poulet crudités', 230, 420, 22, 45, 17), x('Starbucks', 'Latte moyen', 360, 190, 12, 19, 7), x('Chipotle', 'Bowl poulet riz', 450, 640, 45, 70, 18),
];
