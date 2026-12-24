// Généré par scripts/progres/render.cjs : ne pas modifier à la main.
const SHEET = { 'planche-a': require('../../assets/progres/planche-a.webp'), 'planche-b': require('../../assets/progres/planche-b.webp'), 'planche-c': require('../../assets/progres/planche-c.webp') };
/** Place de chaque décor dans sa planche (unités du dessin, planche large de 390 et haute de H). */
export const DECOR = {
  cadran: { src: SHEET['planche-a'], y: 0, w: 390, h: 306, H: 562 },
  pese: { src: SHEET['planche-a'], y: 306, w: 390, h: 196, H: 562 },
  lune: { src: SHEET['planche-a'], y: 502, w: 60, h: 60, H: 562 },
  vitrine: { src: SHEET['planche-b'], y: 0, w: 390, h: 372, H: 744 },
  fenetre: { src: SHEET['planche-b'], y: 372, w: 390, h: 372, H: 744 },
  armoire: { src: SHEET['planche-c'], y: 0, w: 390, h: 472, H: 778 },
  rack: { src: SHEET['planche-c'], y: 472, w: 390, h: 306, H: 778 },
};
