import { Anim, Eq } from '../engine';
import { arms, BASE, LIE, mk, off, SEAT, shift, STAGGER, v } from '../base';

const SEAT_LP = { hd: [50, 37], n: [50, 45], h: [47, 67], k: [65, 66], f: [65, 87] } as any;
const LP_EQ: Eq[] = [{ t: 'bar', a: [38, 69], b: [58, 69] }, { t: 'bar', a: [64, 61], b: [72, 61] }];
const rails = (x: number): Eq => ({ t: 'post', a: [x, 8], b: [x, 87] });

function build() {
  const o: Record<string, Anim> = {};
  o.deadlift = BASE.deadlift;
  o.pullup = BASE.pullup;
  o['row-bar'] = BASE.row;
  o['lat-pull'] = BASE.latpull;
  o['row-cable'] = BASE.cablerow;

  // Rowing haltère : genou et main posés sur le banc, l'autre bras tire.
  const RDB = { hd: [70, 44], n: [62, 47], h: [36, 52], k: [33, 70], f: [30, 88], k2: [40, 63], f2: [27, 63], e2: [62, 56], w2: [63, 64] } as any;
  let d = arms(RDB, -160, 95, 90, 90);
  o['row-db'] = mk({ ...d, eq: [{ t: 'bench', a: [24, 66], b: [68, 66] }, { t: 'db', p: off(d.A.w, [0, 1]) }], mus: ['lats', 'traps', 'biceps'] });

  // Tractions supination : coudes devant, buste plus droit.
  o.chinup = v('pullup', { A: { ...BASE.pullup.A, e: [56, 25], w: [50, 13] }, B: { ...BASE.pullup.B, e: [54, 30] }, eq: [{ t: 'bar', a: [26, 13], b: [74, 13] }], mus: ['biceps', 'lats'] });

  // Rowing T-bar : barre ancrée au sol derrière, disques au bout.
  o.tbar = v('row', { eq: [{ t: 'lever', a: [8, 86], b: BASE.row.A.w }, { t: 'plate', p: off(BASE.row.A.w, [-3, 3]), r: 7 }], mus: ['lats', 'traps', 'lombaires'] });

  // Pull-over poulie, allongé : bras tendus qui reviennent de derrière la tête au-dessus de la poitrine.
  const LIE2 = shift(LIE, -10);
  d = arms(LIE2, -88, -90, 6, 10);
  o.pullover = mk({ ...d, eq: [{ t: 'bench', a: [12, 65], b: [70, 65] }, { t: 'post', a: [96, 40], b: [96, 87] }, { t: 'cableh', a: [94, 84], b: d.A.w }], mus: ['lats', 'pec'] });

  // Extensions lombaires sur banc à 45° : on remonte en ligne droite.
  const HYP = { hd: [57, 83], n: [53, 76], h: [40, 60], k: [29, 73], f: [20, 85] } as any;
  d = arms(HYP, 60, -150, 30, -150, { hd: [67, 44], n: [60, 49] });
  o.hyperext = mk({ ...d, eq: [{ t: 'pad', a: [36, 66], b: [45, 58], w: 2.4, behind: true }, { t: 'post', a: [40, 64], b: [40, 87] }, { t: 'pad', a: [17, 88], b: [24, 82], w: 1.4, behind: true }], mus: ['lombaires', 'glutes', 'ischios'] });

  // Rowing machine buste appuyé.
  const SR = { hd: [49, 32], n: [47, 41], h: [40, 66], k: [56, 66], f: [58, 88] } as any;
  d = arms(SR, 5, 0, 165, 8);
  o['seal-row'] = mk({ ...d, eq: [{ t: 'bench', a: [30, 69], b: [50, 69] }, { t: 'pad', a: [55, 38], b: [55, 56], w: 2.2, behind: true }, { t: 'lever', a: [72, 82], b: d.A.w }], mus: ['lats', 'traps'] });

  // Rowing Pendlay : buste à l'horizontale, la barre repart du sol à chaque répétition.
  const PEN = { hd: [72, 41], n: [64, 44], h: [40, 46], k: [47, 66], f: [44, 88] } as any;
  d = arms(PEN, -158, 96, 90, 90);
  o.pendlay = mk({ ...d, eq: [{ t: 'plate', p: off(d.A.w, [0, 2]), r: 9 }], mus: ['lats', 'traps', 'lombaires'] });

  // Rowing unilatéral poulie, debout.
  const RCU = { hd: [57, 26], n: [55, 34], h: [48, 57], k: [53, 72], f: [52, 88], k2: [43, 72], f2: [39, 88] } as any;
  d = arms(RCU, 8, 4, 168, 10);
  o['row-cable-uni'] = mk({ ...d, eq: [{ t: 'post', a: [94, 10], b: [94, 87] }, { t: 'cableh', a: [92, 44], b: d.A.w }], mus: ['lats', 'delt'] });

  // Tirage vertical : prise serrée (coudes devant), unilatéral, prise large (grande amplitude), machine convergente.
  d = arms(SEAT_LP, 100, -80, -95, -92);
  o['lat-close'] = mk({ ...d, eq: [...LP_EQ, { t: 'cableh', a: [48, 3], b: d.A.w }], mus: ['lats', 'biceps'] });
  d = arms({ ...SEAT_LP, e2: [60, 58], w2: [66, 64] }, 125, -72, -95, -92);
  o['lat-uni'] = mk({ ...d, eq: [...LP_EQ, { t: 'cableh', a: [48, 3], b: d.A.w }], mus: ['lats'] });
  d = arms(SEAT_LP, 150, -78, -110, -95);
  o['lat-wide'] = mk({ ...d, eq: [...LP_EQ, { t: 'cableh', a: [44, 3], b: d.A.w }], mus: ['lats'] });
  d = arms(SEAT_LP, 120, -70, -80, -85);
  o['pulldown-conv'] = mk({ ...d, eq: [...LP_EQ, { t: 'lever', a: [70, 6], b: d.A.w }], mus: ['lats', 'biceps'] });

  // Tractions lestées : disque accroché à la ceinture.
  o['pullup-weighted'] = v('pullup', { eq: [...(BASE.pullup.eq || []), { t: 'plate', p: off(BASE.pullup.A.h, [2, 4]), r: 5 }], mus: ['lats', 'biceps'] });

  // Tractions australiennes : sous une barre basse, corps gainé.
  o['pullup-aus'] = mk({
    A: { hd: [72, 55], n: [64, 58], h: [40, 70], k: [27, 79], f: [14, 86], e: [54, 51], w: [66, 48] },
    B: { hd: [73, 66], n: [64, 66], h: [40, 76], k: [27, 82], e: [62, 57] },
    eq: [{ t: 'bar', a: [56, 48], b: [80, 48] }, { t: 'post', a: [78, 48], b: [78, 87] }], mus: ['lats', 'biceps'],
  });

  // Good morning : barre sur la nuque, charnière de hanche.
  d = arms({ hd: [51, 22], n: [50, 31], h: [50, 56], k: [51, 72], f: [50, 88] } as any, 120, -70, 171, -19, { hd: [67, 38], n: [60, 42], h: [44, 55], k: [49, 71] });
  o['good-morning'] = mk({ ...d, eq: [{ t: 'plate', p: [47, 30], r: 7, back: true }], B: { ...d.B, shift: { 0: [11, 11] } }, mus: ['lombaires', 'ischios', 'glutes'] });

  // Rack pull : la barre part des genoux, posée sur les sécurités.
  o['rack-pull'] = mk({
    A: { hd: [62, 28], n: [56, 34], h: [42, 54], k: [48, 70], f: [45, 88], e: [56, 49], w: [57, 63] },
    B: BASE.deadlift.B, eq: [{ t: 'bar', a: [62, 66], b: [62, 87] }, { t: 'plate', p: [57, 66], r: 9 }], mus: ['traps', 'lombaires', 'glutes'],
  });

  // Tractions machine assistée : genoux sur le coussin qui pousse vers le haut.
  o['assist-pullup'] = v('pullup', {
    A: { ...BASE.pullup.A, k: [52, 72], f: [62, 77] }, B: { ...BASE.pullup.B, k: [52, 79], f: [62, 84] },
    eq: [...(BASE.pullup.eq || []), { t: 'pad', a: [48, 75], b: [64, 75], w: 1.6, behind: true }, { t: 'post', a: [66, 76], b: [66, 87] }], mus: ['lats', 'biceps'],
  });
  (o['assist-pullup'].B as any).shift = { 1: [0, 7] };

  // Machines de tirage : haut (vers le bas et l'arrière) et bas.
  d = arms(SR, -40, -40, 130, -55);
  o['high-row'] = mk({ ...d, eq: [{ t: 'bench', a: [30, 69], b: [50, 69] }, { t: 'pad', a: [55, 40], b: [55, 56], w: 2.2, behind: true }, { t: 'lever', a: [76, 8], b: d.A.w }], mus: ['traps', 'lats'] });
  d = arms(SR, 22, 18, 152, 8);
  o['low-row'] = mk({ ...d, eq: [{ t: 'bench', a: [30, 69], b: [50, 69] }, { t: 'pad', a: [55, 40], b: [55, 56], w: 2.2, behind: true }, { t: 'lever', a: [72, 86], b: d.A.w }], mus: ['lats', 'traps'] });

  // Rowing buste appuyé haltères : poitrine sur le banc incliné.
  const CR = { hd: [66, 40], n: [60, 47], h: [42, 70], k: [36, 80], f: [30, 88] } as any;
  d = arms(CR, -160, 95, 90, 90);
  o['chest-row'] = mk({ ...d, eq: [{ t: 'bench', a: [46, 78], b: [62, 55] }, { t: 'db', p: off(d.A.w, [0, 1]) }], mus: ['lats', 'traps', 'delt'] });

  // Tirage bras tendus : debout, bras qui descendent de la tête aux cuisses.
  const SA = { hd: [57, 25], n: [54, 33], h: [47, 57], k: [51, 72], f: [49, 88] } as any;
  d = arms(SA, -38, -34, 78, 80);
  o['straight-arm'] = mk({ ...d, eq: [{ t: 'post', a: [94, 6], b: [94, 87] }, { t: 'cableh', a: [92, 10], b: d.A.w }], mus: ['lats'] });

  o['smith-row'] = v('row', { eq: [rails(60), ...(BASE.row.eq || [])], mus: ['lats', 'traps', 'biceps'] });

  // Meadows row : appuis décalés, une main tire le bout de la barre en landmine.
  const MR = { hd: [66, 37], n: [59, 41], h: [41, 52], k: [47, 70], f: [45, 88], k2: [32, 70], f2: [26, 88], e2: [56, 56], w2: [58, 64] } as any;
  d = arms(MR, -150, 98, 90, 90);
  o.meadows = mk({ ...d, eq: [{ t: 'lever', a: [96, 86], b: d.A.w }, { t: 'plate', p: off(d.A.w, [3, 3]), r: 6 }], mus: ['lats', 'traps'] });
  return o;
}
export const DOS = build();
void STAGGER; void SEAT;
