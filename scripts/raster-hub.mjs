// Dessins des grosses tuiles des accueils Sport et Progrès, pré-rendus en PNG (3x) dans assets/hub.
// Usage : node scripts/raster-hub.mjs  (à relancer quand un dessin change). Une seule lumière : en haut à droite.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { Resvg } = createRequire(import.meta.url)('@resvg/resvg-js');
mkdirSync('assets/hub', { recursive: true });
const W = 170, H = 100;
// Les neuf dessins sont rangés dans une seule planche (3 x 3) : EAS Update refuse plus de 1000 fichiers par mise à jour.
const SHEET = ['creer', 'seances', 'recup', 'semaine', 'chiffres', 'poids', 'nutrition', 'sommeil', 'force'];
const parts = {};
const render = (name, body) => { parts[name] = body; };
const DEFS = `<defs>
  <linearGradient id="st" x1="0" x2="1" y1="1" y2="0"><stop offset="0" stop-color="#23262e"/><stop offset=".4" stop-color="#5b6170"/><stop offset=".78" stop-color="#dfe2f0"/><stop offset="1" stop-color="#8b90a1"/></linearGradient>
  <linearGradient id="stv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e4e7f3"/><stop offset=".25" stop-color="#9aa0b2"/><stop offset=".7" stop-color="#3a3f4d"/><stop offset="1" stop-color="#1c1f27"/></linearGradient>
  <linearGradient id="dg" x1="0" x2="1" y1="1" y2="0"><stop offset="0" stop-color="#0d0b18"/><stop offset="1" stop-color="#2a2450"/></linearGradient>
  <linearGradient id="sheen" x1="0" x2="1" y1="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity=".26"/></linearGradient>
  <radialGradient id="orb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#EFE8FF"/><stop offset="1" stop-color="#6d58c9"/></radialGradient>
  <radialGradient id="hv" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9B7BFF" stop-opacity=".34"/><stop offset="1" stop-color="#9B7BFF" stop-opacity="0"/></radialGradient>
  <radialGradient id="sh"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="bs" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter>
</defs>`;
let hid = 0;
const halo = (cx, cy, r, col = '#9B7BFF', o = 0.3) => { const id = 'hh' + hid++; return `<radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${o}"/><stop offset=".55" stop-color="${col}" stop-opacity="${o * 0.35}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient><circle cx="${cx}" cy="${cy}" r="${r * 1.5}" fill="url(#${id})"/>`; };
const shadow = (cx, cy, rx, ry = 5) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#sh)"/>`;

// 1 · Créer une séance : tablette de verre, séries allumées, bille de lumière avec un plus
render('creer', `${halo(112, 70, 24, '#EFE8FF', 0.28)}${shadow(78, 94, 38)}
<g transform="rotate(-6 78 48)">
  <rect x="48" y="8" width="64" height="82" rx="9" fill="url(#st)"/>
  <rect x="50.2" y="10.2" width="59.6" height="77.6" rx="7" fill="url(#dg)"/>
  <rect x="62" y="5" width="36" height="9" rx="4" fill="url(#stv)"/><rect x="64" y="6.4" width="32" height="1.4" rx=".7" fill="#fff" opacity=".6"/>
  ${[0, 1, 2].map((i) => `<g><circle cx="62" cy="${33 + i * 17}" r="5" fill="${i < 2 ? '#C9B8FF' : 'none'}" fill-opacity=".22" stroke="#C9B8FF" stroke-width="1.3"/>${i < 2 ? `<path d="M59.6 ${33 + i * 17} l1.8 2 l3.4 -4" stroke="#EFE8FF" stroke-width="1.5" fill="none" stroke-linecap="round"/>` : ''}
  <rect x="72" y="${31.2 + i * 17}" width="${[30, 26, 20][i]}" height="3.6" rx="1.8" fill="#F2F0F7" opacity="${0.62 - i * 0.14}"/></g>`).join('')}
  <path d="M50 10 H110 L50 60Z" fill="url(#sheen)" opacity=".5"/>
</g>
<circle cx="112" cy="70" r="16" fill="url(#orb)"/><ellipse cx="106" cy="62" rx="6" ry="3.4" fill="#fff" opacity=".7"/>
<path d="M112 62.5 v15 M104.5 70 h15" stroke="#2b2150" stroke-width="3" stroke-linecap="round"/>`);

// 2 · Mes séances : trois cartes d'acier en éventail, haltère en relief sur celle de devant
const card = (rot, o, front) => `<g transform="rotate(${rot} 85 92)" opacity="${o}">
  <rect x="55" y="12" width="60" height="76" rx="9" fill="url(#st)"/><rect x="57" y="14" width="56" height="72" rx="7.2" fill="url(#dg)"/>
  ${front ? `<ellipse cx="85" cy="42" rx="22" ry="9" fill="#E9B872" opacity=".28" filter="url(#bl)"/>
  <rect x="70" y="40" width="30" height="4.2" rx="2.1" fill="url(#stv)"/>
  <rect x="64.5" y="29" width="7" height="26" rx="2.6" fill="url(#stv)"/><rect x="98.5" y="29" width="7" height="26" rx="2.6" fill="url(#stv)"/>
  <rect x="59.6" y="34" width="5.4" height="16" rx="2.2" fill="url(#stv)"/><rect x="105" y="34" width="5.4" height="16" rx="2.2" fill="url(#stv)"/>
  <rect x="65" y="30" width="1.3" height="22" rx=".6" fill="#fff" opacity=".6"/>
  <rect x="65" y="66" width="40" height="3.2" rx="1.6" fill="#E9B872" opacity=".8"/><rect x="65" y="73" width="26" height="3.2" rx="1.6" fill="#F2F0F7" opacity=".35"/>` : ''}
  <path d="M57 14 H113 L57 62Z" fill="url(#sheen)" opacity="${front ? 0.5 : 0.25}"/></g>`;
render('seances', `${halo(85, 52, 34, '#E9B872', 0.16)}${shadow(85, 94, 40)}${card(-15, 0.55)}${card(12, 0.8)}${card(-1, 1, true)}`);

// 3 · Récupération : cadran de verre et goutte (l'arc de score est tracé par l'app par-dessus)
render('recup', `${halo(85, 50, 38, '#8FD9B6', 0.16)}${shadow(85, 92, 34, 4)}
<circle cx="85" cy="50" r="36" fill="url(#st)"/><circle cx="85" cy="50" r="34.2" fill="#0c0b14"/>
<circle cx="85" cy="50" r="30.5" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="7"/>
<circle cx="85" cy="50" r="26" fill="url(#dg)"/>
<path d="M85 32 C95 44 99 51 99 57 a14 14 0 0 1 -28 0 c0 -6 4 -13 14 -25Z" fill="#7fd2c0" opacity=".9"/>
<path d="M85 32 C95 44 99 51 99 57 a14 14 0 0 1 -28 0 c0 -6 4 -13 14 -25Z" fill="url(#sheen)"/>
<path d="M78 53 c0 -5 3 -9 6 -13" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".75"/>
<path d="M18 4 h134 v8 h-134z" fill="none"/>`);

// 4 · Ma semaine : rail d'acier avec sept alvéoles (les jours allumés sont ajoutés par l'app)
render('semaine', `${shadow(85, 70, 72, 6)}
<rect x="6" y="32" width="158" height="30" rx="15" fill="url(#st)"/><rect x="7.6" y="33.6" width="154.8" height="26.8" rx="13.4" fill="#0c0b14"/>
<rect x="9" y="35" width="152" height="12" rx="6" fill="url(#sheen)" opacity=".5"/>
${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${23 + i * 20.7}" cy="47" r="9" fill="#05040a"/><circle cx="${23 + i * 20.7}" cy="47" r="9" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width=".9"/><path d="M${14.5 + i * 20.7} 49 a8.6 8.6 0 0 0 17 0" stroke="#fff" stroke-opacity=".14" fill="none" stroke-width=".8"/>`).join('')}`);

// 5 · Mes chiffres : cadran gradué avec trois colonnes de verre (l'arc du score est tracé par l'app)
render('chiffres', `${halo(85, 50, 38, '#C9B8FF', 0.16)}${shadow(85, 92, 34, 4)}
<circle cx="85" cy="50" r="36" fill="url(#st)"/><circle cx="85" cy="50" r="34.2" fill="#0c0b14"/>
${Array.from({ length: 28 }, (_, i) => { const a = (135 + (270 * i) / 27) * Math.PI / 180, r0 = 26, r1 = i % 3 === 0 ? 22 : 24; return `<line x1="${85 + r0 * Math.cos(a)}" y1="${50 + r0 * Math.sin(a)}" x2="${85 + r1 * Math.cos(a)}" y2="${50 + r1 * Math.sin(a)}" stroke="#fff" stroke-opacity=".28" stroke-width=".9"/>`; }).join('')}
${[[72, 16], [83, 26], [94, 20]].map(([x, h]) => `<rect x="${x}" y="${66 - h}" width="8" height="${h}" rx="3" fill="#C9B8FF" opacity=".85"/><rect x="${x}" y="${66 - h}" width="8" height="${h}" rx="3" fill="url(#sheen)"/><rect x="${x + 1.3}" y="${67 - h}" width="1.6" height="${h - 3}" rx=".8" fill="#fff" opacity=".55"/>`).join('')}`);

// 6 · Poids : pèse-personne d'acier et de verre, vu de trois quarts
render('poids', `${halo(88, 56, 40, '#BCD9F5', 0.16)}${shadow(86, 84, 56, 7)}
<path d="M30 56 L86 40 L142 56 L86 76Z" fill="#0b0a12"/><path d="M30 56 L86 76 L86 82 L30 62Z" fill="#1a1c24"/><path d="M142 56 L86 76 L86 82 L142 62Z" fill="#2b2e38"/>
<path d="M30 56 L86 40 L142 56 L86 76Z" fill="none" stroke="url(#st)" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M40 56 L86 43 L132 56 L86 72Z" fill="url(#dg)"/>
<path d="M60 50 L86 43 L112 50 L86 56Z" fill="#BCD9F5" opacity=".16"/>
<path d="M70 55 L86 50.5 L102 55 L86 60Z" fill="#0b0a12" stroke="#BCD9F5" stroke-opacity=".55" stroke-width=".8"/>
<path d="M76 55 L86 52.4 L96 55 L86 58Z" fill="#BCD9F5" opacity=".75" filter="url(#bs)"/>
<path d="M48 55 L86 44 L92 45.6 L52 58Z" fill="#fff" opacity=".1"/>`);

// 8 · Nutrition : assiette en perspective, trois aliments aux couleurs des macronutriments, couverts d'acier
render('nutrition', `${halo(86, 54, 42, '#E9A35E', 0.14)}${shadow(86, 82, 54, 7)}
<ellipse cx="86" cy="58" rx="52" ry="25" fill="#07060c"/><ellipse cx="86" cy="54" rx="52" ry="25" fill="url(#st)"/><ellipse cx="86" cy="55" rx="48" ry="22.4" fill="#16132a"/>
<ellipse cx="86" cy="56" rx="37" ry="16" fill="#0e0c1c" stroke="#fff" stroke-opacity=".09"/>
<ellipse cx="72" cy="54" rx="11" ry="6" fill="#8FD9B6"/><ellipse cx="69" cy="51.5" rx="6" ry="2.4" fill="#d7f5e6" opacity=".7"/><ellipse cx="78" cy="56" rx="7" ry="3.6" fill="#4fa584"/>
<ellipse cx="99" cy="51" rx="11" ry="6.6" fill="#F08A6C"/><ellipse cx="96.5" cy="48.6" rx="6" ry="2.4" fill="#ffd0c2" opacity=".6"/>
<ellipse cx="88" cy="62" rx="12" ry="5.6" fill="#E9B872"/>${[[82, 61], [86, 63], [91, 61], [95, 63], [88, 60]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="1" fill="#fff4d4" opacity=".8"/>`).join('')}
<path d="M18 22 L18 54 M14 22 v12 a4 4 0 0 0 8 0 v-12 M18 22" stroke="url(#stv)" stroke-width="2.4" fill="none" stroke-linecap="round" transform="translate(-4 8)"/>
<path d="M152 24 c-7 2 -9 14 -6 26 l3 22 l3 -22 c3 -12 2 -24 0 -26z" fill="url(#stv)" transform="translate(4 0)"/>`);

// 9 · Sommeil : croissant lunaire en volume, halo, étoiles
render('sommeil', `${halo(86, 48, 38, '#B9A3FF', 0.3)}
<defs><mask id="cr"><rect width="170" height="100" fill="#000"/><circle cx="86" cy="50" r="31" fill="#fff"/><circle cx="101" cy="40" r="26" fill="#000"/></mask>
<radialGradient id="mn" cx=".3" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#E4DAFF"/><stop offset="1" stop-color="#5b45a8"/></radialGradient></defs>
<g mask="url(#cr)"><circle cx="86" cy="50" r="31" fill="url(#mn)"/><circle cx="70" cy="56" r="4" fill="#3b2a78" opacity=".28"/><circle cx="76" cy="68" r="2.6" fill="#3b2a78" opacity=".25"/><circle cx="68" cy="40" r="2.2" fill="#3b2a78" opacity=".22"/></g>
${[[121, 24, 3.4], [138, 52, 2.4], [30, 30, 2.6], [40, 74, 1.8], [128, 78, 2]].map(([x, y, r]) => `<path d="M${x} ${y - r * 2} L${x + r * 0.5} ${y - r * 0.5} L${x + r * 2} ${y} L${x + r * 0.5} ${y + r * 0.5} L${x} ${y + r * 2} L${x - r * 0.5} ${y + r * 0.5} L${x - r * 2} ${y} L${x - r * 0.5} ${y - r * 0.5}Z" fill="#F2F0F7"/>`).join('')}`);

// 10 · Force : barre olympique et disques d'acier, filet ambre sur la tranche
const plate = (x, h, w = 9) => `<rect x="${x}" y="${50 - h / 2}" width="${w}" height="${h}" rx="3" fill="#E9B872"/><rect x="${x + 1}" y="${50 - h / 2 + 0.5}" width="${w - 1.6}" height="${h - 1}" rx="2.6" fill="url(#stv)"/><rect x="${x + 1.8}" y="${50 - h / 2 + 3}" width="1.6" height="${h - 6}" rx=".8" fill="#fff" opacity=".55"/>`;
render('force', `${halo(85, 52, 44, '#E9B872', 0.13)}${shadow(85, 88, 64, 6)}
<rect x="10" y="48" width="150" height="4.6" rx="2.3" fill="url(#stv)"/><rect x="10" y="48.6" width="150" height="1" fill="#fff" opacity=".5"/>
${plate(24, 66)}${plate(34, 52)}${plate(44, 36)}${plate(117, 36)}${plate(127, 52)}${plate(137, 66)}
<rect x="55" y="45.6" width="6" height="9.4" rx="1.6" fill="url(#st)"/><rect x="109" y="45.6" width="6" height="9.4" rx="1.6" fill="url(#st)"/>`);

// Les lueurs dépassaient la cellule et laissaient un rectangle visible : un fondu sur les quatre bords les éteint avant le bord.
const FADE = `<linearGradient id="fx"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".07" stop-color="#fff"/><stop offset=".93" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="fy" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".09" stop-color="#fff"/><stop offset=".91" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="mx" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#fx)"/></mask>
<mask id="my" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#fy)"/></mask>`;
const cell = (n, i) => `<svg x="${(i % 3) * W}" y="${Math.floor(i / 3) * H}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="hidden">${DEFS}<defs>${FADE}</defs><g mask="url(#my)"><g mask="url(#mx)">${parts[n]}</g></g></svg>`;
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W * 3} ${H * 3}" width="${W * 3}" height="${H * 3}">${SHEET.map(cell).join('')}</svg>`;
const png = new Resvg(sheet, { fitTo: { mode: 'zoom', value: 3 } }).render().asPng();
writeFileSync('assets/hub/planche.png', png); console.log('planche', Math.round(png.length / 1024), 'Ko');
