// Planche de contrôle des animations : chaque exercice en position A et B, homme ou femme.
// Usage : node scripts/mannequin-sheet.mjs <Groupe|all> [h|f] [sortie.png]
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { load } from './ts-load.mjs';
const require = createRequire(import.meta.url);
const { Resvg } = require('@resvg/resvg-js');
const [grp = 'all', sex = 'h', out = '/tmp/sheet.png'] = process.argv.slice(2);
const { LIFTS } = load(path.resolve('src/data/exercises.ts'));
const { animOf } = load(path.resolve('src/sport/mannequin/index.ts'));
const { mannequinSvg } = load(path.resolve('src/sport/mannequin/svg.ts'));
const list = LIFTS.filter((l) => grp === 'all' || l.group === grp);
const C = 6, W = 220, H = 140;
let body = '';
list.forEach((l, i) => {
  const x = (i % C) * W, y = Math.floor(i / C) * H, an = animOf(l.id);
  const s0 = mannequinSvg(an, { sex, size: 105, t: 0 }).replace('<svg ', `<svg x="${x}" y="${y + 18}" `);
  const s1 = mannequinSvg(an, { sex, size: 105, t: 1 }).replace('<svg ', `<svg x="${x + 105}" y="${y + 18}" `);
  body += `<text x="${x + 4}" y="${y + 13}" fill="#ccc" font-size="11" font-family="sans-serif">${l.name.replace(/&/g, '&amp;')}</text>` + s0 + s1;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${C * W}" height="${Math.ceil(list.length / C) * H}"><rect width="100%" height="100%" fill="#0B0A10"/>${body}</svg>`;
writeFileSync(out, new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng());
console.log(list.length, 'exercices ->', out);
