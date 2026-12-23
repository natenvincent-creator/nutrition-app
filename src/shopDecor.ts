/** Décor de la Boutique d'Olos : parois et tablettes d'acier dans la pénombre, bocaux en retrait, lumière froide au plafond.
 * Sans texte ni enseigne, pour ne jamais gêner la lecture. viewBox 360 x 740. */
const L = '#C9B8FF', S = 'rgba(200,206,226,.26)';
const planks = Array.from({ length: 8 }, (_, i) => `<path d="M${i * 46} 0V740" stroke="${S}" stroke-width=".7" opacity=".45"/>`).join('');
const jar = (x: number, y: number, h: number, c: string, o = 0.55) => `<g opacity="${o}"><rect x="${x}" y="${y}" width="15" height="${h}" rx="3" fill="#0B0816" stroke="${S}"/><rect x="${x + 3}" y="${y - 4}" width="9" height="4" rx="1" fill="#0B0816" stroke="${S}"/><rect x="${x + 2}" y="${y + h * 0.4}" width="11" height="${h * 0.6 - 2}" rx="2" fill="${c}" opacity=".35"/></g>`;
const shelf = (y: number, items: string) => `<path d="M14 ${y}H346" stroke="${S}" stroke-width="2"/><path d="M30 ${y}l-6 12M330 ${y}l6 12" stroke="${S}" stroke-width="1"/>${items}`;
const row = (y: number, xs: number[], cols: string[]) => xs.map((x, i) => jar(x, y - 22 - (i % 3) * 4, 22 + (i % 3) * 4, cols[i % cols.length])).join('');
export const SHOP_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="740" viewBox="0 0 360 740"><defs><linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L}" stop-opacity=".2"/><stop offset="1" stop-color="${L}" stop-opacity="0"/></linearGradient><radialGradient id="pool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${L}" stop-opacity=".16"/><stop offset="1" stop-color="${L}" stop-opacity="0"/></radialGradient></defs>
<g>${planks}</g>
<rect x="70" y="0" width="220" height="2" fill="${L}" opacity=".5"/>
<g opacity=".45">${shelf(250, row(250, [30, 52, 76, 104, 128, 250, 276, 300], ['#C9B8FF', '#8FD9B6', '#BCD9F5', '#9B7BFF']))}${shelf(420, row(420, [24, 60, 88, 232, 262, 296, 322], ['#BCD9F5', '#C9B8FF', '#8FD9B6']))}${shelf(590, row(590, [40, 70, 270, 300], ['#9B7BFF', '#BCD9F5']))}</g>
<path d="M110 2L20 740H340L250 2Z" fill="url(#cone)" opacity=".5"/><ellipse cx="180" cy="735" rx="220" ry="40" fill="url(#pool)"/></svg>`;
