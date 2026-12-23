// Dessins de la boutique et des tuiles de l'onglet Sport, pré-rendus en PNG (3x) dans assets/shop.
// Usage : node scripts/raster-shop.mjs  (à relancer quand un dessin change)
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { Resvg } = createRequire(import.meta.url)('@resvg/resvg-js');
mkdirSync('assets/shop', { recursive: true });

const render = (name, svg, zoom = 3) => {
  const png = new Resvg(svg, { fitTo: { mode: 'zoom', value: zoom }, font: { fontFiles: ['assets/fonts/HolmosDisplay-Medium.ttf'], loadSystemFonts: false, defaultFontFamily: 'Holmos Display' } }).render().asPng();
  writeFileSync(`assets/shop/${name}.png`, png);
  console.log(name, Math.round(png.length / 1024), 'Ko');
};
// tirage pseudo-aléatoire fixe : le dessin est identique à chaque rendu
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** Flacon posé sur y = 140, dans une case de 100 × 150. Une seule source de lumière : en haut à droite. */
function flacon({ w, h, cap, capW, r = 10, shoulder = 0, color, deep, fill, content, sym, seed = 7 }) {
  const x = 50 - w / 2, X = 50 + w / 2, B = 140, T = B - h, cx = 50 - capW / 2, rnd = rng(seed);
  const body = shoulder
    ? `M${cx + 2} ${T} H${cx + capW - 2} C${cx + capW - 2} ${T + shoulder * 0.7} ${X} ${T + shoulder * 0.5} ${X} ${T + shoulder + 6} V${B - r} Q${X} ${B} ${X - r} ${B} H${x + r} Q${x} ${B} ${x} ${B - r} V${T + shoulder + 6} C${x} ${T + shoulder * 0.5} ${cx + 2} ${T + shoulder * 0.7} ${cx + 2} ${T}Z`
    : `M${x + r * 0.6} ${T} H${X - r * 0.6} Q${X} ${T} ${X} ${T + r * 0.6} V${B - r} Q${X} ${B} ${X - r} ${B} H${x + r} Q${x} ${B} ${x} ${B - r} V${T + r * 0.6} Q${x} ${T} ${x + r * 0.6} ${T}Z`;
  const top = B - h * fill;
  let inside = '';
  if (content === 'poudre') {
    inside = `<path d="M${x} ${top + 3} Q${50 - w * 0.2} ${top - 4} ${50 + w * 0.1} ${top + 1} T${X} ${top - 1} V${B} H${x}Z" fill="url(#mat)"/>`;
    for (let i = 0; i < 70; i++) inside += `<circle cx="${(x + rnd() * w).toFixed(1)}" cy="${(top + 5 + rnd() * (B - top - 6)).toFixed(1)}" r="${(0.3 + rnd() * 0.5).toFixed(2)}" fill="#fff" opacity="${(0.08 + rnd() * 0.2).toFixed(2)}"/>`;
  } else if (content === 'liquide') {
    inside = `<rect x="${x}" y="${top}" width="${w}" height="${B - top}" fill="url(#mat)"/><ellipse cx="50" cy="${top}" rx="${w / 2}" ry="2.2" fill="#fff" opacity=".35"/>`;
  } else {
    inside = `<rect x="${x}" y="${top + 4}" width="${w}" height="${B - top}" fill="${deep}" opacity=".7"/>`;
    const long = content === 'gelules';
    for (let y = B - 4; y > top; y -= long ? 5.2 : 6) for (let k = x + 3; k < X; k += long ? 11 : 8.6) {
      const a = (rnd() * 70 - 35).toFixed(0), px = (k + rnd() * 3).toFixed(1), py = (y + rnd() * 2).toFixed(1);
      inside += `<g transform="translate(${px} ${py}) rotate(${a})"><rect x="-5" y="-2.5" width="${long ? 10 : 8.4}" height="${long ? 4.6 : 5.6}" rx="2.6" fill="${color}"/>${long ? '<path d="M0 -2.5 H2.5 A2.4 2.3 0 0 1 2.5 2.1 H0Z" fill="#fff" opacity=".55"/>' : ''}<rect x="-3.4" y="-1.7" width="5" height="1.1" rx=".55" fill="#fff" opacity=".6"/></g>`;
    }
  }
  const lh = Math.min(34, h * 0.4), ly = B - h * 0.5 - lh / 2 + (shoulder ? 7 : 2), fs = Math.min(lh * 0.62, w * 0.42);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150" width="100" height="150"><defs>
  <clipPath id="b"><path d="${body}"/></clipPath>
  <linearGradient id="mat" x1="0" x2="1" y1=".6" y2="0"><stop offset="0" stop-color="${deep}"/><stop offset=".7" stop-color="${color}"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient>
  <linearGradient id="vol" x1="0" x2="1"><stop offset="0" stop-color="#05040A" stop-opacity=".72"/><stop offset=".3" stop-color="#05040A" stop-opacity=".12"/><stop offset=".72" stop-color="#fff" stop-opacity=".02"/><stop offset=".93" stop-color="#EDE6FF" stop-opacity=".3"/><stop offset="1" stop-color="#EDE6FF" stop-opacity=".06"/></linearGradient>
  <linearGradient id="gl" x1="0" x2="1" y1="1" y2="0"><stop offset="0" stop-color="#151a22"/><stop offset="1" stop-color="#3a3f52"/></linearGradient>
  <linearGradient id="st" x1="0" x2="1"><stop offset="0" stop-color="#23262e"/><stop offset=".35" stop-color="#565c6a"/><stop offset=".74" stop-color="#d9dcea"/><stop offset=".86" stop-color="#8b90a1"/><stop offset="1" stop-color="#3b3f4b"/></linearGradient>
  <linearGradient id="lb" x1="0" x2="1"><stop offset="0" stop-color="#0b0a10"/><stop offset=".75" stop-color="#1d1a28"/><stop offset="1" stop-color="#2d2840"/></linearGradient>
  <linearGradient id="rim" x1="0" x2="1" y1="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".6" stop-color="#DCD2FF" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>
  <radialGradient id="sh"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="46" cy="${B + 1}" rx="${w * 0.66}" ry="5" fill="url(#sh)"/>
  <g clip-path="url(#b)"><rect width="100" height="150" fill="url(#gl)"/>${inside}
    <rect x="${x}" y="${ly}" width="${w}" height="${lh}" fill="url(#lb)"/><rect x="${x}" y="${ly}" width="${w}" height=".8" fill="${color}" opacity=".9"/><rect x="${x}" y="${ly + lh - 0.8}" width="${w}" height=".8" fill="${color}" opacity=".35"/>
    <text x="50" y="${ly + lh / 2 + fs * 0.35}" font-family="Holmos Display" font-size="${fs}" text-anchor="middle" fill="#F2F0F7">${sym}</text>
    <rect x="${x}" y="${T}" width="${w}" height="${h}" fill="url(#vol)"/>
    <rect x="${X - w * 0.13}" y="${T + shoulder + 7}" width="1.8" height="${h - shoulder - 18}" rx=".9" fill="#fff" opacity=".6"/>
    <rect x="${x + 2.4}" y="${T + shoulder + 9}" width=".9" height="${h - shoulder - 22}" rx=".45" fill="#8FD9B6" opacity=".4"/></g>
  <path d="${body}" fill="none" stroke="url(#rim)" stroke-width=".9"/>
  <rect x="${cx}" y="${T - cap}" width="${capW}" height="${cap + 1}" rx="2.6" fill="url(#st)"/>
  ${Array.from({ length: Math.floor(capW / 3) - 1 }, (_, i) => `<rect x="${cx + 3 + i * 3}" y="${T - cap + 3.4}" width=".7" height="${cap - 5}" fill="#07060b" opacity=".34"/>`).join('')}
  <rect x="${cx + 1.4}" y="${T - cap + 0.5}" width="${capW - 2.8}" height="1.1" rx=".55" fill="#fff" opacity=".6"/></svg>`;
}
const FLACONS = {
  creatine: { w: 58, h: 66, cap: 13, capW: 62, r: 8, color: '#DCE6F5', deep: '#66748c', fill: 0.8, content: 'poudre', sym: 'Cr', seed: 11 },
  whey: { w: 68, h: 98, cap: 15, capW: 60, r: 11, color: '#C9B8FF', deep: '#5b45a8', fill: 0.84, content: 'poudre', sym: 'Wh', seed: 23 },
  vitd: { w: 36, h: 56, cap: 16, capW: 20, r: 7, shoulder: 10, color: '#F6C77C', deep: '#8a5a22', fill: 0.68, content: 'liquide', sym: 'D3', seed: 5 },
  omega3: { w: 46, h: 72, cap: 13, capW: 34, r: 9, shoulder: 9, color: '#F2B45E', deep: '#6e4316', fill: 0.74, content: 'perles', sym: 'O3', seed: 41 },
  magnesium: { w: 48, h: 78, cap: 13, capW: 36, r: 9, shoulder: 9, color: '#8FD9B6', deep: '#1f5a43', fill: 0.76, content: 'gelules', sym: 'Mg', seed: 17 },
  casein: { w: 62, h: 86, cap: 14, capW: 56, r: 10, color: '#BCD9F5', deep: '#3c628a', fill: 0.82, content: 'poudre', sym: 'Cs', seed: 31 },
  autre: { w: 46, h: 68, cap: 13, capW: 34, r: 9, shoulder: 9, color: '#B9A3FF', deep: '#3b2a78', fill: 0.72, content: 'gelules', sym: '', seed: 13 },
};
for (const [k, o] of Object.entries(FLACONS)) render(k, flacon(o), 3.4);

// Intérieur de la vitrine : néon froid en haut, fond de serre dans l'ombre, tablette d'acier et son reflet.
const leaf = (x, y, s, a, o) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" opacity="${o}"><path d="M0 0 C10 -16 12 -38 0 -56 C-12 -38 -10 -16 0 0Z" fill="#1f4a3a"/><path d="M0 0 V-52" stroke="#4c9a7c" stroke-width=".8"/>${[[10, 6], [19, 7], [28, 6], [37, 4]].map(([y2, d]) => `<path d="M0 -${y2} L${d} -${y2 + d} M0 -${y2} L-${d} -${y2 + d}" stroke="#4c9a7c" stroke-width=".5"/>`).join('')}</g>`;
render('vitrine', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 170" width="340" height="170"><defs>
  <linearGradient id="bg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1b1828"/><stop offset=".55" stop-color="#110f19"/><stop offset="1" stop-color="#0c0b12"/></linearGradient>
  <radialGradient id="lt" cx=".62" cy="0" r=".95"><stop offset="0" stop-color="#E9E0FF" stop-opacity=".5"/><stop offset=".4" stop-color="#9B7BFF" stop-opacity=".15"/><stop offset="1" stop-color="#9B7BFF" stop-opacity="0"/></radialGradient>
  <linearGradient id="sh" x1="0" x2="1"><stop offset="0" stop-color="#3a3f4b"/><stop offset=".62" stop-color="#cfd3e2"/><stop offset="1" stop-color="#5a606e"/></linearGradient>
  <linearGradient id="fr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4a4f5c"/><stop offset="1" stop-color="#1c1e26"/></linearGradient>
  <linearGradient id="un" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
  <rect width="340" height="170" fill="url(#bg)"/>
  ${[57, 113, 170, 227, 283].map((x) => `<rect x="${x}" width=".8" height="132" fill="#fff" opacity=".045"/>`).join('')}
  ${leaf(14, 134, 1.5, 14, 0.75)}${leaf(4, 138, 1.25, 44, 0.6)}${leaf(328, 136, 1.7, -12, 0.55)}${leaf(338, 134, 1.2, -46, 0.5)}
  <rect width="340" height="170" fill="url(#lt)"/>
  <rect x="70" y="3" width="200" height="2.6" rx="1.3" fill="#F6F1FF"/><rect x="58" y="0" width="224" height="3" fill="#6d7382"/>
  <rect y="130" width="340" height="5" fill="url(#sh)"/><rect y="130" width="340" height=".8" fill="#fff" opacity=".7"/>
  <rect y="135" width="340" height="35" fill="url(#fr)"/><rect y="135" width="340" height="9" fill="url(#un)"/></svg>`);

// Finisher : trois couches de flamme, animées séparément dans l'app.
const flame = (d, a, b, blur) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90" width="90" height="90"><defs><linearGradient id="f" x1="0" x2="0" y1="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><filter id="g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${blur}"/></filter></defs><path d="${d}" fill="url(#f)" filter="url(#g)"/></svg>`;
const F1 = 'M45 82 C24 82 15 68 19 52 C22 41 30 37 30 24 C38 29 41 36 41 43 C46 35 48 22 43 8 C60 18 74 38 73 56 C72 72 62 82 45 82Z';
const F2 = 'M46 82 C32 82 26 72 29 61 C31 53 37 50 38 41 C43 45 45 50 45 54 C50 48 52 40 50 31 C60 40 65 51 64 62 C63 74 57 82 46 82Z';
const F3 = 'M46 82 C38 82 35 76 37 69 C39 63 44 60 46 52 C52 59 56 64 55 71 C54 78 51 82 46 82Z';
render('flamme-halo', flame(F1, '#F08A6C', '#F08A6C', 7));
render('flamme-1', flame(F1, '#F08A6C', '#8f3326', 0.4));
render('flamme-2', flame(F2, '#FFC49B', '#F08A6C', 0.5));
render('flamme-3', flame(F3, '#FFFFFF', '#FFE3CB', 0.8));

// Page Finishers : une même flamme blanche en trois tailles et son halo, teintés à l'affichage (tintColor) selon le finisher.
const F4 = 'M50 6C54 28 82 42 82 76C82 100 68 116 50 116C32 116 18 100 18 76C18 58 30 52 33 36C40 42 43 50 43 58C50 46 52 26 50 6Z';
const blanche = (extra, blur, o) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -10 140 150" width="140" height="150"><defs><linearGradient id="f" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${o}"/><stop offset=".65" stop-color="#fff"/></linearGradient><filter id="g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${blur}"/></filter></defs><path d="${F4}" fill="url(#f)" ${extra}/></svg>`;
render('flamme-teinte', blanche('', 0.1, 0.35), 5);
render('flamme-teinte-halo', blanche('filter="url(#g)"', 10, 1), 1.5);
