// Dessins de la plante de régularité, pré-rendus en PNG (3x) dans assets/plante.
// Usage : node scripts/raster-plante.mjs  (à relancer quand un dessin change)
// Fronde, fleur et pousse partagent le même repère : la base est en (0, 0), l'image fait 140 × 170 et la base est à 5 du bas.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { Resvg } = createRequire(import.meta.url)('@resvg/resvg-js');
mkdirSync('assets/plante', { recursive: true });
const save = (name, box, defs, body) => {
  const [, , w, h] = box;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="${w}" height="${h}"><defs>${defs}</defs>${body}</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'zoom', value: 3 } }).render().asPng();
  writeFileSync(`assets/plante/${name}.png`, png); console.log(name, Math.round(png.length / 1024), 'Ko');
};
const BOX = [-70, -165, 140, 170], f = (x) => x.toFixed(1);
// tige : courbe de Bézier (0,0) -> (6,-80) -> (46,-150)
const P = (t) => [2 * (1 - t) * t * 4 + t * t * 44, 2 * (1 - t) * t * -88 + t * t * -148];
const A = (t) => { const [a, b] = P(t - 0.01), [x, y] = P(t + 0.01); return (Math.atan2(y - b, x - a) * 180) / Math.PI; };
let back = '', front = '';
for (let i = 0; i < 19; i++) {
  const t = 0.16 + (i / 18) * 0.82, [x, y] = P(t), a = A(t), L = 23 * Math.sin(Math.PI * Math.min(1, 0.2 + (1 - t) * 0.95)) + 4, w = L * 0.125;
  const leaf = `M0 0 C${f(L * 0.3)} ${f(-w * 1.5)} ${f(L * 0.75)} ${f(-w)} ${f(L)} 0 C${f(L * 0.7)} ${f(w * 0.8)} ${f(L * 0.3)} ${f(w)} 0 0Z`;
  back += `<path d="${leaf}" transform="translate(${f(x)} ${f(y)}) rotate(${f(a - 52)})" fill="url(#d)"/>`;
  front += `<path d="${leaf}" transform="translate(${f(x)} ${f(y)}) rotate(${f(a + 52)})" fill="url(#l)"/>`;
}
const stem = 'M0 0 Q4 -88 44 -148';
save('fronde', BOX, `<linearGradient id="d" x1="0" x2="1"><stop offset="0" stop-color="#1C5C46"/><stop offset="1" stop-color="#5CC698"/></linearGradient><linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="#2C7F60"/><stop offset="1" stop-color="#A5F0CE"/></linearGradient>`,
  `${back}${front}<path d="${stem}" fill="none" stroke="#1B5642" stroke-width="2.4" stroke-linecap="round"/><path d="${stem}" fill="none" stroke="#9BE8C6" stroke-width=".7" stroke-opacity=".7" transform="translate(.6 0)"/>`);
const petal = 'M0 0 C-10 -7 -10 -23 0 -29 C10 -23 10 -7 0 0Z';
let pet = '';
for (let k = 0; k < 6; k++) pet += `<g transform="rotate(${k * 60})"><path d="${petal}" fill="url(#${k % 2 ? 'v' : 'w'})"/><path d="M0 -5 V-22" stroke="#8B6BE0" stroke-opacity=".35" stroke-width=".8"/></g>`;
save('fleur', BOX, `<linearGradient id="w" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#B79BFF"/><stop offset=".6" stop-color="#F1EAFF"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient><linearGradient id="v" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7E5BE8"/><stop offset=".7" stop-color="#CDB6FF"/><stop offset="1" stop-color="#E9DFFF"/></linearGradient><radialGradient id="h"><stop offset="0" stop-color="#B9A3FF" stop-opacity=".45"/><stop offset="1" stop-color="#B9A3FF" stop-opacity="0"/></radialGradient><radialGradient id="c"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D9F7E8"/></radialGradient>`,
  `<path d="M0 0 Q-5 -70 0 -128" fill="none" stroke="#3C9270" stroke-width="2.6" stroke-linecap="round"/><circle cx="0" cy="-128" r="37" fill="url(#h)"/><g transform="translate(0 -128)">${pet}<circle r="5.5" fill="url(#c)"/></g>`);
save('pousse', BOX, `<linearGradient id="p" x1="0" x2="1"><stop offset="0" stop-color="#2C7F60"/><stop offset="1" stop-color="#A5F0CE"/></linearGradient>`,
  `<path d="M0 0 Q-2 -18 0 -32" fill="none" stroke="#3C9270" stroke-width="3" stroke-linecap="round"/><path d="M0 -30 C-6 -46 -24 -50 -32 -46 C-28 -32 -14 -26 0 -30Z" fill="url(#p)"/><path d="M0 -30 C4 -50 22 -58 34 -54 C32 -38 16 -28 0 -30Z" fill="url(#p)"/>`);
save('pot', [0, 0, 124, 80], `<linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#3E3950"/><stop offset=".45" stop-color="#8A83A3"/><stop offset=".72" stop-color="#DCD3F2"/><stop offset="1" stop-color="#6B6484"/></linearGradient><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`,
  `<path d="M12 12 H112 L100 74 Q99 79 94 79 H30 Q25 79 24 74Z" fill="url(#g)"/><path d="M12 12 H112 L109.500 26 H14.500Z" fill="url(#s)"/><rect x="3" y="1" width="118" height="15" rx="6" fill="url(#g)"/><rect x="3" y="1" width="118" height="1.200" rx=".6" fill="#fff" opacity=".55"/>`);
