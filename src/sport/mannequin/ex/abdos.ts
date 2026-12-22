import { Anim } from '../engine';
import { BASE, mk } from '../base';

const HANG = { hd: [54, 22], n: [50, 28], h: [50, 52], e: [50, 18], w: [50, 12] };
const BAR = { t: 'bar' as const, a: [30, 12] as [number, number], b: [70, 12] as [number, number] };

function build() {
  const o: Record<string, Anim> = {};
  o.crunch = BASE.crunch;
  o.plank = BASE.plank;
  o['leg-raise'] = BASE.legraise;
  o['ab-wheel'] = BASE.abwheel;

  // Rotations russes : assis en V, les mains passent d'une hanche à l'autre.
  o.russian = mk({ A: { hd: [27, 56], n: [32, 64], h: [46, 83], k: [59, 68], f: [71, 73], e: [37, 75], w: [45, 76] }, B: { e: [44, 72], w: [56, 70] }, eq: [{ t: 'plate', p: [45, 75], r: 4.5 }], mus: ['obliques', 'abs'] });
  // Crunch poulie : à genoux, corde derrière la tête, on s'enroule vers le sol.
  o['cable-crunch'] = mk({
    A: { hd: [57, 36], n: [52, 43], h: [44, 64], k: [44, 86], f: [28, 86], e: [58, 48], w: [58, 38] },
    B: { hd: [65, 66], n: [61, 58], e: [62, 70], w: [66, 61] },
    eq: [{ t: 'post', a: [64, 2], b: [64, 20] }, { t: 'rope', a: [62, 4], b: [58, 38] }], mus: ['abs'],
  });
  // Gainage latéral : sur un avant-bras, main libre sur la hanche, les hanches descendent puis remontent.
  o['side-plank'] = mk({
    A: { hd: [79, 61], n: [70, 65], h: [45, 73], k: [30, 79], f: [14, 86], e: [70, 86], w: [80, 86], e2: [60, 60], w2: [50, 67] },
    B: { h: [45, 79], k: [30, 83], e2: [60, 63], w2: [50, 72] }, mus: ['obliques', 'abs'],
  });
  // Mountain climbers : genoux ramenés à la poitrine en alternance.
  o.mountain = mk({
    A: { hd: [79, 60], n: [70, 64], h: [45, 66], k: [57, 74], f: [45, 84], k2: [30, 75], f2: [14, 86], e: [70, 76], w: [70, 87] },
    B: { k: [30, 75], f: [14, 86], k2: [57, 74], f2: [45, 84] }, mus: ['abs', 'quads'],
  });
  // Crunch inversé : allongé, on enroule le bassin vers la poitrine.
  o['crunch-rev'] = mk({ A: { hd: [82, 84], n: [74, 84], h: [48, 85], k: [52, 68], f: [64, 66], e: [62, 86], w: [52, 86] }, B: { h: [50, 79], k: [64, 64], f: [56, 56] }, mus: ['abs'] });
  // Crunch décliné : pieds calés, on remonte le buste depuis le banc.
  o['crunch-decl'] = mk({
    A: { hd: [71, 74], n: [63, 71], h: [40, 62], k: [30, 50], f: [20, 57], e: [70, 63], w: [74, 68] },
    B: { hd: [54, 38], n: [51, 46], e: [58, 42], w: [59, 34] },
    eq: [{ t: 'bench', a: [22, 57], b: [76, 77] }, { t: 'pad', a: [16, 54], b: [22, 54], w: 1.4 }], mus: ['abs'],
  });
  // Relevé de genoux suspendu / toes to bar / relevé de jambes chaise romaine.
  o['knee-raise'] = mk({ A: { ...HANG, k: [64, 46], f: [63, 63] }, B: { k: [51, 66], f: [53, 80] }, eq: [BAR], mus: ['abs'] });
  o['toes-bar'] = mk({ A: { ...HANG, hd: [56, 23], h: [49, 50], k: [62, 34], f: [56, 15] }, B: { k: [51, 66], f: [53, 80], h: [50, 52] }, eq: [BAR], mus: ['abs'] });
  o['roman-raise'] = mk({
    A: { hd: [50, 26], n: [48, 34], h: [47, 58], k: [64, 57], f: [80, 57], e: [50, 44], w: [63, 43] }, B: { k: [50, 73], f: [52, 87] },
    eq: [{ t: 'pad', a: [43, 32], b: [43, 60], w: 2, behind: true }, { t: 'bar', a: [46, 46], b: [66, 46] }, { t: 'post', a: [40, 20], b: [40, 87] }], mus: ['abs'],
  });
  // Planche dynamique : des avant-bras aux mains, et retour.
  o['plank-dyn'] = mk({ A: BASE.plank.A, B: { hd: [79, 59], n: [70, 63], h: [45, 70], e: [70, 75], w: [70, 87] }, mus: ['abs', 'delt'] });
  // Dead bug : bras et jambe opposés s'allongent.
  o['dead-bug'] = mk({
    A: { hd: [80, 84], n: [72, 84], h: [44, 85], k: [44, 68], f: [32, 68], k2: [46, 68], f2: [34, 68], e: [72, 72], w: [72, 58] },
    B: { k: [28, 80], f: [12, 82], e: [82, 77], w: [93, 72] }, mus: ['abs'],
  });
  // Crunch bicyclette : coude vers le genou opposé, jambes qui pédalent.
  o.bicycle = mk({
    A: { hd: [26, 70], n: [32, 75], h: [45, 84], k: [52, 68], f: [62, 74], k2: [61, 80], f2: [76, 81], e: [38, 66], w: [29, 66] },
    B: { k: [61, 80], f: [76, 81], k2: [52, 68], f2: [62, 74], hd: [28, 72] }, mus: ['obliques', 'abs'],
  });
  // Hollow : corps en banane, bras tendus derrière la tête.
  o.hollow = mk({ A: { hd: [36, 78], n: [42, 81], h: [58, 86], k: [72, 80], f: [86, 75], e: [30, 76], w: [17, 73] }, B: { hd: [36, 81], n: [42, 83], k: [72, 82], f: [87, 79], e: [30, 79], w: [17, 77] }, mus: ['abs'] });
  // Pallof press : on pousse les mains devant soi sans laisser le câble faire tourner le buste.
  o.pallof = mk({
    A: { hd: [51, 22], n: [50, 31], h: [50, 56], k: [53, 72], f: [52, 88], k2: [46, 72], f2: [44, 88], e: [63, 33], w: [78, 33] }, B: { e: [53, 46], w: [57, 33] },
    eq: [{ t: 'post', a: [32, 10], b: [32, 87] }, { t: 'cableh', a: [34, 38], b: [78, 33] }], mus: ['obliques', 'abs'],
  });
  // Bûcheron : du haut vers le bas, en diagonale.
  o.woodchop = mk({
    A: { hd: [49, 22], n: [49, 31], h: [49, 56], k: [53, 72], f: [52, 88], k2: [44, 72], f2: [40, 88], e: [38, 22], w: [26, 13] }, B: { hd: [53, 24], n: [52, 33], e: [58, 44], w: [66, 56] },
    eq: [{ t: 'post', a: [8, 8], b: [8, 87] }, { t: 'cableh', a: [10, 10], b: [26, 13] }], mus: ['obliques', 'abs'],
  });
  // Crunch machine : assis, on enroule le buste vers l'avant.
  o['crunch-machine'] = mk({
    A: { hd: [44, 32], n: [42, 41], h: [40, 66], k: [56, 66], f: [58, 88], e: [52, 40], w: [49, 30] }, B: { hd: [58, 46], n: [52, 52], e: [62, 54], w: [62, 44] },
    eq: [{ t: 'bench', a: [30, 69], b: [50, 69] }, { t: 'lever', a: [36, 14], b: [49, 30] }], mus: ['abs'],
  });
  // Rotation du buste machine (face) : les épaules tournent, le bassin reste fixe.
  o['torso-rot'] = mk({
    A: { face: true, hd: [50, 28], n: [50, 37], s: [42, 39], s2: [58, 39], h: [50, 64], k: [44, 74], f: [44, 88], k2: [56, 74], f2: [56, 88], e: [40, 50], w: [46, 46], e2: [60, 50], w2: [54, 46] },
    B: { hd: [55, 28], n: [54, 37], s: [48, 39], s2: [58, 39], e: [50, 50], w: [56, 46], e2: [64, 49], w2: [60, 45] },
    eq: [{ t: 'bar', a: [38, 66], b: [62, 66] }], mus: ['obliques'],
  });
  // V-up : mains et pieds se rejoignent au-dessus du bassin.
  o['v-up'] = mk({
    A: { hd: [34, 56], n: [38, 64], h: [50, 84], k: [60, 66], f: [68, 50], e: [48, 58], w: [60, 50] },
    B: { hd: [22, 83], n: [30, 84], h: [50, 85], k: [66, 85], f: [82, 85], e: [20, 84], w: [8, 84] }, mus: ['abs'],
  });
  return o;
}
export const ABDOS = build();
