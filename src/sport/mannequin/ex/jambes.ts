import { Anim, Eq } from '../engine';
import { arms, BASE, mk, off, SEAT, STAND, v } from '../base';

const rails = (x: number): Eq => ({ t: 'post', a: [x, 8], b: [x, 87] });
const SQ_A = BASE.squat.A as any, SQ_B = BASE.squat.B as any;
const DL_B = BASE.deadlift.B as any;
const FACE = { face: true, s: [42, 31], s2: [58, 31] };

function build() {
  const o: Record<string, Anim> = {};
  o.squat = BASE.squat;
  o['leg-press'] = BASE.legpress;
  o.lunge = BASE.lunge;
  o['leg-ext'] = BASE.legext;
  o['leg-curl'] = BASE.legcurl;
  o.calf = BASE.calf;
  o['hip-thrust'] = BASE.hipthrust;

  // Soulevé de terre roumain : genoux à peine fléchis, la barre descend à mi-tibia.
  o.rdl = mk({ A: { hd: [66, 40], n: [59, 44], h: [41, 52], k: [47, 70], f: [45, 88], e: [57, 58], w: [57, 72] }, B: DL_B, eq: [{ t: 'plate', p: [57, 74], r: 8 }], mus: ['ischios', 'glutes'] });
  // Jambes tendues : genoux verrouillés, buste à l'horizontale.
  o.sldl = mk({ A: { hd: [69, 48], n: [61, 50], h: [42, 53], k: [44, 70], f: [45, 88], e: [59, 64], w: [59, 77] }, B: DL_B, eq: [{ t: 'plate', p: [59, 79], r: 7 }], mus: ['ischios', 'glutes', 'lombaires'] });
  // Sumo : pieds écartés, buste plus droit, la seconde jambe apparaît.
  o['sumo-dl'] = mk({ A: { hd: [60, 30], n: [55, 37], h: [40, 58], k: [53, 68], f: [50, 88], k2: [42, 71], f2: [40, 88], e: [54, 51], w: [54, 66] }, B: { ...DL_B, k2: [46, 70], f2: [42, 88] }, eq: [{ t: 'plate', p: [54, 70], r: 9 }], mus: ['glutes', 'adductors', 'quads'] });
  // Trap bar : plus de flexion de genoux, poignées sur les côtés.
  o.trapbar = mk({ A: { hd: [60, 31], n: [55, 38], h: [39, 59], k: [55, 68], f: [49, 88], e: [51, 52], w: [51, 67] }, B: DL_B, eq: [{ t: 'bar', a: [42, 68], b: [60, 68] }, { t: 'plate', p: [51, 70], r: 9 }], mus: ['quads', 'glutes', 'lombaires'] });
  (o.trapbar.B as any).shift = { 0: [-1, -15] };

  // Squat bulgare : pied arrière posé sur le banc.
  o.bulgarian = mk({
    A: { hd: [49, 33], n: [48, 41], h: [47, 64], k: [63, 72], f: [63, 88], k2: [38, 80], f2: [24, 66], e: [48, 54], w: [49, 67] },
    B: { hd: [49, 21], n: [48, 29], h: [48, 55], k: [57, 72], k2: [40, 70], e: [48, 42], w: [49, 55] },
    eq: [{ t: 'bench', a: [12, 68], b: [30, 68] }, { t: 'db', p: [49, 68], rot: [90, 90] }], mus: ['quads', 'glutes'],
  });

  // Squat avant : barre posée devant les épaules, coudes hauts.
  let d = arms({ hd: [50, 33], n: [47, 42], h: [36, 66], k: [60, 71], f: [51, 88] } as any, -12, 200, -8, 200, { hd: [50, 21], n: [48, 30], h: [45, 56], k: [52, 72] });
  o['front-squat'] = mk({ ...d, eq: [{ t: 'plate', p: [55, 41], r: 8, back: true }], B: { ...d.B, shift: { 0: [1, -12] } }, mus: ['quads'] });
  // Goblet : kettlebell tenue contre la poitrine.
  d = arms({ hd: [51, 34], n: [47, 42], h: [36, 66], k: [60, 71], f: [51, 88] } as any, 80, -100, 80, -100, { hd: [51, 21], n: [48, 30], h: [45, 56], k: [52, 72] });
  o.goblet = mk({ ...d, eq: [{ t: 'kb', p: off(d.A.w, [2, 3]) }], mus: ['quads', 'glutes'] });

  // Hack squat : dos contre le dossier incliné, épaules sous les coussins.
  o.hack = mk({
    A: { hd: [35, 40], n: [39, 48], h: [43, 72], k: [61, 64], f: [60, 87], e: [47, 55], w: [45, 44] },
    B: { hd: [42, 22], n: [44, 31], h: [47, 55], k: [55, 71], e: [52, 38], w: [49, 27] },
    eq: [{ t: 'pad', a: [33, 46], b: [39, 72], w: 2.2, behind: true }, { t: 'bar', a: [56, 88], b: [70, 84] }], mus: ['quads'],
  });
  (o.hack.B as any).shift = { 0: [6, -18] };
  // Pendulum : même idée, trajectoire en arc, buste plus droit.
  o.pendulum = mk({
    A: { hd: [41, 38], n: [42, 47], h: [40, 71], k: [60, 66], f: [56, 88], e: [49, 52], w: [47, 41] },
    B: { hd: [47, 21], n: [47, 30], h: [47, 55], k: [53, 72], e: [53, 36], w: [50, 25] },
    eq: [{ t: 'pad', a: [37, 44], b: [36, 70], w: 2.2, behind: true }, { t: 'post', a: [30, 10], b: [30, 87] }], mus: ['quads', 'glutes'],
  });
  (o.pendulum.B as any).shift = { 0: [9, -16] };
  // Hack squat inversé : poitrine contre le dossier, hanches en arrière.
  o['hack-reverse'] = mk({
    A: { hd: [61, 36], n: [56, 43], h: [37, 65], k: [57, 72], f: [51, 88], e: [62, 50], w: [66, 40] },
    B: { hd: [54, 21], n: [51, 30], h: [46, 55], k: [52, 72], e: [56, 37], w: [60, 27] },
    eq: [{ t: 'pad', a: [64, 38], b: [62, 58], w: 2.2, behind: true }], mus: ['glutes', 'quads'],
  });
  (o['hack-reverse'].B as any).shift = { 0: [-4, -12] };

  // Montées sur banc (normal et lesté plus haut).
  const step = (top: number, load: boolean) => mk({
    A: { hd: [49, 24], n: [47, 33], h: [44, 57], k: [59, 51], f: [62, top - 1], k2: [43, 72], f2: [40, 88], e: [46, 46], w: [46, 60] },
    B: { hd: [59, top - 52], n: [58, top - 43], h: [58, top - 19], k: [61, top - 10], k2: [52, top - 6], f2: [48, top + 4], e: [58, top - 30], w: [58, top - 16] },
    eq: [{ t: 'bench', a: [50, top + 1], b: [74, top + 1] }, ...(load ? [{ t: 'db' as const, p: [46, 61] as [number, number], rot: [90, 90] as [number, number] }] : [])],
    mus: ['quads', 'glutes'],
  });
  o['step-up'] = step(71, true);
  o['stepup-high'] = step(64, true);

  // Adducteurs / abducteurs machine (vue de face, assis).
  const FS = { ...FACE, hd: [50, 28], n: [50, 37], s: [42, 39], s2: [58, 39], h: [50, 64] };
  const legsOpen = { k: [36, 72], f: [34, 86], k2: [64, 72], f2: [66, 86] }, legsClosed = { k: [46, 73], f: [46, 87], k2: [54, 73], f2: [54, 87] };
  const handsF = { e: [40, 52], w: [38, 64], e2: [60, 52], w2: [62, 64] };
  o.adductor = mk({ A: { ...FS, ...legsOpen, ...handsF }, B: legsClosed, eq: [{ t: 'bar', a: [38, 66], b: [62, 66] }], mus: ['adductors'] });
  o.abductor = mk({ A: { ...FS, ...legsClosed, ...handsF }, B: legsOpen, eq: [{ t: 'bar', a: [38, 66], b: [62, 66] }], mus: ['glutes'] });

  // Mollets assis : coussin sur les genoux, talons qui montent.
  o['seated-calf'] = mk({
    A: { ...SEAT, f: [58, 87], e: [50, 56], w: [56, 62] }, B: { k: [56, 63], f: [58, 83], w: [56, 59] },
    eq: [{ t: 'bench', a: [30, 69], b: [50, 69] }, { t: 'pad', a: [50, 61], b: [64, 61], w: 1.8 }, { t: 'post', a: [66, 62], b: [66, 87] }], mus: ['calves'],
  });
  (o['seated-calf'].B as any).shift = { 1: [0, -3] };
  // Mollets à la presse : jambes tendues, seules les chevilles travaillent.
  o['calf-press'] = mk({
    A: { hd: [19, 47], n: [24, 55], h: [36, 74], k: [52, 63], f: [67, 52], e: [31, 67], w: [39, 74] }, B: { f: [69, 47] },
    eq: [{ t: 'bar', a: [16, 50], b: [34, 79] }, { t: 'bar', a: [63, 46], b: [73, 60] }], mus: ['calves'],
  });
  (o['calf-press'].B as any).shift = { 1: [2, -4] };
  // Mollets unilatéral sur une marche, haltère en main.
  o['calf-uni'] = mk({
    A: { hd: [51, 24], n: [50, 32], h: [50, 57], k: [51, 72], f: [52, 86], k2: [47, 73], f2: [40, 79], e: [51, 47], w: [52, 60] },
    B: { hd: [51, 20], n: [50, 28], h: [50, 53], k: [51, 68], f: [52, 83], k2: [47, 69], f2: [40, 75], e: [51, 43], w: [52, 56] },
    eq: [{ t: 'bar', a: [44, 87], b: [62, 87] }, { t: 'db', p: [52, 61], rot: [90, 90] }], mus: ['calves'],
  });
  o['smith-calf'] = v('calf', { eq: [rails(54), { t: 'bar', a: [40, 85], b: [64, 85] }, { t: 'plate', p: [47, 30], r: 7, back: true }], B: { ...BASE.calf.B, shift: { 2: [0, 5] } } });
  (o['smith-calf'].A as any).e = [42, 42]; (o['smith-calf'].A as any).w = [47, 31];
  (o['smith-calf'].B as any).e = [42, 47]; (o['smith-calf'].B as any).w = [47, 36];
  // Mollets donkey : buste penché sous le coussin.
  o['calf-donkey'] = mk({
    A: { hd: [74, 45], n: [66, 47], h: [44, 50], k: [45, 70], f: [46, 86], e: [66, 58], w: [70, 64] },
    B: { hd: [74, 41], n: [66, 43], h: [44, 46], k: [45, 66], f: [46, 83], e: [66, 54] },
    eq: [{ t: 'pad', a: [38, 46], b: [50, 46], w: 1.6, behind: true }, { t: 'bar', a: [64, 66], b: [76, 66] }, { t: 'post', a: [74, 66], b: [74, 87] }], mus: ['calves'],
  });
  (o['calf-donkey'].B as any).shift = { 0: [0, -4] };

  o['smith-squat'] = v('squat', { eq: [rails(49), ...(BASE.squat.eq || [])] });
  o['pause-squat'] = v('squat', { A: { ...SQ_A, h: [36, 69], k: [61, 72], hd: [56, 37], n: [51, 44] }, mus: ['quads', 'glutes'] });
  o['box-squat'] = v('squat', { eq: [{ t: 'bench', a: [24, 72], b: [42, 72] }, ...(BASE.squat.eq || [])], mus: ['glutes', 'ischios', 'quads'] });
  // Ceinture : charge suspendue entre les jambes, mains sur la barre devant.
  o['belt-squat'] = mk({
    A: { hd: [52, 37], n: [48, 45], h: [38, 68], k: [60, 72], f: [52, 88], e: [57, 53], w: [64, 58] },
    B: { hd: [51, 21], n: [49, 30], h: [47, 56], k: [52, 72], e: [56, 40], w: [64, 46] },
    eq: [{ t: 'plate', p: [41, 72], r: 6 }, { t: 'bar', a: [64, 52], b: [64, 87] }], mus: ['quads', 'glutes'],
  });
  (o['belt-squat'].B as any).shift = { 1: [0, -12] };

  // Presse unilatérale : une jambe pousse, l'autre est posée.
  o['legpress-uni'] = v('legpress', { A: { ...(BASE.legpress.A as any), k2: [40, 62], f2: [47, 76] }, mus: ['quads', 'glutes'] });
  // Presse horizontale : on pousse le plateau vertical.
  o['legpress-h'] = mk({
    A: { hd: [23, 50], n: [27, 58], h: [36, 76], k: [47, 58], f: [57, 74], e: [32, 70], w: [40, 76] }, B: { k: [53, 72], f: [69, 74] },
    eq: [{ t: 'pad', a: [18, 48], b: [31, 78], w: 2.2, behind: true }, { t: 'bar', a: [60, 62], b: [61, 86] }], mus: ['quads', 'glutes'],
  });
  (o['legpress-h'].B as any).shift = { 1: [12, 0] };

  // Fentes : marchées (la jambe arrière passe devant), arrière (retour pieds joints), latérales (face).
  const LU_A = BASE.lunge.A as any;
  o['lunge-walk'] = mk({ A: LU_A, B: { hd: [56, 21], n: [55, 29], h: [55, 55], k: [61, 72], f: [63, 88], k2: [62, 62], f2: [58, 76], e: [55, 42], w: [56, 55] }, eq: BASE.lunge.eq, mus: ['quads', 'glutes'] });
  o['lunge-rev'] = mk({ A: { ...LU_A, k2: [36, 84], f2: [20, 87] }, B: { hd: [55, 21], n: [55, 29], h: [55, 55], k: [61, 71], f: [62, 88], k2: [56, 72], f2: [57, 88], e: [55, 42], w: [56, 55] }, eq: BASE.lunge.eq, mus: ['glutes', 'quads'] });
  o['lunge-side'] = mk({
    A: { ...FACE, hd: [42, 35], n: [43, 44], s: [35, 46], s2: [51, 46], h: [44, 66], k: [30, 76], f: [26, 88], k2: [58, 78], f2: [70, 88], e: [38, 58], w: [42, 68], e2: [48, 58], w2: [44, 68] },
    B: { hd: [50, 21], n: [50, 30], s: [42, 32], s2: [58, 32], h: [50, 56], k: [46, 72], f: [45, 88], k2: [54, 72], f2: [55, 88], e: [44, 46], w: [48, 58], e2: [56, 46], w2: [52, 58] },
    eq: [{ t: 'db', p: [43, 70], rot: [90, 90] }], mus: ['adductors', 'glutes', 'quads'],
  });
  o['smith-lunge'] = v('lunge', { A: { ...LU_A, e: [40, 45], w: [46, 35] }, B: { ...(BASE.lunge.B as any), e: [40, 39], w: [46, 29] }, eq: [rails(47), { t: 'plate', p: [45, 34], r: 7, back: true }] });

  // Leg curl assis / unilatéral / debout.
  o['legcurl-seated'] = mk({ A: { ...SEAT, k: [57, 64], f: [74, 62], e: [50, 56], w: [56, 62] }, B: { f: [60, 81] }, eq: [{ t: 'bench', a: [30, 69], b: [50, 69] }, { t: 'pad', a: [50, 58], b: [62, 58], w: 1.6 }, { t: 'lever', a: [58, 60], b: [74, 62] }], mus: ['ischios'] });
  o['legcurl-uni'] = v('legcurl', { A: { ...(BASE.legcurl.A as any), k2: [72, 58], f2: [89, 60] }, mus: ['ischios'] });
  o['leg-curl-stand'] = mk({
    A: { hd: [55, 23], n: [53, 32], h: [49, 56], k: [52, 72], f: [52, 87], k2: [48, 72], f2: [47, 88], e: [60, 42], w: [66, 48] }, B: { f: [38, 76] },
    eq: [{ t: 'pad', a: [58, 50], b: [58, 64], w: 2, behind: true }, { t: 'lever', a: [52, 74], b: [52, 87] }], mus: ['ischios'],
  });

  // Hip thrust unilatéral / pont fessier / glute drive.
  const HT_A = BASE.hipthrust.A as any;
  o['hipthrust-uni'] = mk({ A: { ...HT_A, k2: [62, 44], f2: [78, 40] }, B: { ...(BASE.hipthrust.B as any), k2: [64, 54], f2: [80, 50] }, eq: [{ t: 'bench', a: [12, 62], b: [34, 62] }], mus: ['glutes'] });
  o['glute-bridge'] = mk({ A: { hd: [18, 84], n: [26, 84], h: [48, 85], k: [62, 70], f: [70, 87], e: [34, 86], w: [44, 86] }, B: { h: [50, 70] }, mus: ['glutes', 'ischios'] });
  o['glute-drive'] = v('hipthrust', { eq: [{ t: 'bench', a: [12, 62], b: [34, 62] }, { t: 'pad', a: [46, 53], b: [60, 53], w: 1.8 }, { t: 'post', a: [66, 50], b: [66, 87] }], mus: ['glutes'] });
  (o['glute-drive'].B as any).shift = { 1: [-4, 18] };

  // Squat sauté : on décolle du sol.
  o['jump-squat'] = mk({
    A: { hd: [55, 36], n: [50, 43], h: [37, 67], k: [61, 71], f: [51, 88], e: [44, 55], w: [55, 52] },
    B: { hd: [51, 13], n: [49, 22], h: [47, 47], k: [50, 63], f: [50, 80], e: [44, 9], w: [46, -2] }, mus: ['quads', 'glutes'],
  });

  // Kickbacks fessiers : machine et poulie.
  o['glute-kick-m'] = mk({
    A: { hd: [66, 31], n: [60, 37], h: [46, 53], k: [54, 66], f: [55, 80], k2: [48, 70], f2: [48, 88], e: [64, 48], w: [70, 52] }, B: { k: [30, 52], f: [16, 46] },
    eq: [{ t: 'pad', a: [62, 40], b: [58, 54], w: 2, behind: true }, { t: 'post', a: [72, 50], b: [72, 87] }], mus: ['glutes'],
  });
  o['cable-kickback'] = mk({
    A: { hd: [57, 25], n: [55, 33], h: [49, 57], k: [52, 72], f: [52, 87], k2: [50, 72], f2: [49, 88], e: [64, 40], w: [72, 42] }, B: { k: [40, 70], f: [28, 80] },
    eq: [{ t: 'post', a: [74, 10], b: [74, 87] }, { t: 'cable', a: [72, 85], b: [52, 87] }], mus: ['glutes'],
  });

  // Sissy squat : genoux en avant, buste incliné vers l'arrière, talons décollés.
  o.sissy = mk({
    A: { hd: [33, 33], n: [37, 41], h: [46, 63], k: [63, 74], f: [56, 87], e: [48, 47], w: [61, 45] },
    B: { hd: [51, 21], n: [50, 30], h: [50, 55], k: [52, 72], f: [51, 88], e: [57, 40], w: [70, 39] }, mus: ['quads'],
  });

  // Nordic curl : à genoux, chevilles bloquées, on descend vers l'avant.
  o.nordic = mk({
    A: { hd: [47, 33], n: [46, 42], h: [44, 66], k: [42, 86], f: [24, 86], e: [52, 54], w: [60, 50] },
    B: { hd: [82, 72], n: [74, 72], h: [57, 76], e: [80, 82], w: [86, 86] },
    eq: [{ t: 'pad', a: [18, 82], b: [28, 82], w: 1.6, behind: true }], mus: ['ischios'],
  });
  // Pull-through : dos à la poulie, corde entre les jambes.
  o['pull-through'] = mk({
    A: { hd: [66, 40], n: [60, 44], h: [42, 54], k: [48, 70], f: [46, 88], e: [52, 58], w: [44, 70] },
    B: { hd: [52, 22], n: [51, 31], h: [49, 56], k: [50, 72], e: [52, 46], w: [58, 58] },
    eq: [{ t: 'post', a: [8, 30], b: [8, 87] }, { t: 'rope', a: [10, 84], b: [44, 70] }], mus: ['glutes', 'ischios'],
  });
  void STAND; void SQ_B;
  return o;
}
export const JAMBES = build();
