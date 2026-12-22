import { Anim, Eq } from '../engine';
import { arms, BASE, mk, off, SEAT, STAND, v } from '../base';

/** Assis sur un banc à dossier droit. */
const SB = { hd: [51, 30], n: [50, 39], h: [48, 64], k: [64, 64], f: [64, 88] } as any;
const SB_EQ: Eq[] = [{ t: 'bench', a: [36, 67], b: [56, 67] }, { t: 'pad', a: [44, 38], b: [44, 64], w: 2, behind: true }];
/** Vue de face, assis. */
const FSEAT = { face: true, hd: [50, 28], n: [50, 37], s: [42, 39], s2: [58, 39], h: [50, 64], k: [44, 74], f: [44, 88], k2: [56, 74], f2: [56, 88] } as any;

function build() {
  const o: Record<string, Anim> = {};
  o.ohp = BASE.ohp;
  o['lat-raise'] = BASE.lateral;
  o['face-pull'] = BASE.facepull;
  o.shrug = BASE.shrug;
  o['ohp-db'] = v('ohp', { eq: [{ t: 'db', p: [52, 8] }] });

  // Arnold : assis, haltères qui tournent pendant la poussée.
  let d = arms(SB, -64, -112, 72, -98);
  o.arnold = mk({ ...d, eq: [...SB_EQ, { t: 'db', p: off(d.A.w, [0, -1]), rot: [0, 90] }], mus: ['delt', 'triceps'] });

  // Élévations frontales : bras tendu monté devant à l'horizontale.
  d = arms(STAND, -2, -2, 86, 88);
  o['front-raise'] = mk({ ...d, eq: [{ t: 'db', p: off(d.A.w, [1, 0]), rot: [90, 90] }], mus: ['delt'] });

  // Oiseau : penché à l'horizontale, bras tendus qui montent.
  const BENT = { hd: [70, 37], n: [63, 41], h: [41, 50], k: [48, 68], f: [45, 88] } as any;
  d = arms(BENT, -96, -98, 90, 92);
  o['rear-fly'] = mk({ ...d, eq: [{ t: 'db', p: off(d.A.w, [0, -1]), rot: [90, 90] }], mus: ['delt', 'traps'] });

  // Rowing menton : barre des cuisses au menton, coudes hauts.
  d = arms(STAND, 182, 0, 90, 90);
  o['upright-row'] = mk({ ...d, eq: [{ t: 'plate', p: off(d.A.w, [1, 0]), r: 6 }], mus: ['delt', 'traps'] });

  // Élévation latérale poulie (face) : câble venant de la poulie basse de l'autre côté.
  const LAT = BASE.lateral.A as any;
  o['cable-lat'] = mk({
    A: { ...LAT, e: [32, 32], w: [21, 34], e2: [64, 41], w2: [71, 44] }, B: { e: [44, 47], w: [47, 59] },
    eq: [{ t: 'post', a: [74, 20], b: [74, 87] }, { t: 'cableh', a: [72, 85], b: [21, 34] }], mus: ['delt'],
  });

  d = arms(SB, -62, -114, 36, -112);
  o['smith-ohp'] = mk({ ...d, eq: [{ t: 'post', a: [56, 4], b: [56, 87] }, ...SB_EQ, { t: 'plate', p: off(d.A.w, [0, -1]), r: 7 }], mus: ['delt', 'triceps'] });
  d = arms(SB, -62, -114, 36, -112);
  o['seated-ohp'] = mk({ ...d, eq: [...SB_EQ, { t: 'plate', p: off(d.A.w, [0, -1]), r: 7 }], mus: ['delt', 'triceps'] });

  // Élévations latérales assis (face).
  o['lateral-seated'] = mk({
    A: { ...FSEAT, e: [32, 40], w: [21, 42], e2: [68, 40], w2: [79, 42] }, B: { e: [39, 52], w: [38, 64], e2: [61, 52], w2: [62, 64] },
    eq: [{ t: 'bar', a: [38, 66], b: [62, 66] }, { t: 'db', p: [20, 42] }, { t: 'db', p: [80, 42] }], mus: ['delt'],
  });
  // Élévations latérales machine (face) : coudes pliés contre les coussins.
  o['lateral-machine'] = mk({
    A: { ...FSEAT, e: [31, 40], w: [30, 29], e2: [69, 40], w2: [70, 29] }, B: { e: [40, 53], w: [36, 43], e2: [60, 53], w2: [64, 43] },
    eq: [{ t: 'bar', a: [38, 66], b: [62, 66] }, { t: 'post', a: [50, 20], b: [50, 66] }, { t: 'pad', a: [29, 36], b: [30, 44], w: 2, behind: true }, { t: 'pad', a: [71, 36], b: [70, 44], w: 2, behind: true }],
    mus: ['delt'],
  });
  (o['lateral-machine'].B as any).shift = { 2: [11, 12], 3: [-11, 12] };

  // Oiseau poulie : bras tendus ramenés de l'avant vers l'arrière.
  d = arms(STAND, -175, -178, -12, -8);
  o['rear-cable'] = mk({ ...d, eq: [{ t: 'post', a: [94, 10], b: [94, 87] }, { t: 'cableh', a: [92, 26], b: d.A.w }], mus: ['delt', 'traps'] });
  // Oiseau machine : buste contre le coussin, bras tendus qui partent vers l'arrière.
  const RM = { hd: [50, 32], n: [48, 41], h: [40, 66], k: [56, 66], f: [58, 88] } as any;
  d = arms(RM, 186, 184, 2, 0);
  o['rear-machine'] = mk({ ...d, eq: [{ t: 'bench', a: [30, 69], b: [50, 69] }, { t: 'pad', a: [56, 38], b: [56, 58], w: 2.2, behind: true }, { t: 'lever', a: [47, 10], b: d.A.w }], mus: ['delt', 'traps'] });

  // Élévations en Y : poitrine sur le banc incliné, bras dans le prolongement du buste.
  const CR = { hd: [66, 40], n: [60, 47], h: [42, 70], k: [36, 80], f: [30, 88] } as any;
  d = arms(CR, -50, -50, 90, 90);
  o['y-raise'] = mk({ ...d, eq: [{ t: 'bench', a: [46, 78], b: [62, 55] }, { t: 'db', p: off(d.A.w, [0, -1]), rot: [90, 90] }], mus: ['traps', 'delt'] });

  // Shrugs à la barre (profil) : seules les épaules montent.
  d = arms(STAND, 92, 90, 92, 90, { hd: [51, 19], n: [50, 28] });
  o['shrug-bar'] = mk({ ...d, eq: [{ t: 'plate', p: off(d.A.w, [1, 0]), r: 7 }], mus: ['traps'] });
  // Shrugs machine : coussins sur les épaules, poignées sur les côtés.
  d = arms(STAND, 92, 90, 92, 90, { hd: [51, 19], n: [50, 28] });
  o['shrug-machine'] = mk({ ...d, eq: [{ t: 'pad', a: [44, 29], b: [56, 29], w: 1.6, behind: true }, { t: 'post', a: [40, 29], b: [40, 87] }, { t: 'lever', a: [38, 62], b: d.A.w }], mus: ['traps'] });
  (o['shrug-machine'].B as any).shift = { 0: [0, -3] };

  // Push press : flexion des jambes puis poussée explosive.
  d = arms(STAND, -62, -114, 36, -112, { hd: [50, 26], n: [49, 35], h: [47, 60], k: [55, 74] });
  o['push-press'] = mk({ ...d, eq: [{ t: 'plate', p: off(d.A.w, [0, -1]), r: 7 }], mus: ['delt', 'triceps', 'quads'] });

  // Développé épaules machine.
  d = arms(SEAT, -62, -114, 36, -112);
  o['shoulder-press-m'] = mk({ ...d, eq: [{ t: 'bench', a: [30, 69], b: [50, 69] }, { t: 'pad', a: [37, 40], b: [37, 66], w: 2.2, behind: true }, { t: 'lever', a: [30, 30], b: d.A.w }], mus: ['delt', 'triceps'] });

  // Élévation frontale poulie : câble qui passe entre les jambes depuis l'arrière.
  d = arms(STAND, -2, -2, 95, 96);
  o['cable-front'] = mk({ ...d, eq: [{ t: 'post', a: [28, 40], b: [28, 87] }, { t: 'cableh', a: [30, 85], b: d.A.w }], mus: ['delt'] });
  // Rowing menton poulie (corde).
  d = arms(STAND, 182, 0, 90, 90);
  o['cable-upright'] = mk({ ...d, eq: [{ t: 'post', a: [64, 70], b: [64, 87] }, { t: 'rope', a: [62, 86], b: d.A.w }], mus: ['delt', 'traps'] });
  return o;
}
export const EPAULES = build();
