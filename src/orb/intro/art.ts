// Fichier généré par scripts/intro/render.mjs : ne pas modifier à la main.
/** Un dessin : image, taille en unités du dessin, point d'attache (ox, oy). */
export interface Sprite { src: number; w: number; h: number; ox: number; oy: number }
/** Un dessin posé : place du point d'attache et angle en degrés ; d = moment où la plante pousse, s = sens de l'élan. */
export interface Placed extends Sprite { x: number; y: number; a: number; d?: number; s?: number }
export const PLANTS: Placed[] = [ { src: require('../../../assets/intro/intro-plante-0.webp'), "w": 167.5, "h": 174.2, "ox": 13.4, "oy": 77.72, "x": 98, "y": 402, "a": -96, "d": 0.04, "s": -1 },
  { src: require('../../../assets/intro/intro-plante-1.webp'), "w": 120, "h": 124.8, "ox": 9.6, "oy": 69.12, "x": 282, "y": 402, "a": -84, "d": 0.12, "s": 1 },
  { src: require('../../../assets/intro/intro-plante-2.webp'), "w": 130, "h": 135.2, "ox": 10.4, "oy": 74.88, "x": 112, "y": 402, "a": -74, "d": 0.1, "s": 1 },
  { src: require('../../../assets/intro/intro-plante-3.webp'), "w": 92.5, "h": 96.2, "ox": 7.4, "oy": 42.92, "x": 268, "y": 403, "a": -118, "d": 0.2, "s": -1 },
  { src: require('../../../assets/intro/intro-plante-4.webp'), "w": 82.5, "h": 85.8, "ox": 6.6, "oy": 47.52, "x": 128, "y": 403, "a": -38, "d": 0.3, "s": 1 },
  { src: require('../../../assets/intro/intro-plante-5.webp'), "w": 66, "h": 62, "ox": 13, "oy": 31, "x": 86, "y": 366, "a": -64, "d": 0.22, "s": 1 },
  { src: require('../../../assets/intro/intro-plante-6.webp'), "w": 52.8, "h": 49.6, "ox": 10.4, "oy": 24.8, "x": 303, "y": 380, "a": -118, "d": 0.3, "s": -1 },
  { src: require('../../../assets/intro/intro-plante-7.webp'), "w": 48.4, "h": 39.6, "ox": 1.76, "oy": 22, "x": 146, "y": 404, "a": -58, "d": 0.36, "s": 1 },
  { src: require('../../../assets/intro/intro-plante-8.webp'), "w": 57.2, "h": 46.8, "ox": 2.08, "oy": 26, "x": 284, "y": 404, "a": -74, "d": 0.34, "s": 1 } ];
export const STEM: (Sprite & { x: number; y: number; d: number })[] = [ { src: require('../../../assets/intro/intro-tige-0.webp'), "w": 28, "h": 46, "ox": 14, "oy": 44, "x": 95, "y": 403, "d": 0.18 },
  { src: require('../../../assets/intro/intro-tige-1.webp'), "w": 28, "h": 46, "ox": 14, "oy": 44, "x": 293, "y": 403, "d": 0.26 } ];
export const DIVE: Placed[] = [ { src: require('../../../assets/intro/intro-feuille-0.webp'), "w": 330, "h": 310, "ox": 65, "oy": 155, "x": -60, "y": 120, "a": 20 },
  { src: require('../../../assets/intro/intro-feuille-1.webp'), "w": 286, "h": 234, "ox": 10.4, "oy": 104, "x": 440, "y": 130, "a": 150 },
  { src: require('../../../assets/intro/intro-feuille-2.webp'), "w": 350, "h": 364, "ox": 28, "oy": 201.6, "x": -30, "y": 510, "a": -14 },
  { src: require('../../../assets/intro/intro-feuille-3.webp'), "w": 303.6, "h": 285.2, "ox": 59.8, "oy": 142.6, "x": 440, "y": 570, "a": 168 },
  { src: require('../../../assets/intro/intro-feuille-4.webp'), "w": 264, "h": 216, "ox": 9.6, "oy": 120, "x": -40, "y": 560, "a": 24 },
  { src: require('../../../assets/intro/intro-feuille-5.webp'), "w": 325, "h": 338, "ox": 26, "oy": 150.8, "x": 420, "y": 650, "a": -164 },
  { src: require('../../../assets/intro/intro-feuille-6.webp'), "w": 343.2, "h": 322.4, "ox": 67.6, "oy": 161.2, "x": -70, "y": 940, "a": -8 },
  { src: require('../../../assets/intro/intro-feuille-7.webp'), "w": 277.2, "h": 260.4, "ox": 54.6, "oy": 130.2, "x": 450, "y": 1070, "a": -170 } ];
export const NEAR: Placed[] = [ { src: require('../../../assets/intro/intro-flou-0.webp'), "w": 396, "h": 372, "ox": 78, "oy": 186, "x": -70, "y": 800, "a": -34 },
  { src: require('../../../assets/intro/intro-flou-1.webp'), "w": 375, "h": 390, "ox": 30, "oy": 174, "x": 450, "y": 770, "a": -150 },
  { src: require('../../../assets/intro/intro-flou-2.webp'), "w": 554.4, "h": 520.8, "ox": 109.2, "oy": 260.4, "x": -150, "y": 620, "a": 12 },
  { src: require('../../../assets/intro/intro-flou-3.webp'), "w": 528, "h": 496, "ox": 104, "oy": 248, "x": 540, "y": 1220, "a": 176 },
  { src: require('../../../assets/intro/intro-flou-4.webp'), "w": 473, "h": 387, "ox": 17.2, "oy": 215, "x": -120, "y": 1860, "a": -14 } ];
export const LETTERS: Record<string, { adv: number; plain: Sprite; glow: Sprite }> = { "H": { "adv": 31.65, "plain": { src: require('../../../assets/intro/intro-lettre-H.webp'), "w": 71.65, "h": 84, "ox": 35.82, "oy": 42 }, "glow": { src: require('../../../assets/intro/intro-lettre-H-lueur.webp'), "w": 71.65, "h": 84, "ox": 35.82, "oy": 42 } }, "O": { "adv": 34.41, "plain": { src: require('../../../assets/intro/intro-lettre-O.webp'), "w": 74.41, "h": 84, "ox": 37.2, "oy": 42 }, "glow": { src: require('../../../assets/intro/intro-lettre-O-lueur.webp'), "w": 74.41, "h": 84, "ox": 37.2, "oy": 42 } }, "L": { "adv": 25.21, "plain": { src: require('../../../assets/intro/intro-lettre-L.webp'), "w": 65.21, "h": 84, "ox": 32.6, "oy": 42 }, "glow": { src: require('../../../assets/intro/intro-lettre-L-lueur.webp'), "w": 65.21, "h": 84, "ox": 32.6, "oy": 42 } }, "M": { "adv": 39.01, "plain": { src: require('../../../assets/intro/intro-lettre-M.webp'), "w": 79.01, "h": 84, "ox": 39.5, "oy": 42 }, "glow": { src: require('../../../assets/intro/intro-lettre-M-lueur.webp'), "w": 79.01, "h": 84, "ox": 39.5, "oy": 42 } }, "S": { "adv": 27.97, "plain": { src: require('../../../assets/intro/intro-lettre-S.webp'), "w": 67.97, "h": 84, "ox": 33.98, "oy": 42 }, "glow": { src: require('../../../assets/intro/intro-lettre-S-lueur.webp'), "w": 67.97, "h": 84, "ox": 33.98, "oy": 42 } } };
export const FX = { "tag": { src: require('../../../assets/intro/intro-signature.webp'), "w": 260, "h": 20, "ox": 130, "oy": 10 }, "crystal": { src: require('../../../assets/intro/intro-cristal.webp'), "w": 576, "h": 72, "ox": 288, "oy": 36 }, "hot": { src: require('../../../assets/intro/intro-cristal-chaud.webp'), "w": 36, "h": 72, "ox": 18, "oy": 36 }, "violet": { src: require('../../../assets/intro/intro-lueur-violet.webp'), "w": 2, "h": 2, "ox": 1, "oy": 1 }, "white": { src: require('../../../assets/intro/intro-lueur-white.webp'), "w": 2, "h": 2, "ox": 1, "oy": 1 }, "lantern": { src: require('../../../assets/intro/intro-lanterne.webp'), "w": 2000, "h": 2000, "ox": 1000, "oy": 1000 }, "ring": { src: require('../../../assets/intro/intro-anneau.webp'), "w": 274, "h": 24, "ox": 137, "oy": 12 }, "trail": { src: require('../../../assets/intro/intro-trainee.webp'), "w": 12, "h": 100, "ox": 6, "oy": 100 } } satisfies Record<string, Sprite>;
/** Plantes de l'accueil (frémissent quand la lumière d'Olos arrive). */
export const HOME_PLANTS = [
  { ...{"x":106,"y":406,"bx":56,"by":252,"bw":150,"bh":156}, src: require('../../../assets/intro/plantes-0.webp') },
  { ...{"x":288,"y":406,"bx":212,"by":284,"bw":116,"bh":124}, src: require('../../../assets/intro/plantes-1.webp') },
];
