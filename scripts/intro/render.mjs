// Dessine les images de l'intro et de l'accueil (assets/intro/*.webp) et leur table (src/orb/intro/art.ts).
// Usage : node scripts/intro/render.mjs   (à relancer quand scripts/intro/art.js change ; demande Playwright + Chromium)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const b64 = (f) => readFileSync(f).toString('base64');
const face = (name, f) => `@font-face{font-family:${name};src:url(data:font/ttf;base64,${b64(f)})}`;
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => { throw e; });
await page.setContent(`<style>${face('Holmos', 'assets/fonts/HolmosDisplay-Medium.ttf')}${face('Geist', 'node_modules/@expo-google-fonts/geist/400Regular/Geist_400Regular.ttf')}</style><script>${readFileSync('scripts/intro/art.js', 'utf8')}</script>`);
const { img, meta } = await page.evaluate(() => render());
await browser.close();

mkdirSync('assets/intro', { recursive: true });
for (const f of readdirSync('assets/intro')) if (f.startsWith('intro-')) rmSync(`assets/intro/${f}`); // anciennes images de l'intro
let total = 0;
for (const [name, url] of Object.entries(img)) {
  const buf = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(`assets/intro/${name}.webp`, buf); total += buf.length;
}
console.log(Object.keys(img).length, 'images,', Math.round(total / 1024), 'Ko');
const round = (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
const { HOME_PLANTS, ...tables } = meta;
const code = (v) => JSON.stringify(v, round, 1).replace(/\n\s*/g, ' ').replace(/"src": "([^"]+)"/g, "src: require('../../../assets/intro/$1.webp')").replace(/\}, \{/g, '},\n  {');
writeFileSync('src/orb/intro/art.ts', `// Fichier généré par scripts/intro/render.mjs : ne pas modifier à la main.
/** Un dessin : image, taille en unités du dessin, point d'attache (ox, oy). */
export interface Sprite { src: number; w: number; h: number; ox: number; oy: number }
/** Un dessin posé : place du point d'attache et angle en degrés ; d = moment où la plante pousse, s = sens de l'élan. */
export interface Placed extends Sprite { x: number; y: number; a: number; d?: number; s?: number }
export const PLANTS: Placed[] = ${code(tables.PLANTS)};
export const STEM: (Sprite & { x: number; y: number; d: number })[] = ${code(tables.STEM)};
export const DIVE: Placed[] = ${code(tables.DIVE)};
export const NEAR: Placed[] = ${code(tables.NEAR)};
export const LETTERS: Record<string, { adv: number; plain: Sprite; glow: Sprite }> = ${code(tables.LETTERS)};
export const FX = ${code(tables.FX)} satisfies Record<string, Sprite>;
/** Plantes de l'accueil (frémissent quand la lumière d'Olos arrive). */
export const HOME_PLANTS = [
${HOME_PLANTS.map((p, i) => `  { ...${JSON.stringify(p)}, src: require('../../../assets/intro/plantes-${i}.webp') },`).join('\n')}
];
`);
