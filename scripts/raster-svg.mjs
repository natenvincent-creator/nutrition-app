// Pré-rendu des grands décors SVG en images PNG (3x).
// Pourquoi : un SVG de 50-70 Ko rendu par react-native-svg crée des centaines de vues natives et se ré-analyse
// à chaque montage d'écran (lent au changement de page). Une image est affichée par le GPU en une passe.
// Usage : node scripts/raster-svg.mjs  (à relancer quand un décor change)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const { Resvg } = require('@resvg/resvg-js');

const load = (file, name) => {
  const src = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(src, { module: mod, exports: mod.exports, require: () => ({}) });
  return mod.exports[name];
};
const JOBS = [
  ['src/decor.ts', 'DECOR_SVG', 'decor-serre'],
  ['src/kitchenDecor.ts', 'KITCHEN_SVG', 'decor-cuisine'],
  ['src/labDecor.ts', 'LAB_SVG', 'decor-labo'],
  ['src/sport/gymDecor.ts', 'GYM_SVG', 'decor-gym'],
  ['src/shopDecor.ts', 'SHOP_SVG', 'decor-boutique'],
  // 4e valeur : hauteur du fondu en bas du décor (sinon son bord coupe net sur le fond de page) ; 5e : fondu en haut
  ['src/scenes/serreHome.ts', 'SERRE_HOME_SVG', 'scene-accueil', 260],
  ['src/scenes/serreJournal.ts', 'SERRE_JOURNAL_SVG', 'scene-journal', 90, 46],
  ['src/scenes/serreSport.ts', 'SERRE_SPORT_SVG', 'scene-sport', 90, 46],
  ['src/scenes/serreProgres.ts', 'SERRE_PROGRES_SVG', 'scene-progres', 90, 46],
  ['src/scenes/serreCompte.ts', 'SERRE_COMPTE_SVG', 'scene-compte', 230],
];
mkdirSync('assets/raster', { recursive: true });
/** Le bas du dessin s'efface sur `h` unités, le haut sur `top` (0 : bord franc). */
const fadeEdges = (svg, h, top) => {
  const [x, y, w, ht] = /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number), end = y + ht;
  const open = svg.indexOf('>') + 1, close = svg.lastIndexOf('</svg>');
  return `${svg.slice(0, open)}<defs><linearGradient id="fadeG" gradientUnits="userSpaceOnUse" x1="0" y1="${end - h}" x2="0" y2="${end}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>${top ? `<linearGradient id="fadeT" gradientUnits="userSpaceOnUse" x1="0" y1="${y}" x2="0" y2="${y + top}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>` : ''}<mask id="fadeM" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${ht}"><rect x="${x}" y="${y}" width="${w}" height="${ht}" fill="url(#fadeG)"/>${top ? `<rect x="${x}" y="${y}" width="${w}" height="${top}" fill="url(#fadeT)"/>` : ''}</mask></defs><g mask="url(#fadeM)">${svg.slice(open, close)}</g></svg>`;
};
const render = (svg, out) => {
  const r = new Resvg(svg, { fitTo: { mode: 'zoom', value: 3 }, font: { loadSystemFonts: true, defaultFontFamily: 'DejaVu Sans Mono', monospaceFamily: 'DejaVu Sans Mono' } });
  const img = r.render();
  const png = img.asPng();
  writeFileSync(`assets/raster/${out}.png`, png);
  console.log(out, img.width, 'x', img.height, Math.round(png.length / 1024), 'Ko');
};
// Table générée : chaîne SVG -> image, pour que les écrans gardent la même API (<SvgImage xml=...>).
const imports = new Map(); const entries = [];
const imp = (file, name) => { const rel = '.' + file.slice(3).replace(/\.ts$/, ''); imports.set(rel, [...(imports.get(rel) ?? []), name]); };
for (const [file, name, out, fade, top] of JOBS) {
  const svg = load(file, name);
  render(fade ? fadeEdges(svg, fade, top) : svg, out); imp(file, name);
  entries.push(`  [${name}, require('../assets/raster/${out}.png')],`);
  const swayName = name.replace(/_SVG$/, '_SWAY');
  const sway = file.includes('/scenes/') ? load(file, swayName) : null;
  if (sway) {
    imp(file, swayName);
    sway.forEach((it, i) => { render(it.xml, `${out}-plante${i}`); entries.push(`  [${swayName}[${i}].xml, require('../assets/raster/${out}-plante${i}.png')],`); });
  }
}
const head = [...imports].map(([rel, names]) => `import { ${[...new Set(names)].join(', ')} } from '${rel}';`).join('\n');
writeFileSync('src/rasterMap.ts', `// Fichier généré par scripts/raster-svg.mjs : ne pas modifier à la main.\n${head}\n\nexport const RASTER = new Map<string, number>([\n${entries.join('\n')}\n]);\n`);
