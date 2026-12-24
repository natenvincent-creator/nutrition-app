// Décors en volume des sous-pages de Sport, dessinés en SVG et pré-rendus en webp (3x) dans assets/progres.
// Usage : node scripts/sport/render.cjs   Repère : 390 de large. Une seule lumière, en haut à droite.
// Les valeurs (arcs, niveaux, disques, lune) sont posées par-dessus dans src/progress/decors.tsx, avec les mêmes repères.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../assets/sport');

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

const glow = (cx, cy, rx, ry, o = 0.26) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#8E6BFF" opacity="${o}" filter="url(#b12)"/>`;
const S = {};

/* Récupération : une éprouvette graduée de 0 à 100. Tube x 42 → 98, y 30 → 258 ; le niveau monte avec la forme du jour. */
S.eprouvette = [300, () => {
  const tick = (i) => { const y = 258 - (228 * i) / 20, big = i % 5 === 0; return `<path d="M104 ${y} h${big ? 16 : 9}" stroke="#fff" stroke-opacity="${big ? 0.75 : 0.35}" stroke-width="${big ? 1.8 : 1}"/>`; };
  return `
  ${glow(110, 150, 70, 100, 0.26)}
  ${shadow(70, 292, 100, 9)}
  <rect x="18" y="266" width="104" height="22" rx="6" fill="#000" opacity=".5" filter="url(#b2)"/>
  <rect x="18" y="264" width="104" height="22" rx="6" fill="url(#shelf)"/><rect x="18" y="276" width="104" height="10" rx="3" fill="#0d0e13" opacity=".55"/>
  <rect x="32" y="256" width="76" height="10" rx="3" fill="url(#st)"/>
  <rect x="36" y="10" width="68" height="20" rx="6" fill="url(#st)"/><rect x="36" y="22" width="68" height="8" rx="3" fill="#0d0e13" opacity=".5"/>
  <rect x="42" y="30" width="56" height="228" fill="url(#gv)"/><rect x="48" y="36" width="5" height="214" rx="2.500" fill="url(#hl)" opacity=".6"/><rect x="88" y="40" width="2" height="204" fill="#fff" opacity=".2"/>
  <rect x="42" y="30" width="56" height="228" fill="none" stroke="url(#rim)" stroke-width="1.300" opacity=".75"/>
  ${Array.from({ length: 21 }, (_, i) => tick(i)).join('')}
  <circle cx="44" cy="20" r="2.200" fill="#0a0a0f"/><circle cx="96" cy="20" r="2.200" fill="#0a0a0f"/>`;
}];

/* Ma semaine : un tableau d'acier à sept alvéoles. Centres x = 45 + 50 i, y = 82, rayon 21. */
S.tableau = [190, () => {
  const sock = Array.from({ length: 7 }, (_, i) => { const x = 45 + 50 * i; return `<circle cx="${x}" cy="84" r="27" fill="#000" opacity=".45" filter="url(#b2)"/><circle cx="${x}" cy="82" r="26" fill="url(#st)"/><circle cx="${x}" cy="82" r="22.500" fill="#0a0813"/><circle cx="${x}" cy="82" r="22.500" fill="url(#glass)" opacity=".9"/><path d="M${x - 17} 70 A19 19 0 0 1 ${x + 8} 63" stroke="#fff" stroke-opacity=".5" stroke-width="1.600" fill="none" stroke-linecap="round"/>`; }).join('');
  return `
  ${glow(195, 100, 150, 60, 0.26)}
  ${shadow(195, 182, 180, 8)}
  <rect x="12" y="26" width="366" height="148" rx="14" fill="#000" opacity=".5" filter="url(#b5)"/>
  <rect x="10" y="22" width="370" height="150" rx="14" fill="url(#st)"/><rect x="14" y="26" width="362" height="142" rx="11" fill="url(#face)"/>
  <rect x="14" y="26" width="362" height="3" rx="1.500" fill="url(#shelf)" opacity=".8"/>
  <path d="M26 128 H364" stroke="#000" stroke-opacity=".6"/><path d="M26 129 H364" stroke="#fff" stroke-opacity=".14"/>
  ${sock}
  ${[[24, 38], [366, 38], [24, 158], [366, 158]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.600" fill="#15171d"/><circle cx="${x + 0.5}" cy="${y - 0.6}" r="1.500" fill="#c9cddc"/>`).join('')}
  <g clip-path="inset(0)"><path d="M230 26 H330 L300 168 H200Z" fill="#fff" opacity=".035"/></g>`;
}];

/* Créer : une console d'atelier vue d'un peu haut, un gros bouton de verre dans sa collerette d'acier. Verre : centre 195,96, rx 50, ry 33. */
S.console = [214, () => `
  <defs><radialGradient id="btn" cx=".4" cy=".28" r=".85"><stop offset="0" stop-color="#CBB9FF"/><stop offset=".35" stop-color="#7552E8"/><stop offset="1" stop-color="#241466"/></radialGradient></defs>
  ${glow(195, 100, 170, 90, 0.3)}
  ${shadow(195, 204, 176, 11)}
  <path d="M84 40 H306 Q316 40 320 52 L368 170 Q374 188 356 188 H34 Q16 188 22 170 L70 52 Q74 40 84 40Z" fill="url(#tube)"/><path d="M84 40 H306 Q316 40 320 52 L368 170 Q374 188 356 188 H34 Q16 188 22 170 L70 52 Q74 40 84 40Z" fill="#0b0b11" opacity=".5"/>
  <path d="M84 30 H306 Q316 30 320 42 L368 160 Q374 178 356 178 H34 Q16 178 22 160 L70 42 Q74 30 84 30Z" fill="url(#st)"/>
  <path d="M90 36 H300 Q307 36 310 45 L355 163 Q357 170 350 170 H40 Q33 170 35 163 L80 45 Q83 36 90 36Z" fill="url(#face)"/>
  <path d="M96 36 H294" stroke="#fff" stroke-opacity=".7" stroke-width="1.200"/>
  <path d="M214 30 H322 L368 160 H292Z" fill="#fff" opacity=".05"/>
  ${[0, 1, 2].map((i) => `<rect x="${72 + i * 22 - i * 2}" y="112" width="14" height="7" rx="2" fill="#0a0813"/><rect x="${304 + i * 22 - 20}" y="112" width="14" height="7" rx="2" fill="#0a0813"/>`).join('')}
  <ellipse cx="195" cy="112" rx="72" ry="44" fill="#000" opacity=".55" filter="url(#b5)"/>
  <ellipse cx="195" cy="108" rx="70" ry="44" fill="url(#st)"/><ellipse cx="195" cy="108" rx="70" ry="44" fill="none" stroke="#fff" stroke-opacity=".3"/>
  <ellipse cx="195" cy="108" rx="63" ry="39" fill="#0d0c14"/>
  <path d="M60 0" fill="none"/>
  <path d="M146 114 Q146 148 195 148 Q244 148 244 114 V104 H146Z" fill="url(#btn)" opacity=".85"/>
  <path d="M146 114 Q146 148 195 148 Q244 148 244 114" fill="none" stroke="#fff" stroke-opacity=".25"/>
  <ellipse cx="195" cy="104" rx="50" ry="33" fill="url(#btn)"/><ellipse cx="195" cy="104" rx="50" ry="33" fill="none" stroke="#fff" stroke-opacity=".4"/>
  <ellipse cx="178" cy="90" rx="26" ry="9" fill="#fff" opacity=".3" transform="rotate(-12 178 90)" filter="url(#b2)"/>
  ${[[60, 48], [330, 48], [30, 166], [360, 166]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.800" fill="#15171d"/><circle cx="${x + 0.5}" cy="${y - 0.6}" r="1.600" fill="#c9cddc"/>`).join('')}`, 390];

/* Mes séances : un rail d'acier et quatre étiquettes de verre accrochées. Étiquette i : x = 16 + 92 i, y 70 → 186, largeur 82. */
S.rail = [214, () => {
  const tag = (i) => { const x = 16 + i * 92; return `
    <path d="M${x + 16} 30 V70 M${x + 66} 30 V70" stroke="url(#bar)" stroke-width="2.200"/><path d="M${x + 16} 30 V70 M${x + 66} 30 V70" stroke="#000" stroke-opacity=".4" stroke-width="2.200" stroke-dasharray="2 3"/>
    <rect x="${x + 2}" y="76" width="82" height="116" rx="12" fill="#000" opacity=".5" filter="url(#b5)"/>
    <rect x="${x}" y="70" width="82" height="116" rx="12" fill="url(#st)"/><rect x="${x + 3}" y="73" width="76" height="110" rx="9.500" fill="#0f0d19"/><rect x="${x + 3}" y="73" width="76" height="110" rx="9.500" fill="url(#glass)" opacity=".85"/>
    <rect x="${x + 3}" y="73" width="76" height="110" rx="9.500" fill="url(#gv)"/><rect x="${x + 8}" y="82" width="4" height="86" rx="2" fill="url(#hl)" opacity=".5"/>
    <circle cx="${x + 16}" cy="70" r="3.500" fill="#0a0a0f"/><circle cx="${x + 66}" cy="70" r="3.500" fill="#0a0a0f"/>`; };
  return `
  ${glow(195, 120, 150, 80, 0.24)}
  ${shadow(195, 206, 170, 8, 0.6)}
  <rect x="6" y="14" width="378" height="18" rx="5" fill="url(#bar)"/><rect x="6" y="14" width="378" height="18" rx="5" fill="#0b0b11" opacity=".38"/>
  <rect x="2" y="8" width="14" height="30" rx="4" fill="url(#st)"/><rect x="374" y="8" width="14" height="30" rx="4" fill="url(#st)"/>
  ${[0, 1, 2, 3].map(tag).join('')}`;
}];

/* Séance : un pupitre d'acier à quatre fenêtres de verre. Fenêtre i : x = 18 + 90.5 i, largeur 82, y 30 → 106. */
S.pupitre = [150, () => `
  ${glow(195, 76, 150, 50, 0.26)}
  ${shadow(195, 142, 176, 8)}
  <rect x="12" y="20" width="366" height="116" rx="14" fill="#000" opacity=".5" filter="url(#b5)"/>
  <rect x="10" y="16" width="370" height="118" rx="14" fill="url(#st)"/><rect x="14" y="20" width="362" height="110" rx="11" fill="url(#face)"/>
  <rect x="14" y="20" width="362" height="3" rx="1.500" fill="url(#shelf)" opacity=".8"/>
  ${[0, 1, 2, 3].map((i) => { const x = 18 + i * 90.5; return `<rect x="${x - 1.5}" y="28.500" width="85" height="79" rx="9" fill="url(#st)" opacity=".8"/><rect x="${x}" y="30" width="82" height="76" rx="8" fill="#0a0813"/><rect x="${x}" y="30" width="82" height="76" rx="8" fill="url(#glass)" opacity=".9"/><path d="M${x + 8} 40 A10 10 0 0 1 ${x + 22} 34" stroke="#fff" stroke-opacity=".5" stroke-width="1.500" fill="none" stroke-linecap="round"/>`; }).join('')}
  ${[[22, 26], [368, 26], [22, 124], [368, 124]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.400" fill="#15171d"/><circle cx="${x + 0.5}" cy="${y - 0.6}" r="1.400" fill="#c9cddc"/>`).join('')}`];

/* Exercices : une rangée d'haltères sur leur râtelier d'acier. Haltère i : centre x = 42 + 50 i, posé sur y 178. */
S.halteres = [210, () => {
  const db = (i) => { const x = 42 + 50 * i, h = 34 + i * 6, y0 = 178 - h; return `
    <rect x="${x - 23}" y="${y0 + 3}" width="46" height="${h}" rx="6" fill="#000" opacity=".4" filter="url(#b2)"/>
    <rect x="${x - 22}" y="${y0}" width="14" height="${h}" rx="4" fill="url(#st)"/><rect x="${x + 8}" y="${y0}" width="14" height="${h}" rx="4" fill="url(#st)"/>
    <rect x="${x - 22}" y="${y0}" width="14" height="${h}" rx="4" fill="#0b0b11" opacity=".3"/><rect x="${x + 8}" y="${y0}" width="14" height="${h}" rx="4" fill="#0b0b11" opacity=".3"/>
    <rect x="${x - 8}" y="${y0 + h / 2 - 3.500}" width="16" height="7" rx="2" fill="url(#bar)"/>
    <path d="M${x - 19} ${y0 + 5} V${y0 + h - 5}" stroke="#fff" stroke-opacity=".45" stroke-width="1.200"/><path d="M${x + 11} ${y0 + 5} V${y0 + h - 5}" stroke="#fff" stroke-opacity=".45" stroke-width="1.200"/>`; };
  return `
  ${glow(195, 110, 150, 80, 0.2)}
  ${shadow(195, 202, 186, 9)}
  <rect x="10" y="176" width="370" height="14" rx="4" fill="url(#shelf)"/><rect x="10" y="184" width="370" height="6" fill="#0d0e13" opacity=".55"/>
  <rect x="26" y="190" width="10" height="14" fill="url(#st)"/><rect x="354" y="190" width="10" height="14" fill="url(#st)"/>
  ${[0, 1, 2, 3, 4, 5, 6].map(db).join('')}
  <rect x="10" y="40" width="6" height="140" fill="url(#tube)"/><rect x="374" y="40" width="6" height="140" fill="url(#tube)"/>`;
}];

/* Nouvelle séance : un établi d'acier à huit alvéoles. Alvéole (i, j) : x = 20 + 92 i, y = 30 + 56 j, 74 x 48. */
S.casier = [190, () => {
  const bay = (i, j) => { const x = 20 + 92 * i, y = 30 + 56 * j; return `<rect x="${x - 1.5}" y="${y - 1.5}" width="77" height="51" rx="9" fill="url(#st)" opacity=".85"/><rect x="${x}" y="${y}" width="74" height="48" rx="7.500" fill="#0a0813"/><rect x="${x}" y="${y}" width="74" height="48" rx="7.500" fill="url(#glass)" opacity=".9"/><path d="M${x + 7} ${y + 9} A8 8 0 0 1 ${x + 18} ${y + 4}" stroke="#fff" stroke-opacity=".45" stroke-width="1.400" fill="none" stroke-linecap="round"/>`; };
  return `
  ${glow(195, 100, 150, 70, 0.26)}
  ${shadow(195, 182, 176, 8)}
  <rect x="10" y="20" width="370" height="150" rx="14" fill="#000" opacity=".5" filter="url(#b5)"/>
  <rect x="8" y="16" width="374" height="152" rx="14" fill="url(#st)"/><rect x="12" y="20" width="366" height="144" rx="11" fill="url(#face)"/>
  <rect x="12" y="20" width="366" height="3" rx="1.500" fill="url(#shelf)" opacity=".8"/>
  ${[0, 1].flatMap((j) => [0, 1, 2, 3].map((i) => bay(i, j))).join('')}
  <path d="M24 146 H366" stroke="#000" stroke-opacity=".6"/><path d="M24 147 H366" stroke="#fff" stroke-opacity=".14"/>
  ${[[20, 28], [370, 28], [20, 158], [370, 158]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.200" fill="#15171d"/><circle cx="${x + 0.5}" cy="${y - 0.6}" r="1.300" fill="#c9cddc"/>`).join('')}`;
}];

/* Séances prêtes : une étagère d'acier, cinq cartes de verre debout. Carte i : x = 6 + 78 i, y 28 → 122, largeur 66. */
S.cartes = [170, () => {
  const card = (i) => { const x = 6 + 78 * i; return `<rect x="${x + 3}" y="34" width="66" height="94" rx="9" fill="#000" opacity=".5" filter="url(#b5)"/><rect x="${x}" y="28" width="66" height="96" rx="9" fill="url(#st)"/><rect x="${x + 2.500}" y="30.500" width="61" height="91" rx="7" fill="#0f0d19"/><rect x="${x + 2.500}" y="30.500" width="61" height="91" rx="7" fill="url(#glass)" opacity=".85"/><rect x="${x + 2.500}" y="30.500" width="61" height="91" rx="7" fill="url(#gv)"/><rect x="${x + 7}" y="38" width="3.500" height="70" rx="1.700" fill="url(#hl)" opacity=".5"/>`; };
  return `
  ${glow(195, 90, 150, 60, 0.24)}
  ${shadow(195, 162, 186, 8)}
  ${[0, 1, 2, 3, 4].map(card).join('')}
  <rect x="2" y="122" width="386" height="14" rx="4" fill="url(#shelf)"/><rect x="2" y="130" width="386" height="6" fill="#0d0e13" opacity=".55"/>
  <rect x="18" y="136" width="10" height="14" fill="url(#st)"/><rect x="362" y="136" width="10" height="14" fill="url(#st)"/>`;
}];

const SHEETS = { 'planche-a': ['eprouvette', 'tableau', 'pupitre', 'casier'], 'planche-b': ['console', 'rail', 'halteres', 'cartes'] };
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
  fs.writeFileSync(path.join(__dirname, '../../src/sport/decorMap.ts'), `// Généré par scripts/sport/render.cjs : ne pas modifier à la main.
const SHEET = { ${Object.keys(SHEETS).map((n) => `'${n}': require('../../assets/sport/${n}.webp')`).join(', ')} };
/** Place de chaque décor dans sa planche (unités du dessin, planche large de 390 et haute de H). */
export const SDECOR = {
${Object.entries(map).map(([n, m]) => `  ${n}: { src: SHEET['${m.sheet}'], y: ${m.y}, w: ${m.w}, h: ${m.h}, H: ${m.H} },`).join('\n')}
};
`);
  await b.close();
})();
