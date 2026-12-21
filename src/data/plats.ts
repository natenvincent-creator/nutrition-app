/** Plats types : composition habituelle pour une personne, en unités concrètes (tranches, pièces, parts). Les aliments sont retrouvés par nom dans la base. */
export interface PlatPart { q: string; label: string; plural: string; unitG: number; qty: number }
export interface Plat { id: string; name: string; keywords: string[]; parts: PlatPart[]; extras?: PlatPart[] }
const p = (q: string, label: string, plural: string, unitG: number, qty: number): PlatPart => ({ q, label, plural, unitG, qty });
const VIN = p('vin blanc', 'verre de vin', 'verres de vin', 125, 1);
const PAIN = p('pain', 'tranche de pain', 'tranches de pain', 35, 1);
export const PLATS: Plat[] = [
  { id: 'raclette', name: 'Raclette', keywords: ['raclette'], parts: [p('fromage raclette', 'tranche de fromage', 'tranches de fromage', 30, 5), p('pommes de terre cuites', 'pomme de terre', 'pommes de terre', 100, 4), p('jambon blanc', 'tranche de jambon', 'tranches de jambon', 40, 2), p('saucisson sec', 'tranche de saucisson', 'tranches de saucisson', 12, 4), PAIN], extras: [VIN, p('cornichons', 'poignée de cornichons', 'poignées de cornichons', 30, 1)] },
  { id: 'pizza', name: 'Pizza', keywords: ['pizza'], parts: [p('pizza reine', 'part', 'parts', 120, 3)], extras: [p('boisson gazeuse sucrée cola', 'verre de soda', 'verres de soda', 250, 1)] },
  { id: 'tartiflette', name: 'Tartiflette', keywords: ['tartiflette'], parts: [p('tartiflette', 'assiette', 'assiettes', 350, 1)], extras: [VIN] },
  { id: 'fondue', name: 'Fondue savoyarde', keywords: ['fondue'], parts: [p('fondue savoyarde', 'portion', 'portions', 200, 1), p('pain', 'tranche de pain', 'tranches de pain', 35, 5)], extras: [VIN] },
  { id: 'couscous', name: 'Couscous', keywords: ['couscous'], parts: [p('couscous royal', 'assiette', 'assiettes', 450, 1)] },
  { id: 'burger', name: 'Burger et frites', keywords: ['burger', 'hamburger'], parts: [p('hamburger', 'burger', 'burgers', 220, 1), p('frites', 'portion de frites', 'portions de frites', 120, 1)], extras: [p('boisson gazeuse sucrée cola', 'verre de soda', 'verres de soda', 250, 1)] },
  { id: 'carbonara', name: 'Pâtes carbonara', keywords: ['carbonara'], parts: [p('pâtes carbonara', 'assiette', 'assiettes', 350, 1)] },
  { id: 'kebab', name: 'Kebab', keywords: ['kebab', 'döner'], parts: [p('kebab', 'sandwich', 'sandwichs', 350, 1), p('frites', 'portion de frites', 'portions de frites', 120, 1)] },
  { id: 'sushi', name: 'Sushis', keywords: ['sushi', 'sushis', 'maki'], parts: [p('sushi saumon', 'pièce', 'pièces', 30, 8), p('maki', 'pièce', 'pièces', 25, 6)] },
  { id: 'crepes', name: 'Crêpes', keywords: ['crêpe', 'crêpes', 'crepe', 'crepes'], parts: [p('crêpe sucrée', 'crêpe', 'crêpes', 70, 3)], extras: [p('pâte à tartiner chocolat noisette', 'cuillère de pâte à tartiner', 'cuillères de pâte à tartiner', 15, 2)] },
  { id: 'hachis', name: 'Hachis parmentier', keywords: ['parmentier'], parts: [p('hachis parmentier', 'assiette', 'assiettes', 350, 1)] },
  { id: 'lasagnes', name: 'Lasagnes', keywords: ['lasagne', 'lasagnes'], parts: [p('lasagnes bolognaise', 'part', 'parts', 300, 1)] },
  { id: 'poulet-riz', name: 'Poulet, riz, légumes', keywords: ['poulet riz'], parts: [p('blanc de poulet cuit', 'filet', 'filets', 150, 1), p('riz blanc cuit', 'bol', 'bols', 200, 1), p('brocoli cuit', 'portion', 'portions', 150, 1)] },
];
export const platFor = (text: string): Plat | undefined => { const t = text.toLowerCase(); return PLATS.find((x) => x.keywords.some((k) => t.includes(k))); };
