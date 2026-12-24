// Dessine les images de l'intro et de l'accueil (assets/intro/*.webp) et leur table (src/orb/intro/art.ts).
// Usage : node scripts/intro/render.mjs   (à relancer quand scripts/intro/art.js change ; demande Playwright + Chromium)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const b64 = (f) => readFileSync(f).toString('base64');
const face = (name, f) => `@font-face{font-family:${name};src:url(data:font/ttf;base64,${b64(f)})}`;
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => { throw e; });
await page.setContent(`<style>${face('Holmos', 'assets/fonts/HolmosDisplay-Medium.ttf')}${face('Geist', 'node_modules/@expo-google-fonts/geist/400Regular/Geist_400Regular.ttf')}</style><script>${readFileSync('scripts/intro/art.js', 'utf8')}</script>`);
const { img, meta, used } = await page.evaluate(() => render());
await browser.close();

mkdirSync('assets/intro', { recursive: true });
for (const [name, url] of Object.entries(img)) {
  const buf = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(`assets/intro/${name}.webp`, buf);
  console.log(name, Math.round(buf.length / 1024), 'Ko');
}
console.log('hauteur utilisée dans les planches :', used.join(', '));
const round = (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
const { HOME_PLANTS, ...tables } = meta;
// les planches rangent par taille ; la table garde l'ordre des noms (d0, d1...), qui est l'ordre de pose
const byName = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })));
writeFileSync('src/orb/intro/art.ts', `// Fichier généré par scripts/intro/render.mjs : ne pas modifier à la main.
/** Un dessin d'une planche : rectangle source, taille en unités du dessin, point d'attache (ox, oy), pose finale. */
export interface Sprite { r: number[]; w: number; h: number; ox?: number; oy?: number; x?: number; y?: number; a?: number; f?: boolean; d?: number; adv?: number }
${Object.entries(tables).map(([k, v]) => `export const ${k}${k === 'STEMS' ? '' : ': Record<string, Sprite>'} = ${JSON.stringify(Array.isArray(v) ? v : byName(v), round)};`).join('\n')}
/** Plantes de l'accueil (frémissent quand la lumière d'Olos arrive). */
export const HOME_PLANTS = [
${HOME_PLANTS.map((p, i) => `  { ...${JSON.stringify(p)}, src: require('../../../assets/intro/plantes-${i}.webp') },`).join('\n')}
];
`);
