// Généré par scripts/sport/render.cjs : ne pas modifier à la main.
const SHEET = { 'planche-a': require('../../assets/sport/planche-a.webp'), 'planche-b': require('../../assets/sport/planche-b.webp') };
/** Place de chaque décor dans sa planche (unités du dessin, planche large de 390 et haute de H). */
export const SDECOR = {
  eprouvette: { src: SHEET['planche-a'], y: 0, w: 390, h: 300, H: 830 },
  tableau: { src: SHEET['planche-a'], y: 300, w: 390, h: 190, H: 830 },
  pupitre: { src: SHEET['planche-a'], y: 490, w: 390, h: 150, H: 830 },
  casier: { src: SHEET['planche-a'], y: 640, w: 390, h: 190, H: 830 },
  console: { src: SHEET['planche-b'], y: 0, w: 390, h: 214, H: 808 },
  rail: { src: SHEET['planche-b'], y: 214, w: 390, h: 214, H: 808 },
  halteres: { src: SHEET['planche-b'], y: 428, w: 390, h: 210, H: 808 },
  cartes: { src: SHEET['planche-b'], y: 638, w: 390, h: 170, H: 808 },
};
