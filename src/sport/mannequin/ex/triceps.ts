import { Anim } from '../engine';
import { arms, BASE, LIE, mk, off, SEAT, STAGGER, STAND, v } from '../base';
import { lever, padUnder } from './biceps';

const BENCH = { t: 'bench' as const, a: [22, 65] as [number, number], b: [80, 65] as [number, number] };
const PULLEY = [{ t: 'post' as const, a: [70, 4] as [number, number], b: [70, 87] as [number, number] }];

function build() {
  const o: Record<string, Anim> = {};
  o['tri-ext'] = v('triext', { eq: [...PULLEY, { t: 'cableh', a: [68, 6], b: BASE.triext.A.w }] });
  o.skull = BASE.skull;
  o['tri-over'] = BASE.overhead;

  let d = arms(LIE, -88, -90, 205, -52);
  o['close-bench'] = mk({ ...d, eq: [BENCH, { t: 'plate', p: off(d.A.w, [0, -2]), r: 8 }], mus: ['triceps', 'pec'] });

  // Kickback : buste penché, bras collé au corps, l'avant-bras s'étend vers l'arrière.
  const RDB = { hd: [70, 44], n: [62, 47], h: [36, 52], k: [33, 70], f: [30, 88], k2: [40, 63], f2: [27, 63], e2: [62, 56], w2: [63, 64] } as any;
  d = arms(RDB, 172, 176, 172, 92);
  o.kickback = mk({ ...d, eq: [{ t: 'bench', a: [24, 66], b: [68, 66] }, { t: 'db', p: off(d.A.w, [0, 0]), rot: [90, 90] }], mus: ['triceps'] });

  // Dips sur banc : mains sur le banc derrière, jambes tendues devant.
  o['bench-dips'] = mk({
    A: { hd: [39, 31], n: [37, 40], h: [38, 62], k: [56, 66], f: [74, 87], e: [33, 52], w: [30, 64] },
    B: { hd: [40, 41], n: [38, 50], h: [39, 73], k: [57, 72], e: [25, 55] },
    eq: [{ t: 'bench', a: [14, 66], b: [36, 66] }], mus: ['triceps'],
  });

  o['rope-ext'] = v('triext', { B: { w: [64, 40] }, eq: [...PULLEY, { t: 'rope', a: [68, 6], b: BASE.triext.A.w }] });

  // Extension unilatérale poulie : un bras, appuis décalés.
  d = arms(STAGGER, 96, 84, 96, -60);
  o['tri-uni'] = mk({ ...d, eq: [{ t: 'post', a: [72, 4], b: [72, 87] }, { t: 'cableh', a: [70, 6], b: d.A.w }], mus: ['triceps'] });

  o['skull-db'] = v('skull', { eq: [BENCH, { t: 'db', p: [80, 46], rot: [90, 90] }] });
  o['dips-weighted'] = v('dips', { eq: [...(BASE.dips.eq || []), { t: 'plate', p: off(BASE.dips.A.h, [2, 4]), r: 5 }], mus: ['triceps', 'pec'] });

  // Pompes prise serrée : mains plus proches, coudes le long du buste.
  o['pushup-close'] = mk({
    A: { hd: [79, 62], n: [70, 66], h: [43, 72], k: [28, 79], f: [13, 86], e: [67, 77], w: [67, 87] },
    B: { hd: [80, 74], n: [71, 77], h: [44, 80], k: [29, 83], f: [13, 87], e: [58, 81] }, mus: ['triceps', 'pec'],
  });

  // JM press : barre descendue vers le menton, coudes pointés vers les pieds.
  d = arms(LIE, -88, -90, -132, -8);
  o['jm-press'] = mk({ ...d, eq: [BENCH, { t: 'plate', p: off(d.A.w, [0, -2]), r: 8 }], mus: ['triceps'] });

  // Barre en V : debout bien droit, coudes fixes.
  d = arms(STAND, 94, 80, 94, -62);
  o['tri-vbar'] = mk({ ...d, eq: [{ t: 'post', a: [68, 4], b: [68, 87] }, { t: 'cableh', a: [66, 6], b: d.A.w }], mus: ['triceps'] });

  // Extension triceps machine : bras posés sur le coussin, levier.
  const PM = { hd: [51, 35], n: [47, 44], h: [40, 68], k: [56, 68], f: [57, 88] } as any;
  d = arms(PM, 40, 62, 40, -55);
  o['tri-machine'] = mk({ ...d, eq: [{ t: 'bench', a: [30, 71], b: [50, 71] }, ...padUnder(d.A, 3), lever(d.A)], mus: ['triceps'] });

  // Dips machine assise : poignées poussées vers le bas.
  d = arms(SEAT, 94, 90, 150, 62);
  o['dips-seated'] = mk({ ...d, eq: [{ t: 'bench', a: [30, 69], b: [50, 69] }, { t: 'pad', a: [37, 40], b: [37, 66], w: 2.2, behind: true }, { t: 'lever', a: [70, 72], b: d.A.w }], mus: ['triceps', 'pec'] });

  // Extension au-dessus de la tête à la poulie : dos à la poulie, corde derrière la nuque.
  const OH = { hd: [57, 26], n: [54, 34], h: [47, 57], k: [53, 72], f: [52, 88], k2: [43, 72], f2: [39, 88] } as any;
  d = arms(OH, -50, -42, -50, 140);
  o['tri-overhead-cable'] = mk({ ...d, eq: [{ t: 'post', a: [8, 10], b: [8, 87] }, { t: 'rope', a: [10, 78], b: d.A.w }], mus: ['triceps'] });

  // Prise inversée : paumes vers le haut, coudes un peu plus avancés.
  d = arms(STAND, 100, 84, 100, -55);
  o['tri-reverse'] = mk({ ...d, eq: [{ t: 'post', a: [70, 4], b: [70, 87] }, { t: 'cableh', a: [68, 6], b: d.A.w }], mus: ['triceps', 'forearm'] });
  return o;
}
export const TRICEPS = build();
