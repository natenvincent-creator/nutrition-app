import { readFileSync } from 'node:fs';
/** Clés des vignettes pré-rendues (figureMap.ts contient des require() d'images que vitest ne sait pas lire). */
export const FIGURE_KEYS = new Set(Array.from(readFileSync('src/sport/figureMap.ts', 'utf8').matchAll(/^ {2}'([^']+)':/gm), (m) => m[1]));
