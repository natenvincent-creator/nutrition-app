// Pré-rendu des vignettes d'exercices (Figure) en PNG, une par (posture, couleur du groupe, petite/grande).
// Pourquoi : chaque vignette SVG crée des dizaines de vues natives ; la bibliothèque en affichait 130 d'un coup.
// Usage : node scripts/raster-figures.mjs  (à relancer quand Figure.tsx, poseB.ts ou les exercices changent)
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { Resvg } = require('@resvg/resvg-js');

// react-native-svg -> balises SVG du DOM (React connaît déjà strokeWidth, stopColor...)
const tag = (t) => (p) => React.createElement(t, p);
const SvgShim = { __esModule: true, default: (p) => React.createElement('svg', { xmlns: 'http://www.w3.org/2000/svg', ...p }) };
for (const n of ['Circle', 'ClipPath', 'Defs', 'Ellipse', 'G', 'LinearGradient', 'Path', 'RadialGradient', 'Rect', 'Stop', 'Line']) SvgShim[n] = tag(n[0].toLowerCase() + n.slice(1));

const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const src = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText;
  const mod = { exports: {} }; cache.set(file, mod);
  const req = (id) => {
    if (id === 'react') return React;
    if (id === 'react-native-svg') return SvgShim;
    if (id.startsWith('.')) { const b = path.resolve(path.dirname(file), id); for (const e of ['.ts', '.tsx', '/index.ts']) if (existsSync(b + e)) return load(b + e); }
    const stub = () => Promise.resolve(null);
    return new Proxy({}, { get: (_, k) => (k === '__esModule' ? true : k === 'default' ? new Proxy({}, { get: () => stub }) : stub) });
  };
  vm.runInNewContext(src, { module: mod, exports: mod.exports, require: req, console, Math, Date, Object, Array, JSON, String, Number });
  return mod.exports;
}
const { Figure } = load(path.resolve('src/sport/Figure.tsx'));
const { LIFTS } = load(path.resolve('src/data/exercises.ts'));
const { info, GROUP_LOOK } = load(path.resolve('src/data/liftInfo.ts'));

const combos = new Set();
for (const l of LIFTS) combos.add(`${info(l.id).pose}|${GROUP_LOOK[l.group].color}`);
for (const g of Object.values(GROUP_LOOK)) combos.add(`${g.pose}|${g.color}`);
rmSync('assets/figures', { recursive: true, force: true }); mkdirSync('assets/figures', { recursive: true });
const rows = []; let bytes = 0;
for (const cmb of [...combos].sort()) {
  const [pose, color] = cmb.split('|');
  for (const [v, size, zoom] of [['s', 60, 2.4], ['l', 110, 3]]) {
    const svg = renderToStaticMarkup(React.createElement(Figure, { pose, size, accent: color }));
    const png = new Resvg(svg, { fitTo: { mode: 'zoom', value: zoom } }).render().asPng();
    const name = `${pose}-${color.slice(1).toLowerCase()}-${v}`;
    writeFileSync(`assets/figures/${name}.png`, png); bytes += png.length;
    rows.push(`  '${cmb}|${v}': require('../../assets/figures/${name}.png'),`);
  }
}
writeFileSync('src/sport/figureMap.ts', `// Généré par scripts/raster-figures.mjs, ne pas modifier à la main.\n// Clé : "posture|couleur|s" (petite vignette) ou "|l" (grande, flèche de mouvement).\nexport const FIGURE_PNG: Record<string, number> = {\n${rows.join('\n')}\n};\n`);
console.log(combos.size, 'combos,', rows.length, 'images,', Math.round(bytes / 1024), 'Ko');
