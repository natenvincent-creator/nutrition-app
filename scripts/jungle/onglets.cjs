// Jungle des onglets Journal, Sport et Progrès, avec les feuilles de l'intro (scripts/intro/art.js).
// Usage : node scripts/jungle/onglets.cjs   (demande Playwright). Écrit assets/plants/onglet-*.webp et sol-*.webp.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '../..'), out = path.join(root, 'assets/plants');

/** Dans la page : chaque feuille = [forme, taille, x, y, angle, graine, retournée, teinte, flou]. */
function draw() {
  const lay = (g, list) => list.forEach(([k, s, x, y, a, seed, f, tn = 'deep', blur = 0]) => put(g, leaf(k, s, tn, { seed, ang: a, flip: f, blur, lx: x < 195 ? 0.8 : -0.8, ly: -0.4, rim: blur ? 0 : 0.35 }), x, y, a, 1, f));
  // Fonds plein écran (390 x 844) : une composition par onglet, le centre reste libre pour le contenu.
  const BACK = {
    journal: [['b', 250, -20, 420, -58, 3, false, 'far', 5], ['f', 250, 420, 330, -150, 8, true, 'far', 5], ['m', 230, 420, 640, -150, 5, true, 'far', 5], ['f', 240, -30, 700, -36, 6, false, 'far', 5],
      ['b', 190, 330, -46, 100, 60, true], ['m', 128, 424, 92, 168, 61, true], ['f', 176, -22, 300, -42, 62, false], ['f', 150, 412, 470, -140, 63, true], ['m', 120, -30, 640, -20, 64, false]],
    sport: [['f', 270, -40, 330, -40, 7, false, 'far', 5], ['b', 250, 420, 380, -122, 5, true, 'far', 5], ['b', 240, -20, 760, -60, 9, false, 'far', 5], ['m', 220, 430, 720, -160, 10, true, 'far', 5],
      ['f', 200, 424, 30, 150, 70, true], ['f', 170, 372, -40, 112, 71, true], ['b', 170, -26, 200, 20, 72, false], ['m', 116, 424, 420, -170, 73, true], ['f', 170, -20, 600, -40, 74, false]],
    progres: [['m', 260, 430, 300, -160, 11, true, 'far', 5], ['f', 260, -40, 380, -36, 12, false, 'far', 5], ['b', 240, 420, 720, -118, 13, true, 'far', 5],
      ['m', 150, 432, 30, 142, 80, true], ['b', 150, 262, -50, 84, 81, false], ['f', 170, 418, 250, -156, 82, true], ['b', 160, -24, 420, -50, 83, false], ['f', 170, 414, 610, -140, 84, true]],
  };
  // Massifs posés sur l'étagère : [largeur, hauteur, sol, feuilles]. Le sol est à 6 unités du bas ; rien ne dépasse dessous.
  const GROUND = {
    'journal-g': [130, 190, [['f', 158, 8, 184, -78, 21, false], ['f', 104, 2, 184, -48, 23, false, 'in'], ['b', 80, 0, 186, -66, 30, false, 'in']]],
    'journal-d': [130, 200, [['f', 168, 122, 194, -104, 22, true], ['f', 110, 128, 194, -132, 24, true, 'in'], ['m', 46, 116, 172, -112, 27, true, 'in']]],
    'sport-g': [130, 190, [['f', 160, 14, 184, -72, 25, false], ['b', 112, 4, 186, -84, 31, false], ['f', 92, 6, 184, -40, 28, false, 'in']]],
    'sport-d': [130, 180, [['b', 132, 118, 174, -102, 32, true], ['f', 116, 126, 174, -128, 26, true], ['m', 54, 108, 158, -118, 33, true]]],
    'progres-g': [110, 170, [['f', 132, 12, 164, -80, 35, false], ['m', 48, 28, 146, -66, 36, false, 'in'], ['f', 76, 6, 164, -46, 37, false, 'in']]],
    'progres-d': [120, 210, [['b', 150, 112, 204, -98, 38, true], ['f', 130, 118, 204, -122, 39, true], ['b', 62, 100, 204, -112, 40, true, 'in']]],
  };
  const img = {}, url = (c) => c.toDataURL('image/webp', 0.86);
  for (const [n, l] of Object.entries(BACK)) img['onglet-' + n] = url(layer(0, H, (g) => lay(g, l), 2));
  for (const [n, [w, h, l]] of Object.entries(GROUND)) { const [c, g] = mk(w, h); lay(g, l); g.clearRect(0, h - 6, w, 6); img['sol-' + n] = url(c); }
  return img;
}
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  p.on('pageerror', (e) => { throw e; });
  await p.setContent(`<script>${fs.readFileSync(path.join(root, 'scripts/intro/art.js'), 'utf8')}</script>`);
  const img = await p.evaluate(`(${draw})()`);
  await b.close();
  for (const [n, u] of Object.entries(img)) { const buf = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(out, n + '.webp'), buf); console.log(n, Math.round(buf.length / 1024), 'Ko'); }
})();
