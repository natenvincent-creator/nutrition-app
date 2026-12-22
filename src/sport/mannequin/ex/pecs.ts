import { Anim, Eq, P } from '../engine';
import { arms, BASE, LIE, mk, off, SEAT, shift, shoulder, STAGGER, STAND, v } from '../base';

const BENCH: Eq = { t: 'bench', a: [22, 65], b: [80, 65] };
/** Développé allongé : bras tendus vers le haut (A) puis barre à la poitrine (B). */
const pressLie = (body = LIE, up = -88) => arms(body, up, -90, 195, -38);
const rails = (x: number): Eq => ({ t: 'post', a: [x, 8], b: [x, 87] });
const seatBack = (body: { n: P; h: P }): Eq => ({ t: 'pad', a: off(body.n, [-5, 1]), b: off(body.h, [-5, 0]), w: 2.2, behind: true });
const seatEq = (body: { n: P; h: P }): Eq[] => [{ t: 'bench', a: [30, 69], b: [50, 69] }, seatBack(body)];

function build() {
  const o: Record<string, Anim> = {};
  o.bench = BASE.bench;
  o['bench-inc'] = BASE.incline;
  o.dips = BASE.dips;
  o.fly = BASE.fly;
  o.pushup = BASE.pushup;

  // Pec deck : assis, avant-bras verticaux sur les coussins, les bras se referment devant.
  let d = arms(SEAT, 175, -90, 5, -90);
  o['pec-deck'] = mk({ ...d, eq: [...seatEq(SEAT), { t: 'lever', a: [shoulder(SEAT)[0], 12], b: d.A.w }], mus: ['pec', 'delt'] });

  d = pressLie();
  o['db-bench'] = mk({ ...d, eq: [BENCH, { t: 'db', p: off(d.A.w, [0, -1]) }], mus: ['pec', 'triceps', 'delt'] });

  // Décliné : tête plus basse que les hanches, pieds calés.
  const DEC = { hd: [79, 70], n: [71, 67], h: [44, 58], k: [31, 52], f: [24, 64] } as any;
  d = arms(DEC, -88, -90, 195, -38);
  o.decline = mk({ ...d, eq: [{ t: 'bench', a: [26, 62], b: [80, 74] }, { t: 'pad', a: [20, 66], b: [27, 66], w: 1.6 }, { t: 'plate', p: off(d.A.w, [0, -3]), r: 8 }], mus: ['pec', 'triceps'] });

  // Vis-à-vis à mi-hauteur : bras ouverts en arrière, ramenés devant la poitrine.
  d = arms(STAGGER, 178, 182, 8, 4);
  o['cable-cross'] = mk({ ...d, eq: [{ t: 'post', a: [6, 10], b: [6, 87] }, { t: 'cableh', a: [8, 36], b: d.A.w }], mus: ['pec'] });

  // Presse pectorale assise : poignées poussées à l'horizontale.
  d = arms(SEAT, 172, -8, 0, 0);
  o['chest-press'] = mk({ ...d, eq: [...seatEq(SEAT), { t: 'lever', a: [46, 14], b: d.A.w }], mus: ['pec', 'triceps'] });

  d = arms(BASE.incline.A as any, -88, -90, 200, -40);
  o['bench-inc-bb'] = mk({ ...d, eq: [{ t: 'bench', a: [38, 70], b: [70, 42] }, { t: 'plate', p: off(d.A.w, [0, -2]), r: 8 }], mus: ['pec', 'delt'] });

  // Écarté incliné : bras quasi tendus qui s'ouvrent.
  const INC = BASE.incline.A as any;
  o['fly-inc'] = mk({
    A: { ...INC, e: [66, 36], w: [68, 24], e2: [58, 36], w2: [56, 24] }, B: { e: [75, 45], w: [81, 38], e2: [52, 47], w2: [45, 42] },
    eq: [{ t: 'bench', a: [38, 70], b: [70, 42] }, { t: 'db', p: [68, 23] }, { t: 'db', p: [56, 23] }], mus: ['pec'],
  });

  // Pompes pieds surélevés.
  o['pushup-feet'] = mk({
    A: { hd: [79, 63], n: [70, 66], h: [43, 66], k: [28, 64], f: [14, 63], e: [69, 76], w: [70, 87] },
    B: { hd: [80, 76], n: [71, 78], h: [44, 72], k: [28, 66], f: [14, 63], e: [61, 80] },
    eq: [{ t: 'bench', a: [4, 66], b: [24, 66] }], mus: ['pec', 'delt', 'triceps'],
  });
  // Pompes diamant : mains sous la poitrine, coudes serrés le long du corps.
  o['pushup-dia'] = mk({
    A: { hd: [79, 62], n: [70, 66], h: [43, 72], k: [28, 79], f: [13, 86], e: [65, 76], w: [64, 87] },
    B: { hd: [80, 74], n: [71, 77], h: [44, 80], k: [29, 83], f: [13, 87], e: [55, 80] },
    mus: ['triceps', 'pec'],
  });

  d = pressLie();
  o['smith-bench'] = mk({ ...d, eq: [rails(76), BENCH, { t: 'plate', p: off(d.A.w, [0, -2]), r: 8 }], mus: ['pec', 'triceps'] });

  // Pull-over haltère : bras tendus qui passent derrière la tête.
  const LIE2 = shift(LIE, -8);
  d = arms(LIE2, -88, -90, 8, 12);
  o['db-pullover'] = mk({ ...d, eq: [{ t: 'bench', a: [14, 65], b: [72, 65] }, { t: 'db', p: off(d.A.w, [0, -1]), rot: [90, 90] }], mus: ['pec', 'lats'] });

  // Landmine : barre ancrée au sol devant, poussée vers le haut et l'avant.
  const LM = { hd: [47, 24], n: [47, 33], h: [45, 57], k: [50, 72], f: [50, 88], k2: [40, 73], f2: [35, 88] } as any;
  d = arms(LM, 80, -72, -38, -38);
  o['landmine-press'] = mk({ ...d, eq: [{ t: 'lever', a: [96, 86], b: d.A.w }, { t: 'plate', p: [93, 82], r: 5 }], mus: ['pec', 'delt'] });

  // Presse inclinée machine : dossier incliné, poussée vers le haut et l'avant.
  const RECL = { hd: [33, 35], n: [35, 44], h: [42, 68], k: [57, 66], f: [59, 88] } as any;
  d = arms(RECL, 165, -40, -32, -32);
  o['chest-press-inc'] = mk({ ...d, eq: [{ t: 'bench', a: [32, 70], b: [52, 70] }, { t: 'pad', a: [30, 42], b: [37, 68], w: 2.2, behind: true }, { t: 'lever', a: [30, 10], b: d.A.w }], mus: ['pec', 'delt'] });
  // Presse déclinée machine : poussée vers le bas et l'avant.
  d = arms(SEAT, 165, 25, 22, 22);
  o['chest-press-dec'] = mk({ ...d, eq: [...seatEq(SEAT), { t: 'lever', a: [44, 12], b: d.A.w }], mus: ['pec', 'triceps'] });
  // Convergente : poignées larges et hautes qui se rejoignent plus bas devant.
  d = arms(SEAT, 185, -20, 12, 12);
  o['chest-press-conv'] = mk({ ...d, eq: [...seatEq(SEAT), { t: 'lever', a: [40, 6], b: d.A.w }], mus: ['pec', 'triceps'] });

  // Développé couché à la poulie : câbles qui montent du sol.
  d = pressLie();
  o['cable-press'] = mk({ ...d, eq: [BENCH, { t: 'cableh', a: [74, 86], b: d.A.w }], mus: ['pec', 'triceps'] });

  // Floor press : allongé au sol, genoux pliés, coudes qui touchent le sol.
  const FLOOR = { hd: [80, 81], n: [71, 83], h: [43, 85], k: [30, 72], f: [22, 86] } as any;
  d = arms(FLOOR, -88, -90, 178, -55);
  o['floor-press'] = mk({ ...d, eq: [{ t: 'db', p: off(d.A.w, [0, -1]) }], mus: ['triceps', 'pec'] });

  // Svend press : disque serré entre les paumes, poussé devant la poitrine.
  d = arms(STAND, 95, -55, 2, 0);
  o.svend = mk({ ...d, eq: [{ t: 'plate', p: off(d.A.w, [1.5, 0]), r: 5 }], mus: ['pec'] });

  // Poulie basse vers le haut (haut des pectoraux) / poulie haute vers le bas (bas des pectoraux).
  d = arms(STAGGER, 125, 125, -12, -14);
  o['cable-fly-low'] = mk({ ...d, eq: [{ t: 'post', a: [6, 10], b: [6, 87] }, { t: 'cableh', a: [8, 84], b: d.A.w }], mus: ['pec', 'delt'] });
  d = arms(STAGGER, -150, -158, 42, 48);
  o['cable-fly-high'] = mk({ ...d, eq: [{ t: 'post', a: [6, 10], b: [6, 87] }, { t: 'cableh', a: [8, 12], b: d.A.w }], mus: ['pec'] });

  d = arms(INC, -88, -90, 200, -40);
  o['smith-incline'] = mk({ ...d, eq: [rails(62), { t: 'bench', a: [38, 70], b: [70, 42] }, { t: 'plate', p: off(d.A.w, [0, -2]), r: 8 }], mus: ['pec', 'delt'] });

  // Pompes lestées : disque posé sur le haut du dos.
  o['pushup-weighted'] = v('pushup', { eq: [{ t: 'plate', p: [66, 62], r: 5 }], B: { ...BASE.pushup.B, shift: { 0: [1, 11] } }, mus: ['pec', 'triceps', 'abs'] });
  // Dips assistés : genoux posés sur le coussin qui aide à remonter.
  o['dips-assisted'] = v('dips', {
    A: { ...BASE.dips.A, k: [55, 70], f: [64, 78] }, B: { ...BASE.dips.B, k: [55, 81], f: [64, 89] },
    eq: [...(BASE.dips.eq || []), { t: 'pad', a: [50, 75], b: [64, 75], w: 1.6, behind: true }, { t: 'post', a: [66, 76], b: [66, 87] }],
    mus: ['pec', 'triceps'],
  });
  (o['dips-assisted'].B as any).shift = { 2: [0, 11] };
  return o;
}
export const PECS = build();
