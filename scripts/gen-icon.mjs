// Icône de Holmos : Olos tracé à la plume (pleins et déliés).
// Usage : node scripts/gen-icon.mjs   (Playwright requis, comme les scripts raster-*)
// Écrit assets/icon.png, adaptive-icon.png, monochrome-icon.png, splash-icon.png, notification-icon.png
// et le petit symbole Android de la séance (ic_holmos_session.xml).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VIOLET = '#5B2FE0'; // aussi dans app.json (adaptiveIcon.backgroundColor, expo-notifications)
const LUNE = '#F1EDFB';

// Tracés dans un repère 1024 x 1024 : le grand trait fait le tour, le second ferme la pointe.
const TOUR = [
  [[296, 360], [236, 430], [212, 506], [212, 592]],
  [[212, 592], [212, 756], [344, 864], [512, 864]],
  [[512, 864], [682, 864], [810, 756], [810, 596]],
  [[810, 596], [810, 500], [762, 430], [700, 368]],
  [[700, 368], [634, 302], [588, 240], [590, 136]],
];
const MECHE = [[[590, 136], [462, 184], [376, 292], [366, 462]]];
// Version pleine : les traits fins se perdent à la taille des notifications.
const FLAMME = 'M584 146 C578 240 634 300 700 362 C766 426 800 500 800 592 C800 752 672 866 512 866 C352 866 224 752 224 592 C224 510 254 440 306 384 C318 412 338 430 366 436 C374 306 444 204 584 146 Z';

const point = ([a, b, c, d], t) => {
  const u = 1 - t;
  return [0, 1].map((k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]);
};

/** Contour plein d'un trait de plume : fin dans l'axe du bec (-45°), effilé aux deux bouts. */
function trait(segments, { fin, plein, debut, bout, pointe0, pointe1 }) {
  const N = 60;
  const p = [];
  segments.forEach((s, i) => { for (let j = i ? 1 : 0; j <= N; j++) p.push(point(s, j / N)); });
  const longueur = [0];
  for (let i = 1; i < p.length; i++) longueur.push(longueur[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const total = longueur[longueur.length - 1];
  const gauche = [];
  const droite = [];
  p.forEach(([x, y], i) => {
    const a0 = p[Math.max(0, i - 1)];
    const a1 = p[Math.min(p.length - 1, i + 1)];
    const angle = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]);
    const t = longueur[i] / total;
    let k = 1;
    if (t < debut) k = pointe0 + (1 - pointe0) * Math.sin((t / debut) * (Math.PI / 2));
    if (t > 1 - bout) k = Math.min(k, pointe1 + (1 - pointe1) * Math.sin(((1 - t) / bout) * (Math.PI / 2)));
    const w = ((fin + (plein - fin) * Math.sin(angle + Math.PI / 4) ** 2) * k) / 2;
    gauche.push([x - Math.sin(angle) * w, y + Math.cos(angle) * w]);
    droite.push([x + Math.sin(angle) * w, y - Math.cos(angle) * w]);
  });
  return `M${[...gauche, ...droite.reverse()].map((q) => q.map((v) => v.toFixed(1)).join(' ')).join(' L')} Z`;
}

const oeil = (x, y, w, h) => `<path transform="translate(${x} ${y}) rotate(8)" d="M0 ${-h / 2} C${w * 0.75} ${-h / 2} ${w * 0.6} ${h / 2} 0 ${h / 2} C${-w * 0.6} ${h / 2} ${-w * 0.75} ${-h / 2} 0 ${-h / 2} Z"/>`;
const plume = (couleur) => `<g fill="${couleur}">
  <path d="${trait(TOUR, { fin: 44, plein: 104, debut: 0.16, bout: 0.26, pointe0: 0.04, pointe1: 0.03 })}"/>
  <path d="${trait(MECHE, { fin: 62, plein: 88, debut: 0.55, bout: 0.4, pointe0: 0.03, pointe1: 0.05 })}"/>
  ${oeil(470, 618, 66, 146)}${oeil(620, 618, 66, 146)}</g>`;

const pilule = (x, y, w, h) => `M${x} ${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h - w / 2} A${w / 2} ${w / 2} 0 0 1 ${x} ${y + h - w / 2} Z`;
const PLEIN = `${FLAMME} ${pilule(420, 526, 80, 160)} ${pilule(580, 526, 80, 160)}`;

// Android ne montre que les 72 dp centraux d'un avant-plan de 108 dp.
const zoneVisible = (dessin) => `<g transform="translate(512 512) scale(${72 / 108}) translate(-512 -512)">${dessin}</g>`;
const FICHIERS = [
  ['icon.png', 1024, `<rect width="1024" height="1024" fill="${VIOLET}"/>${plume(LUNE)}`],
  ['adaptive-icon.png', 1024, zoneVisible(plume(LUNE))],
  ['monochrome-icon.png', 1024, zoneVisible(plume('#FFFFFF'))],
  ['splash-icon.png', 1024, plume(LUNE)],
  ['notification-icon.png', 96, `<g transform="translate(512 512) scale(1.25) translate(-512 -506)"><path fill="#FFFFFF" fill-rule="evenodd" d="${PLEIN}"/></g>`],
];

const navigateur = await chromium.launch();
for (const [nom, taille, dessin] of FICHIERS) {
  const page = await navigateur.newPage({ viewport: { width: taille, height: taille } });
  await page.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${taille}" height="${taille}">${dessin}</svg>`);
  await page.screenshot({ path: join(ROOT, 'assets', nom), omitBackground: nom !== 'icon.png' });
  await page.close();
}
await navigateur.close();

writeFileSync(join(ROOT, 'modules/holmos-media/android/src/main/res/drawable/ic_holmos_session.xml'), `<!-- Olos plein, généré par scripts/gen-icon.mjs -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
  android:width="24dp" android:height="24dp" android:viewportWidth="1024" android:viewportHeight="1024">
  <group android:pivotX="512" android:pivotY="506" android:scaleX="1.25" android:scaleY="1.25" android:translateY="6">
    <path android:fillColor="#FFFFFFFF" android:fillType="evenOdd"
      android:pathData="${PLEIN}" />
  </group>
</vector>
`);
