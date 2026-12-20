import { Pose } from '../data/liftInfo';

type P = [number, number];
/** Seconde image de chaque mouvement (l'autre bout de l'amplitude) : les articulations indiquées bougent, le reste suit la posture de base. */
export interface PoseB {
  hd?: P; n?: P; h?: P; e?: P; w?: P; k?: P; f?: P; e2?: P; w2?: P; k2?: P; f2?: P; s?: P; s2?: P;
  /** décalage du matériel fixe (index dans eq) qui accompagne le mouvement, ex. plateau de la presse */
  shift?: Record<number, P>;
}

export const POSE_B: Record<Pose, PoseB> = {
  bench: { e: [58, 57], w: [67, 50] },
  incline: { e: [52, 52], w: [56, 41] },
  dips: { hd: [56, 37], n: [54, 46], h: [52, 72], k: [50, 84], f: [38, 86], e: [42, 43] },
  fly: { e: [72, 56], w: [76, 49], e2: [58, 56], w2: [56, 49] },
  pushup: { hd: [80, 74], n: [71, 77], h: [44, 80], k: [29, 83], f: [13, 87], e: [62, 82] },
  deadlift: { hd: [52, 18], n: [50, 26], h: [47, 52], k: [49, 69], f: [45, 88], e: [50, 41], w: [50, 53] },
  pullup: { hd: [52, 33], n: [50, 40], e: [48, 27], h: [50, 66], k: [53, 80], f: [46, 88] },
  row: { e: [63, 52], w: [62, 66] },
  latpull: { e: [47, 32], w: [46, 19] },
  cablerow: { hd: [47, 40], n: [45, 48], e: [55, 56], w: [67, 60] },
  ohp: { e: [59, 40], w: [54, 28] },
  lateral: { e: [38, 43], w: [37, 55], e2: [62, 43], w2: [63, 55] },
  facepull: { e: [58, 32], w: [70, 29] },
  shrug: { hd: [50, 22], n: [50, 30], s: [42, 32], s2: [58, 32], e: [39, 47], w: [38, 62], e2: [61, 47], w2: [62, 62] },
  curl: { w: [53, 60] },
  triext: { w: [62, 38] },
  skull: { w: [68, 30] },
  overhead: { e: [53, 14], w: [55, 3] },
  squat: { hd: [51, 21], n: [48, 30], h: [45, 56], k: [52, 72], f: [51, 88], e: [40, 37], w: [48, 29] },
  legpress: { k: [55, 60], f: [69, 51], shift: { 1: [5, -13] } },
  lunge: { hd: [49, 21], n: [48, 29], h: [47, 55], k: [53, 72], f: [56, 88], k2: [43, 72], f2: [36, 88], e: [48, 42], w: [49, 55] },
  legext: { f: [58, 80] },
  legcurl: { f: [90, 56] },
  calf: { hd: [51, 24], n: [50, 32], h: [50, 57], k: [51, 72], f: [52, 86], e: [51, 47], w: [52, 60] },
  hipthrust: { h: [48, 73], k: [66, 66], e: [40, 63], w: [47, 65], shift: {} },
  crunch: { hd: [19, 80], n: [28, 82], e: [29, 74], w: [22, 72] },
  plank: { hd: [79, 65], h: [45, 72] },
  legraise: { k: [51, 66], f: [53, 80] },
  abwheel: { hd: [53, 61], n: [46, 66], h: [38, 68], e: [52, 74], w: [56, 82] },
};
