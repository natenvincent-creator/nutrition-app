import { Anim, REP_S, Sex, Shapes, contraction, repCurve, shapes, sidesOf, tOf, viewOf } from './engine';

/**
 * Rendu SVG (texte) du mannequin, pour le pré-rendu des vignettes (scripts/raster-figures.mjs)
 * et l'aperçu web. Deux calques séparables :
 * - body : corps, matériel, muscle blanc incandescent (couleurs fixes) ;
 * - halo : halo + fibres du muscle travaillé en blanc pur, teinté à l'affichage (tintColor).
 */
export const GEAR = '#8E93A6';
const GEAR_FILL = '#1E2029';
let uid = 0;

export interface SvgOpts { sex?: Sex; size?: number; t?: number; layer?: 'all' | 'body' | 'halo'; accent?: string; animate?: boolean; ground?: boolean; detail?: boolean; fit?: boolean; ghost?: boolean }

export function mannequinSvg(an: Anim, o: SvgOpts = {}) {
  const { sex = 'h', size = 120, t = 0.15, layer = 'all', accent = '#C9B8FF', animate = false, ground = true } = o;
  const id = `m${++uid}`, sides = sidesOf(an, sex), fit = o.fit ?? true;
  const N = 36, us = Array.from({ length: N + 1 }, (_, i) => i / N), ts = us.map((u) => tOf(an, repCurve(u, an)));
  const frames: Shapes[] = animate ? ts.map((x) => shapes(an, x, sides)) : [shapes(an, t, sides)];
  const cs = animate ? ts.map((x) => contraction(an, x)) : [contraction(an, t)];
  const ends = [shapes(an, 0, sides), shapes(an, 1, sides)];
  const V = fit ? viewOf(an, sides) : { cx: 50, cy: 50, s: 1 }, vb = `${(V.cx - 50 / V.s).toFixed(2)} ${(V.cy - 50 / V.s).toFixed(2)} ${(100 / V.s).toFixed(2)} ${(100 / V.s).toFixed(2)}`;
  const F0 = frames[0];
  const keyTimes = frames.map((_, i) => (i / (frames.length - 1)).toFixed(3)).join(';');
  const ghostOn = o.ghost ?? size >= 90;
  const anim = (get: (s: Shapes) => string) => (animate ? `<animate attributeName="d" dur="${REP_S}s" repeatCount="indefinite" keyTimes="${keyTimes}" values="${frames.map(get).join(';')}"/>` : '');
  const P = (get: (s: Shapes) => string, attrs: string) => `<path d="${get(F0)}" ${attrs}>${anim(get)}</path>`;
  const big = o.detail ?? size >= 90;
  let shared = '';
  for (const key of ['near', 'far', 'arm'] as const) F0[key].forEach((_, i) => { shared += `<path id="${id}${key}${i}" d="${F0[key][i]}">${anim((fr) => fr[key][i])}</path>`; });
  shared += `<path id="${id}mu" d="${F0.mus}">${anim((fr) => fr.mus)}</path><path id="${id}m2" d="${F0.mus2}">${anim((fr) => fr.mus2)}</path><path id="${id}fi" d="${F0.fib}">${anim((fr) => fr.fib)}</path>`;
  const uses = (key: 'near' | 'far' | 'arm') => F0[key].map((_, i) => `<use href="#${id}${key}${i}"/>`).join('');
  const PS = (key: 'near' | 'far' | 'arm', attrs: string) => `<g ${attrs}>${uses(key)}</g>`;
  const MU = (attrs: string) => `<use href="#${id}mu" ${attrs}/>`;
  const defs = `${shared}<clipPath id="${id}c">${uses('near')}${uses('arm')}</clipPath><clipPath id="${id}m"><use href="#${id}mu"/></clipPath>
    <linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="82" y1="8" x2="28" y2="92"><stop offset="0" stop-color="#9C8BE6"/><stop offset="0.35" stop-color="#5E4AB8"/><stop offset="0.75" stop-color="#2E2470"/><stop offset="1" stop-color="#1A1442"/></linearGradient>
    <linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="80" y1="10" x2="20" y2="80"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.18"/><stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#0A0620" stop-opacity="0.45"/></linearGradient>
    <filter id="${id}g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter><filter id="${id}h" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.9"/></filter><filter id="${id}j" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.4"/></filter><filter id="${id}k" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.8"/></filter>`;
  const cv = (lo: number, hi: number) => cs.map((c) => (lo + (hi - lo) * c).toFixed(3));
  const pulse = (lo: number, hi: number) => (animate ? `<animate attributeName="opacity" dur="${REP_S}s" repeatCount="indefinite" keyTimes="${keyTimes}" values="${cv(lo, hi).join(';')}"/>` : '');
  const lvl = (lo: number, hi: number) => (animate ? '1' : (lo + (hi - lo) * cs[0]).toFixed(2));
  const gear = (front: boolean) => F0.gear.map((g, i) => {
    if (!!g.front !== front) return '';
    const get = (k: 'd' | 'd2' | 'd3') => (fr: Shapes) => fr.gear[i][k] ?? '';
    switch (g.kind) {
      case 'bench': return P(get('d'), `fill="${GEAR_FILL}" stroke="${GEAR}" stroke-width="0.8"`) + P(get('d2'), `fill="none" stroke="${GEAR}" stroke-width="1.3" stroke-linecap="round"`);
      case 'bar': return P(get('d'), `stroke="${GEAR}" stroke-width="1.6" stroke-linecap="round"`);
      case 'band': return P(get('d'), `stroke="#8FD9B6" stroke-opacity="0.8" stroke-width="1.1" stroke-linecap="round"`);
      case 'post': return P(get('d'), `stroke="#2A2D38" stroke-width="3.2" stroke-linecap="round"`) + P(get('d'), `stroke="${GEAR}" stroke-opacity="0.5" stroke-width="0.5"`);
      case 'pad': return P(get('d'), `fill="${GEAR_FILL}" stroke="${GEAR}" stroke-width="0.8"`);
      case 'cable': return P(get('d'), `fill="none" stroke="${GEAR}" stroke-opacity="0.8" stroke-width="0.6" stroke-linecap="round"`) + P(get('d2'), `fill="${GEAR_FILL}" stroke="${GEAR}" stroke-width="0.9"`);
      case 'rope': return P(get('d'), `stroke="${GEAR}" stroke-opacity="0.8" stroke-width="0.6"`) + P(get('d3'), `stroke="#B9A98C" stroke-width="1.2" stroke-linecap="round"`) + P(get('d2'), `fill="${GEAR_FILL}" stroke="${GEAR}" stroke-width="0.9"`);
      case 'lever': return P(get('d'), `stroke="${GEAR}" stroke-width="1.8" stroke-linecap="round"`) + P(get('d2'), `fill="${GEAR_FILL}" stroke="${GEAR}" stroke-width="0.8"`) + P(get('d3'), `fill="#2C2F3B" stroke="${GEAR}" stroke-width="0.7"`);
      case 'plate': return P(get('d'), `fill="#1A1C24" stroke="${GEAR}" stroke-width="1.1"`) + P(get('d2'), `fill="none" stroke="${GEAR}" stroke-opacity="0.45" stroke-width="0.6"`) + P(get('d3'), `fill="#2C2F3B" stroke="${GEAR}" stroke-width="0.6"`);
      case 'ez': return P(get('d'), `fill="#1A1C24" stroke="${GEAR}" stroke-width="1.1"`) + P(get('d2'), `fill="none" stroke="${GEAR}" stroke-opacity="0.45" stroke-width="0.6"`) + P(get('d3'), `fill="none" stroke="${GEAR}" stroke-width="0.9" stroke-linejoin="round"`);
      default: return P(get('d'), `fill="#23252F" stroke="${GEAR}" stroke-width="0.8" stroke-linejoin="round"`);
    }
  }).join('');
  let out = '';
  if (layer !== 'halo') {
    const gnd = ground ? `<ellipse cx="50" cy="88.6" rx="38" ry="2.2" fill="#9B7BFF" opacity="0.1"/><path d="M8 88.6H92" stroke="${GEAR}" stroke-opacity="0.3" stroke-width="0.6"/>` : '';
    const gh = ghostOn ? ends.map((E) => `<g fill="none" stroke="${accent}" stroke-opacity="0.24" stroke-width="0.5" stroke-dasharray="1.2 1.2">${[...E.near, ...E.arm].map((d) => `<path d="${d}"/>`).join('')}</g>`).join('') : '';
    out += gnd + gh + gear(false)
      + `<g opacity="0.32" filter="url(#${id}k)">${PS('near', 'fill="#7C5CFF"')}${PS('arm', 'fill="#7C5CFF"')}</g>`
      + (F0.far.length ? PS('far', 'fill="#2E2468" stroke="#B9A3FF" stroke-opacity="0.35" stroke-width="0.5"') : '')
      + PS('near', 'fill="none" stroke="#EEE8FF" stroke-opacity="0.7" stroke-width="1"') + PS('near', `fill="url(#${id}b)"`)
      + PS('arm', 'fill="none" stroke="#EEE8FF" stroke-opacity="0.8" stroke-width="1"') + PS('arm', `fill="url(#${id}b)"`)
      + `<g clip-path="url(#${id}c)"><rect x="-60" y="-60" width="220" height="220" fill="url(#${id}s)"/>${big ? P((fr) => fr.detail, 'fill="none" stroke="#1A1240" stroke-opacity="0.45" stroke-width="0.5" stroke-linecap="round"') : ''}`
      + `<g opacity="${lvl(0.35, 0.8)}">${pulse(0.35, 0.8)}<use href="#${id}m2" fill="${accent}" filter="url(#${id}h)"/></g>`
      + `<g opacity="${lvl(0.5, 1)}">${pulse(0.5, 1)}${MU(`fill="${accent}" opacity="0.7" filter="url(#${id}g)"`)}${MU(`fill="#FFFFFF" filter="url(#${id}j)"`)}<g clip-path="url(#${id}m)"><use href="#${id}fi" fill="none" stroke="#6A4DDB" stroke-width="0.32" stroke-opacity="0.55"/></g>${MU('fill="none" stroke="#FFFFFF" stroke-width="0.45" stroke-opacity="0.95"')}</g></g>`
      + gear(true) + P((fr) => fr.fist, 'fill="#6F59D6" stroke="#EEE8FF" stroke-opacity="0.85" stroke-width="0.7"');
  }
  if (layer !== 'body') {
    const col = layer === 'halo' ? '#FFFFFF' : accent;
    out += `<g opacity="${layer === 'halo' ? 1 : lvl(0.25, 0.6)}">${pulse(0.25, 0.6)}${MU(`fill="${col}" filter="url(#${id}g)"`)}</g>`
      + `<g clip-path="url(#${id}m)"><use href="#${id}fi" fill="none" stroke="${col}" stroke-width="0.45" stroke-opacity="0.9"/></g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${vb}"><defs>${defs}</defs>${out}</svg>`;
}
