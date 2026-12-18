/** Décor « cuisine délabrée » de l'onglet Journal : carrelage fissuré, hotte, ustensiles suspendus, étagère de casseroles,
 * lampe ambrée qui pend. Statique, léger. viewBox 360 x 740. */
const L = '#FBBF24', S = 'rgba(196,181,253,.32)';
const tiles = Array.from({ length: 13 }, (_, r) => Array.from({ length: 8 }, (_, k) => `<rect x="${k * 46 - (r % 2) * 23}" y="${300 + r * 34}" width="46" height="34" rx="1.5"/>`).join('')).join('');
const crack = `<path d="M60 300l10 28l-8 22l14 30l-6 26M250 300l-6 34l12 20l-10 40" stroke="${L}" stroke-opacity=".28" stroke-width=".8" fill="none"/>`;
const hang = (x: number, len: number, shape: string) => `<path d="M${x} 0V${len}" stroke="${S}" stroke-width=".8"/>${shape}`;
const ladle = (x: number, y: number) => `<g transform="translate(${x} ${y})" stroke="${S}" fill="none"><path d="M0 0V38"/><ellipse cx="0" cy="46" rx="8" ry="6" fill="#0B0816"/></g>`;
const whisk = (x: number, y: number) => `<g transform="translate(${x} ${y})" stroke="${S}" fill="none"><path d="M0 0V24"/><path d="M0 24C-10 34-10 50 0 56C10 50 10 34 0 24M0 24C-4 36-4 48 0 56M0 24C4 36 4 48 0 56"/></g>`;
const pot = (x: number, y: number, w: number, o = 0.6) => `<g opacity="${o}" stroke="${S}" fill="#0B0816"><path d="M${x} ${y}h${w}v${w * 0.6}a6 6 0 0 1-6 6h-${w - 12}a6 6 0 0 1-6-6z"/><path d="M${x - 10} ${y + 6}h10M${x + w} ${y + 6}h10" fill="none"/></g>`;
export const KITCHEN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="740" viewBox="0 0 360 740"><defs><radialGradient id="kp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${L}" stop-opacity=".2"/><stop offset="1" stop-color="${L}" stop-opacity="0"/></radialGradient><linearGradient id="kc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L}" stop-opacity=".16"/><stop offset="1" stop-color="${L}" stop-opacity="0"/></linearGradient></defs>
<g stroke="${S}" stroke-width=".6" fill="none" opacity=".45">${tiles}</g>${crack}
<g opacity=".65"><path d="M110 0L130 70H230L250 0" stroke="${S}" fill="#0B0816"/><path d="M130 70h100v18H130z" stroke="${S}" fill="#0B0816"/><path d="M150 88v14M180 88v14M210 88v14" stroke="${S}"/></g>
<g opacity=".6">${hang(30, 40, ladle(30, 40))}${hang(52, 62, whisk(52, 62))}${hang(308, 50, ladle(308, 50))}${hang(330, 30, whisk(330, 30))}</g>
<g opacity=".7"><path d="M20 232H340" stroke="${S}" stroke-width="2"/>${pot(34, 200, 40)}${pot(92, 208, 30)}${pot(250, 204, 36)}${pot(300, 212, 26)}</g>
<g opacity=".8"><path d="M300 0V150" stroke="${S}"/><path d="M290 150h20l-4 14h-12z" fill="#0B0816" stroke="${L}" stroke-opacity=".6"/><circle cx="300" cy="170" r="3" fill="${L}"/><path d="M270 164L330 740H270z" fill="url(#kc)" opacity=".35"/></g>
<ellipse cx="180" cy="735" rx="230" ry="44" fill="url(#kp)"/>
<g font-family="monospace" font-size="7" letter-spacing="2" fill="${L}" opacity=".4"><text x="30" y="286">CUISINE · JOURNAL DE BORD</text></g></svg>`;
