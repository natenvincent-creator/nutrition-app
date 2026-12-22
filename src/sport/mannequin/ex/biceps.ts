import { Anim, P } from '../engine';
import { arms, Body, mid, mk, off, STAND, shoulder } from '../base';

/** Coussin sous le bras (côté bas), un peu plus long que le bras, et son pied. */
export function padUnder(A: { n: P; h: P; e: P }, ext = 5, gap = 5.4) {
  const S = shoulder(A), dx = A.e[0] - S[0], dy = A.e[1] - S[1], L = Math.hypot(dx, dy), u: P = [dx / L, dy / L];
  let nr: P = [-u[1], u[0]]; if (nr[1] < 0) nr = [-nr[0], -nr[1]];
  const a: P = [S[0] + nr[0] * gap - u[0], S[1] + nr[1] * gap - u[1]], b: P = [A.e[0] + nr[0] * gap + u[0] * ext, A.e[1] + nr[1] * gap + u[1] * ext];
  return [{ t: 'pad' as const, a, b, w: 2.2 }, { t: 'post' as const, a: [b[0], b[1] + 2] as P, b: [b[0], 87] as P }];
}
/** Levier de machine : pivot à hauteur du coude, poignée dans la main. */
export const lever = (A: { e: P; w: P }) => ({ t: 'lever' as const, a: off(A.e, [1.5, 3.6]), b: A.w });

const curlStand = (top = -38, bot = 86, body: Body = STAND) => arms(body, 93, top, 93, bot);
const SEAT_PREACHER: Body = { hd: [56, 32], n: [52, 40], h: [43, 64], k: [60, 64], f: [60, 88] };
const SEAT_MACHINE: Body = { hd: [44, 32], n: [42, 41], h: [40, 66], k: [56, 66], f: [58, 88] };
const SEAT_PM: Body = { hd: [51, 35], n: [47, 44], h: [40, 68], k: [56, 68], f: [57, 88] };
const CABLE_STAND: Body = { ...STAND, hd: [50, 22], n: [49.5, 31] };

function build() {
  const o: Record<string, Anim> = {};
  let d = curlStand();
  o['curl-bar'] = mk({ ...d, eq: [{ t: 'plate', p: off(d.A.w, [1, 0]), r: 6 }], mus: ['biceps', 'forearm'] });
  d = curlStand();
  o['curl-db'] = mk({ ...d, eq: [{ t: 'db', p: off(d.A.w, [1, -1]) }], mus: ['biceps', 'forearm'] });
  d = curlStand(-45);
  o.hammer = mk({ ...d, eq: [{ t: 'db', p: off(d.A.w, [0.5, -1]), rot: [90, 90] }], mus: ['forearm', 'biceps'] });
  d = arms(SEAT_PREACHER, 42, -62, 42, 48);
  o.preacher = mk({ ...d, eq: [{ t: 'bench', a: [33, 67], b: [52, 67] }, ...padUnder(d.A), { t: 'ez', p: off(d.A.w, [1, 0]), r: 5.5 }], mus: ['biceps'] });
  d = arms(CABLE_STAND, 93, -40, 93, 80);
  o['cable-curl'] = mk({ ...d, eq: [{ t: 'post', a: [86, 12], b: [86, 87] }, { t: 'cableh', a: [84, 84], b: d.A.w }], mus: ['biceps', 'forearm'] });
  d = arms({ hd: [69, 39], n: [63, 46], h: [41, 64], k: [27, 62], f: [25, 88], torso: -1 }, 96, -48, 96, 92);
  o['incline-curl'] = mk({ ...d, eq: [{ t: 'bench', a: [38, 76], b: [73, 47] }, { t: 'db', p: off(d.A.w, [0.5, -1]) }], mus: ['biceps'] });
  d = arms({ hd: [63, 37], n: [57, 44], h: [42, 64], k: [59, 63], f: [61, 88] }, 78, -78, 78, 96);
  o['conc-curl'] = mk({ ...d, eq: [{ t: 'bench', a: [28, 67], b: [50, 67] }, { t: 'db', p: off(d.A.w, [0.5, -1]) }], mus: ['biceps'] });
  d = curlStand();
  o.zottman = mk({ ...d, eq: [{ t: 'db', p: off(d.A.w, [1, -1]), rot: [0, 90] }], mus: ['biceps', 'forearm'] });
  d = curlStand();
  o['curl-ez'] = mk({ ...d, eq: [{ t: 'ez', p: off(d.A.w, [1, 0]), r: 6 }], mus: ['biceps', 'forearm'] });
  d = arms({ hd: [66, 40], n: [60, 47], h: [42, 70], k: [36, 80], f: [30, 88] }, 90, -25, 90, 90);
  o.spider = mk({ ...d, eq: [{ t: 'bench', a: [46, 78], b: [62, 55] }, { t: 'db', p: off(d.A.w, [0.5, -1]) }], mus: ['biceps'] });
  d = curlStand(-42);
  o['curl-reverse'] = mk({ ...d, eq: [{ t: 'ez', p: off(d.A.w, [1, 0]), r: 6 }], mus: ['forearm', 'biceps'] });
  d = arms(STAND, -2, -118, -2, -2);
  o['curl-high'] = mk({ ...d, eq: [{ t: 'post', a: [92, 8], b: [92, 87] }, { t: 'cableh', a: [90, 14], b: d.A.w }], mus: ['biceps'] });
  d = arms(STAND, 122, -10, 93, 88);
  o['curl-drag'] = mk({ ...d, eq: [{ t: 'plate', p: off(d.A.w, [1, 0]), r: 6 }], mus: ['biceps'] });
  d = arms(SEAT_MACHINE, 22, -72, 22, 18);
  o['curl-machine'] = mk({ ...d, eq: [{ t: 'bench', a: [30, 69], b: [50, 69] }, ...padUnder(d.A, 3), lever(d.A)], mus: ['biceps'] });
  d = arms(SEAT_PM, 48, -76, 48, 40);
  o['preacher-machine'] = mk({ ...d, eq: [{ t: 'bench', a: [30, 71], b: [50, 71] }, ...padUnder(d.A, 3), lever(d.A)], mus: ['biceps'] });
  d = arms(CABLE_STAND, 93, -48, 93, 80);
  o['hammer-cable'] = mk({ ...d, eq: [{ t: 'post', a: [86, 12], b: [86, 87] }, { t: 'rope', a: [84, 84], b: d.A.w }], mus: ['forearm', 'biceps'] });
  d = arms({ hd: [55, 22], n: [53, 31], h: [50, 56], k: [55, 72], f: [56, 88], k2: [44, 72], f2: [38, 88] }, 112, -55, 112, 128);
  o['curl-bayesian'] = mk({ ...d, eq: [{ t: 'post', a: [10, 12], b: [10, 87] }, { t: 'cableh', a: [12, 70], b: d.A.w }], mus: ['biceps'] });
  return o;
}
export const BICEPS = build();
// garde l'import utilisé (mid) pour les autres familles qui copient ce modèle
void mid;
