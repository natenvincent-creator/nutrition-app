// Décors en volume des sous-pages de Progrès, dessinés en SVG et pré-rendus en webp (3x) dans assets/progres.
// Usage : node scripts/progres/render.cjs   Repère : 390 de large. Une seule lumière, en haut à droite.
// Les valeurs (arcs, niveaux, disques, lune) sont posées par-dessus dans src/progress/decors.tsx, avec les mêmes repères.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../assets/progres');

const DEFS = `
<linearGradient id="st" x1="0" x2="1" y1="1" y2="0"><stop offset="0" stop-color="#23262e"/><stop offset=".4" stop-color="#5b6170"/><stop offset=".78" stop-color="#dfe2f0"/><stop offset="1" stop-color="#8b90a1"/></linearGradient>
<linearGradient id="tube" x1="0" x2="1"><stop offset="0" stop-color="#16181e"/><stop offset=".22" stop-color="#4a4f5d"/><stop offset=".62" stop-color="#c9cddc"/><stop offset=".74" stop-color="#f2f3fa"/><stop offset=".86" stop-color="#7b8091"/><stop offset="1" stop-color="#22252d"/></linearGradient>
<linearGradient id="bar" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6d7282"/><stop offset=".22" stop-color="#eef0f8"/><stop offset=".48" stop-color="#9aa0b2"/><stop offset="1" stop-color="#1c1f27"/></linearGradient>
<linearGradient id="shelf" x1="0" x2="1"><stop offset="0" stop-color="#3b3e49"/><stop offset=".55" stop-color="#8b90a1"/><stop offset=".82" stop-color="#e6e8f3"/><stop offset="1" stop-color="#6a6f7f"/></linearGradient>
<linearGradient id="face" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3a3d49"/><stop offset=".12" stop-color="#23252e"/><stop offset="1" stop-color="#14151b"/></linearGradient>
<radialGradient id="glass" cx=".66" cy=".26" r=".95"><stop offset="0" stop-color="#2b2452"/><stop offset=".45" stop-color="#15112a"/><stop offset="1" stop-color="#07060d"/></radialGradient>
<radialGradient id="sh"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<linearGradient id="gv" x1="0" x2="1"><stop offset="0" stop-color="#05040a" stop-opacity=".72"/><stop offset=".16" stop-color="#05040a" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".84" stop-color="#05040a" stop-opacity=".14"/><stop offset="1" stop-color="#05040a" stop-opacity=".6"/></linearGradient>
<linearGradient id="hl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".35" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient>
<linearGradient id="rim" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#9aa0b2" stop-opacity=".7"/><stop offset=".5" stop-color="#eceefa" stop-opacity=".95"/><stop offset="1" stop-color="#6a6f7f" stop-opacity=".6"/></linearGradient>
<filter id="b2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="b5" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="b12" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 -.18"/></filter>`;
const shadow = (cx, cy, rx, ry, o = 1) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#sh)" opacity="${o}"/>`;
const pt = (cx, cy, r, a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
const arc = (cx, cy, r, a, b) => { const p = pt(cx, cy, r, a), q = pt(cx, cy, r, b); return `M${p}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${q}`; };
/** Tablette d'acier vue de face, avec son arête éclairée. */
const board = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#face)"/><rect x="${x}" y="${y}" width="${w}" height="3" fill="url(#shelf)"/><rect x="${x}" y="${y + h - 1}" width="${w}" height="1" fill="#000" opacity=".6"/>`;

const S = {};

/* Mes chiffres : un cadran d'atelier en acier, posé sur son pied. Centre 195,150 ; arcs dynamiques au rayon 103. */
S.cadran = [306, () => {
  const cx = 195, cy = 150;
  const ticks = Array.from({ length: 101 }, (_, i) => { const a = 135 + i * 2.7, big = i % 10 === 0, p = pt(cx, cy, 89, a), q = pt(cx, cy, big ? 79 : 84, a); return `<path d="M${p}L${q}" stroke="#fff" stroke-opacity="${big ? 0.62 : 0.24}" stroke-width="${big ? 1.7 : 1}"/>`; }).join('');
  return `
  ${shadow(cx, 302, 120, 10)}
  <path d="M150 304 L164 262 H226 L240 304Z" fill="url(#face)"/><path d="M150 304 L164 262 H226 L240 304Z" fill="url(#tube)" opacity=".5"/>
  <rect x="136" y="296" width="118" height="10" rx="3" fill="url(#shelf)"/><rect x="136" y="300" width="118" height="6" fill="#0d0e13" opacity=".55"/>
  <circle cx="${cx}" cy="${cy}" r="140" fill="#000" opacity=".5" filter="url(#b5)"/>
  <circle cx="${cx}" cy="${cy}" r="138" fill="url(#st)"/><circle cx="${cx}" cy="${cy}" r="138" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1"/>
  <circle cx="${cx}" cy="${cy}" r="131" fill="#101117"/><circle cx="${cx}" cy="${cy}" r="131" fill="none" stroke="url(#st)" stroke-width="2.4" transform="rotate(180 ${cx} ${cy})"/>
  <circle cx="${cx}" cy="${cy}" r="123" fill="url(#st)" transform="rotate(180 ${cx} ${cy})"/><circle cx="${cx}" cy="${cy}" r="120" fill="url(#glass)"/>
  <path d="${arc(cx, cy, 103, 135, 405)}" stroke="#000" stroke-opacity=".6" stroke-width="19" fill="none" stroke-linecap="round"/>
  <path d="${arc(cx, cy, 103, 135, 405)}" stroke="#2a2740" stroke-width="16" fill="none" stroke-linecap="round"/>
  ${ticks}
  <circle cx="${cx}" cy="${cy}" r="70" fill="#0a0813" opacity=".55"/><circle cx="${cx}" cy="${cy}" r="70" fill="none" stroke="#fff" stroke-opacity=".09"/>
  <clipPath id="cf"><circle cx="${cx}" cy="${cy}" r="120"/></clipPath>
  <g clip-path="url(#cf)"><path d="M150 20 Q260 26 312 118 L330 40 L240 0Z" fill="#fff" opacity=".07"/><ellipse cx="238" cy="66" rx="56" ry="17" fill="#fff" opacity=".09" transform="rotate(32 238 66)" filter="url(#b5)"/></g>
  ${[45, 135, 225, 315].map((a) => { const [x, y] = pt(cx, cy, 134.4, a); return `<circle cx="${x}" cy="${y}" r="2.6" fill="#15171d"/><circle cx="${x + 0.5}" cy="${y - 0.6}" r="1.5" fill="#c9cddc"/>`; }).join('')}`;
}];

/* Corps : une sculpture d'acier sombre dans une vitrine cylindrique. Corps en 195 ± 67, y 34 → 339 (échelle 1,12). */
S.vitrine = [372, () => {
  const src = fs.readFileSync(path.join(__dirname, '../../src/sport/BodyMap.tsx'), 'utf8');
  const js = src.slice(src.indexOf('const f1'), src.indexOf('const BACK:')).replace(/type P = .*;/g, '').replace(/: Partial<Record<MuscleKey, string>>/g, '').replace(/\(ps: P\[\]\): P\[\]/g, '(ps)').replace(/\(ps: P\[\]\)/g, '(ps)').replace(/\(i: number\)/g, '(i)').replace(/\(x: number\)/g, '(x)').replace(/const HALF: P\[\]/, 'const HALF');
  const { OUTLINE, HEAD, FRONT } = new Function(`${js}; return { OUTLINE, HEAD, FRONT };`)();
  const muscles = Object.values(FRONT);
  const k = 1.12, tx = 195 - 60 * k, ty = 30;
  return `
  <defs>
    <linearGradient id="skin" x1="0" x2="1" y1=".2" y2="0"><stop offset="0" stop-color="#14131d"/><stop offset=".45" stop-color="#3a374a"/><stop offset=".8" stop-color="#8f8aa6"/><stop offset="1" stop-color="#c9c4dc"/></linearGradient>
    <linearGradient id="mus" gradientUnits="userSpaceOnUse" x1="20" x2="100" y1="0" y2="0"><stop offset="0" stop-color="#4c4763"/><stop offset=".5" stop-color="#7a7494"/><stop offset="1" stop-color="#d3cde8"/></linearGradient>
    <linearGradient id="cyl" x1="0" x2="1"><stop offset="0" stop-color="#cfd3e6" stop-opacity=".2"/><stop offset=".09" stop-color="#cfd3e6" stop-opacity=".04"/><stop offset=".8" stop-color="#cfd3e6" stop-opacity=".02"/><stop offset=".94" stop-color="#e8ebf8" stop-opacity=".2"/><stop offset="1" stop-color="#cfd3e6" stop-opacity=".08"/></linearGradient>
    <clipPath id="body"><path d="${OUTLINE}"/><path d="${HEAD}"/></clipPath>
    <radialGradient id="spot" cx=".5" cy=".1" r=".9"><stop offset="0" stop-color="#9B7BFF" stop-opacity=".34"/><stop offset="1" stop-color="#9B7BFF" stop-opacity="0"/></radialGradient>
  </defs>
  ${shadow(195, 366, 128, 10)}
  <rect x="106" y="20" width="178" height="326" fill="#0a0911" opacity=".62"/><rect x="106" y="20" width="178" height="326" fill="url(#spot)"/>
  <ellipse cx="195" cy="340" rx="84" ry="11" fill="#23222c"/><ellipse cx="195" cy="338" rx="84" ry="11" fill="#33313f"/><ellipse cx="195" cy="338" rx="84" ry="11" fill="none" stroke="#fff" stroke-opacity=".22"/>
  <ellipse cx="195" cy="337" rx="44" ry="5" fill="#000" opacity=".6" filter="url(#b2)"/>
  <g transform="translate(${tx} ${ty}) scale(${k})">
    <path d="${OUTLINE}" fill="url(#skin)"/><path d="${HEAD}" fill="url(#skin)"/>
    <g clip-path="url(#body)">
      <g filter="url(#b2)" opacity=".85">${muscles.map((d) => `<path d="${d}" fill="#07060c" transform="translate(-1.2 1.8)"/>`).join('')}</g>
      ${muscles.map((d) => `<path d="${d}" fill="url(#mus)"/>`).join('')}
      <g filter="url(#b2)" opacity=".5">${muscles.map((d, i) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="1.6" transform="translate(1 -1)"/>`).join('')}</g>
      ${muscles.map((d) => `<path d="${d}" fill="none" stroke="#0b0a12" stroke-opacity=".7" stroke-width=".9"/>`).join('')}
      <path d="M61.5 86 H70 M61.5 96 H70.5 M61.5 107 H70.5 M58.5 86 H50 M58.5 96 H49.5 M58.5 107 H49.5" stroke="#0b0a12" stroke-opacity=".75" stroke-width="1.3"/>
      <path d="${OUTLINE}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="7" filter="url(#b2)" transform="translate(2.4 0)"/>
    </g>
    <path d="${OUTLINE}" fill="none" stroke="url(#rim)" stroke-width=".9"/><path d="${HEAD}" fill="none" stroke="url(#rim)" stroke-width=".9"/>
  </g>
  <rect x="106" y="16" width="178" height="326" fill="url(#cyl)"/>
  <path d="M121 34 V318" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/><path d="M270 40 V240" stroke="#fff" stroke-opacity=".34" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="195" cy="17" rx="89" ry="11" fill="#1b1c24"/><path d="M106 8 V17 A89 11 0 0 0 284 17 V8Z" fill="url(#tube)"/><ellipse cx="195" cy="8" rx="89" ry="8" fill="url(#shelf)"/><ellipse cx="195" cy="8" rx="78" ry="5.6" fill="#23252e"/>
  <path d="M106 340 V358 A89 13 0 0 0 284 358 V340 A89 12 0 0 1 106 340Z" fill="url(#tube)"/><path d="M106 340 A89 12 0 0 0 284 340" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/>`;
}];

/* Nutrition : l'armoire vitrée. Colonnes x = 41 + i * 51.4 ; fioles y 84→188, verres y 238→318, bocaux y 370→440. */
const flask = (x) => `<path d="M${x - 8} 84 h16 v10 q0 5 5 9 q6 5 6 13 v62 q0 9 -9 9 h-20 q-9 0 -9 -9 v-62 q0 -8 6 -13 q5 -4 5 -9Z"`;
const glassP = (x) => `<path d="M${x - 16.5} 240 h33 v69 q0 8 -8 8 h-17 q-8 0 -8 -8Z"`;
const jar = (x) => `<path d="M${x - 24} 376 q0 -8 8 -8 h32 q8 0 8 8 v56 q0 9 -9 9 h-30 q-9 0 -9 -9Z"`;
const X = (i) => 41 + i * 51.4, JX = (i) => 48 + i * 122;
S.armoire = [472, () => {
  const body = (p, x, hx, y0, y1) => `${p} fill="url(#gv)"/>${p} fill="none" stroke="url(#rim)" stroke-width="1.5"/><path d="M${hx} ${y0} V${y1}" stroke="url(#hl)" stroke-width="3" stroke-linecap="round"/>`;
  return `
  <defs><linearGradient id="hl" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="100" y2="190"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient></defs>
  ${Array.from({ length: 7 }, (_, i) => { const x = X(i); return `${shadow(x, 188, 24, 5)}
    ${flask(x)} fill="url(#gv)"/>${flask(x)} fill="none" stroke="url(#rim)" stroke-width="1.5"/>
    <path d="M${x + 12.5} 116 V168" stroke="#fff" stroke-opacity=".5" stroke-width="2.6" stroke-linecap="round"/><path d="M${x - 14} 120 V176" stroke="#fff" stroke-opacity=".14" stroke-width="1.6" stroke-linecap="round"/>
    <rect x="${x - 9.5}" y="75" width="19" height="11" rx="3" fill="url(#tube)"/><rect x="${x - 9.5}" y="75" width="19" height="3" rx="1.5" fill="#fff" opacity=".4"/>
    ${shadow(x, 318, 22, 5)}
    ${glassP(x)} fill="url(#gv)"/>${glassP(x)} fill="none" stroke="url(#rim)" stroke-width="1.4"/><ellipse cx="${x}" cy="240" rx="16.500" ry="3.2" fill="none" stroke="#eceefa" stroke-opacity=".85" stroke-width="1.3"/>
    <path d="M${x + 10.5} 250 V300" stroke="#fff" stroke-opacity=".46" stroke-width="2.4" stroke-linecap="round"/>`; }).join('')}
  ${[0, 1, 2].map((i) => { const x = JX(i); return `${shadow(x, 442, 34, 6)}
    ${jar(x)} fill="url(#gv)"/>${jar(x)} fill="none" stroke="url(#rim)" stroke-width="1.5"/>
    <path d="M${x + 17} 384 V424" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
    <rect x="${x - 21}" y="358" width="42" height="12" rx="3.500" fill="url(#tube)"/><rect x="${x - 21}" y="358" width="42" height="3" rx="1.5" fill="#fff" opacity=".45"/>`; }).join('')}
  ${board(0, 188, 390, 24)}${board(0, 318, 390, 24)}${board(0, 442, 390, 24)}
  ${[188, 318, 442].map((y) => `<rect x="0" y="${y + 24}" width="390" height="16" fill="url(#under)" opacity=".7"/>`).join('')}
  <defs><linearGradient id="under" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>`;
}];

/* Sommeil : la fenêtre cintrée de la serre. Centre du cintre 195,186 ; gouttière de l'arc au rayon 148 ; appui à y 330. */
S.fenetre = [372, () => {
  const cx = 195, cy = 186, R = 136;
  const inside = `M${cx - R} 322 V${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy} V322Z`;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stars = Array.from({ length: 64 }, () => { const x = 60 + rnd() * 270, y = 54 + rnd() * 190, r = 0.4 + rnd() ** 3 * 1.3; return `<circle cx="${x}" cy="${y}" r="${r}" fill="#E8E4FF" opacity="${0.25 + rnd() * 0.65}"/>`; }).join('');
  const leaf = (x, y, l, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${Array.from({ length: 13 }, (_, i) => { const t = i / 13, w = l * 0.34 * Math.sin(Math.PI * (0.16 + t * 0.8)); return `<path d="M0 ${-l * t} q${w * 0.6} ${-l * 0.03} ${w} ${-l * 0.14} q${-w * 0.7} ${l * 0.01} ${-w} ${l * 0.09}Z M0 ${-l * t} q${-w * 0.6} ${-l * 0.03} ${-w} ${-l * 0.14} q${w * 0.7} ${l * 0.01} ${w} ${l * 0.09}Z"/>`; }).join('')}<path d="M-.8 0 L0 ${-l} L.8 0Z"/></g>`;
  const bars = (x) => `<rect x="${x - 3}" y="262" width="6" height="62" fill="url(#tube)"/>`;
  return `
  <defs>
    <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0d0b2c"/><stop offset=".45" stop-color="#1c1a52"/><stop offset=".78" stop-color="#3a3478"/><stop offset="1" stop-color="#5a4a86"/></linearGradient>
    <clipPath id="win"><path d="${inside}"/></clipPath>
  </defs>
  <path d="${inside}" fill="url(#sky)"/>
  <g clip-path="url(#win)">
    ${stars}
    <path d="M40 120 Q150 60 340 130 L340 170 Q170 100 40 176Z" fill="#8f84ff" opacity=".12" filter="url(#b12)"/>
    <path d="M40 286 Q90 250 132 270 T226 262 T300 268 T350 250 V330 H40Z" fill="#231f55"/>
    <path d="M40 302 Q100 274 160 292 T270 284 T350 288 V330 H40Z" fill="#14132f"/>
    <g fill="#0a0b19">${leaf(66, 330, 74, 16)}${leaf(82, 334, 60, 40)}${leaf(110, 332, 44, -12)}${leaf(326, 330, 82, -14)}${leaf(306, 334, 62, -40)}${leaf(278, 332, 42, 14)}${leaf(150, 334, 30, 20)}${leaf(236, 334, 28, -16)}</g>
    <path d="M206 40 L330 200 V120 L250 40Z M150 40 L176 40 L330 240 V262Z" fill="#fff" opacity=".035"/>
  </g>
  <path d="${inside}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="9" filter="url(#b5)" clip-path="url(#win)"/>
  <path d="M${cx - 148} 324 V${cy} A148 148 0 0 1 ${cx + 148} ${cy} V324" fill="none" stroke="#0a0a10" stroke-width="28"/>
  <path d="M${cx - 160} 324 V${cy} A160 160 0 0 1 ${cx + 160} ${cy} V324" fill="none" stroke="url(#st)" stroke-width="5"/>
  <path d="M${cx - 136} 324 V${cy} A136 136 0 0 1 ${cx + 136} ${cy} V324" fill="none" stroke="url(#st)" stroke-width="5"/>
  <path d="${arc(cx, cy, 148, 180, 360)}" fill="none" stroke="#23213a" stroke-width="13"/>
  <path d="M${cx - 148} 320 V${cy + 9} M${cx + 148} 320 V${cy + 9}" stroke="#262833" stroke-width="14"/>
  <rect x="${cx - R}" y="258" width="${R * 2}" height="7" fill="url(#bar)"/><rect x="${cx - R}" y="265" width="${R * 2}" height="4" fill="#000" opacity=".35"/>
  ${bars(cx - 45)}${bars(cx + 45)}
  ${[cx - 148, cx + 148].map((x) => `<rect x="${x - 17}" y="${cy + 2}" width="34" height="12" rx="3" fill="url(#shelf)"/><rect x="${x - 17}" y="${cy + 8}" width="34" height="6" rx="2" fill="#0d0e13" opacity=".5"/><circle cx="${x}" cy="${cy + 8}" r="2.2" fill="#15171d"/>`).join('')}
  <rect x="14" y="322" width="362" height="46" rx="4" fill="url(#face)"/><rect x="14" y="322" width="362" height="5" rx="2" fill="url(#shelf)"/><rect x="60" y="330" width="270" height="10" fill="#7f74d8" opacity=".16" filter="url(#b5)"/>
  ${shadow(195, 370, 190, 5)}`;
}];

/* Force : la cage. Barre à y 152, manchons de x 34 à 126 et de 264 à 356 ; plaque gravée de 120 à 270, y 226→258. */
S.rack = [306, () => {
  const post = (x) => `<rect x="${x - 12}" y="36" width="24" height="262" fill="url(#tube)"/><rect x="${x - 12}" y="36" width="24" height="262" fill="#0b0b11" opacity=".42"/><rect x="${x - 12}" y="32" width="24" height="6" rx="2" fill="url(#shelf)"/>
    ${Array.from({ length: 9 }, (_, i) => `<circle cx="${x}" cy="${54 + i * 26}" r="4" fill="#050508"/><path d="M${x - 3.4} ${56 + i * 26} a4 4 0 0 0 6.800 0" stroke="#fff" stroke-opacity=".35" fill="none"/>`).join('')}`;
  const hook = (x) => `<path d="M${x - 15} 134 h8 v20 h16 v-10 h7 v18 q0 4 -4 4 h-23 q-4 0 -4 -4Z" fill="url(#st)"/><path d="M${x - 15} 134 h8 v20 h16" fill="none" stroke="#fff" stroke-opacity=".4"/>`;
  const knurl = (x, w) => `<g opacity=".5">${Array.from({ length: Math.floor(w / 3) }, (_, i) => `<path d="M${x + i * 3} 148.500 l2 7 M${x + i * 3 + 2} 148.500 l-2 7" stroke="#15171d" stroke-width=".6"/>`).join('')}</g>`;
  return `
  ${shadow(195, 298, 190, 9)}
  <rect x="133" y="50" width="124" height="16" fill="url(#bar)"/><rect x="133" y="50" width="124" height="16" fill="#0b0b11" opacity=".4"/>
  <rect x="133" y="234" width="124" height="18" fill="url(#bar)" opacity=".6"/>
  ${post(145)}${post(245)}
  <rect x="30" y="148" width="330" height="8" rx="3" fill="url(#bar)"/>
  ${knurl(160, 26)}${knurl(204, 26)}
  <rect x="24" y="144.500" width="104" height="15" rx="4" fill="url(#bar)"/><rect x="262" y="144.500" width="104" height="15" rx="4" fill="url(#bar)"/>
  <rect x="125" y="139" width="8" height="26" rx="2.500" fill="url(#bar)"/><rect x="257" y="139" width="8" height="26" rx="2.500" fill="url(#bar)"/>
  ${hook(145)}<g transform="translate(390 0) scale(-1 1)">${hook(145)}</g>
  <rect x="112" y="222" width="166" height="36" rx="6" fill="#000" opacity=".5" filter="url(#b2)"/>
  <rect x="113" y="220" width="164" height="36" rx="6" fill="url(#st)"/><rect x="115" y="222" width="160" height="32" rx="4.500" fill="#1b1c24"/><rect x="115" y="222" width="160" height="32" rx="4.500" fill="url(#glass)" opacity=".7"/>
  ${[[121, 238], [269, 238]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.400" fill="#0a0a0f"/><circle cx="${x + 0.4}" cy="${y - 0.5}" r="1.300" fill="#c9cddc"/>`).join('')}
  <path d="M116 298 l10 -10 h38 l10 10Z M216 298 l10 -10 h38 l10 10Z" fill="url(#st)"/>`;
}];

/* Poids : le pèse-personne de verre et d'acier, vu de face et d'un peu haut. Affichage centré en 195,112. */
S.pese = [196, () => {
  const plate = (d) => `M${118 - d} 40 H${272 + d} Q${284 + d} 40 ${288 + d} 51 L${330 + d} 150 Q${336 + d} 166 ${318 + d} 166 H${72 - d} Q${54 - d} 166 ${60 - d} 150 L${102 - d} 51 Q${106 - d} 40 ${118 - d} 40Z`;
  const pad = (x, y, w, sk) => `<g transform="translate(${x} ${y}) skewX(${sk})"><rect x="${-w / 2}" y="-9" width="${w}" height="18" rx="9" fill="url(#st)"/><rect x="${-w / 2 + 1.5}" y="-7.500" width="${w - 3}" height="15" rx="7.500" fill="#0b0b11" opacity=".35"/></g>`;
  return `
  ${shadow(195, 184, 176, 12)}
  <path d="M57 154 Q54 166 72 166 H318 Q336 166 333 154 V168 Q333 182 318 182 H72 Q57 182 57 168Z" fill="url(#tube)"/><path d="M58 168 Q60 180 72 180 H318 Q330 180 332 168" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2"/>
  <path d="${plate(0)}" fill="url(#st)"/><g transform="translate(195 103) scale(.978 .965) translate(-195 -103)"><path d="${plate(0)}" fill="url(#glass)"/></g>
  <clipPath id="pc"><path d="${plate(-4)}"/></clipPath>
  <g clip-path="url(#pc)"><path d="M214 30 H330 L372 170 H286Z" fill="#fff" opacity=".055"/><path d="M196 30 H206 L276 170 H262Z" fill="#fff" opacity=".05"/><ellipse cx="195" cy="114" rx="92" ry="34" fill="#8E6BFF" opacity=".2" filter="url(#b12)"/></g>
  <g opacity=".7">${pad(124, 58, 26, -14)}${pad(266, 58, 26, 14)}${pad(88, 148, 32, -14)}${pad(302, 148, 32, 14)}</g>
  <path d="M112 43 H278" stroke="#fff" stroke-opacity=".75" stroke-width="1.2"/>`;
}];

/* La lune, posée sur l'arc de la fenêtre. */
S.lune = [60, () => `<defs><radialGradient id="mn" cx=".64" cy=".32" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#EAE4FF"/><stop offset=".8" stop-color="#9f92da"/><stop offset="1" stop-color="#4d4290"/></radialGradient></defs>
  <circle cx="30" cy="30" r="22" fill="#C9B8FF" opacity=".45" filter="url(#b2)"/><circle cx="30" cy="30" r="19" fill="url(#mn)"/>
  ${[[24, 25, 4.4], [35, 37, 5.2], [37, 22, 2.6], [22, 38, 2.4], [29, 31, 1.8], [42, 31, 1.8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#5e52a0" opacity=".34"/><path d="M${x - r * 0.8} ${y + r * 0.6} A${r} ${r} 0 0 0 ${x + r * 0.9} ${y + r * 0.3}" stroke="#fff" stroke-opacity=".55" stroke-width=".8" fill="none"/>`).join('')}`, 60];

/** Trois planches et non sept images : EAS Update refuse plus de 1000 fichiers par mise à jour. Chaque dessin garde sa hauteur `y` dans la planche. */
const SHEETS = { 'planche-a': ['cadran', 'pese', 'lune'], 'planche-b': ['vitrine', 'fenetre'], 'planche-c': ['armoire', 'rack'] };
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ deviceScaleFactor: 1 }), map = {};
  for (const [name, list] of Object.entries(SHEETS)) {
    let y = 0;
    // un document SVG par dessin, pour que leurs dégradés ne se mélangent pas
    const parts = list.map((n) => { const [h, f, w = 390] = S[n]; const it = { y, w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}"><defs>${DEFS}</defs>${f()}</svg>` }; map[n] = { sheet: name, y, w, h }; y += h; return it; });
    Object.values(map).forEach((m) => { if (m.sheet === name) m.H = y; });
    const url = await pg.evaluate(async ([ps, H]) => { const cv = document.createElement('canvas'); cv.width = 1170; cv.height = H * 3; const x = cv.getContext('2d'); for (const p of ps) { const i = new Image(); i.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(p.svg); await i.decode(); x.drawImage(i, 0, p.y * 3, p.w * 3, p.h * 3); } return cv.toDataURL('image/webp', 0.86); }, [parts, y]);
    const buf = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, name + '.webp'), buf); console.log(name, Math.round(buf.length / 1024), 'Ko');
  }
  fs.writeFileSync(path.join(__dirname, '../../src/progress/decorMap.ts'), `// Généré par scripts/progres/render.cjs : ne pas modifier à la main.
const SHEET = { ${Object.keys(SHEETS).map((n) => `'${n}': require('../../assets/progres/${n}.webp')`).join(', ')} };
/** Place de chaque décor dans sa planche (unités du dessin, planche large de 390 et haute de H). */
export const DECOR = {
${Object.entries(map).map(([n, m]) => `  ${n}: { src: SHEET['${m.sheet}'], y: ${m.y}, w: ${m.w}, h: ${m.h}, H: ${m.H} },`).join('\n')}
};
`);
  await b.close();
})();
