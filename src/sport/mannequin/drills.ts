import { Anim, Eq, Frame, Muscle, P } from './engine';
import { BASE } from './base';

/**
 * Mouvements guidés sans matériel : échauffement, étirements, respiration.
 * Même repère que les exercices (0-100, sol à y = 88, profil tourné vers la droite) ; angles en degrés : 0 = droite, 90 = bas.
 */
const r1 = (v: number) => Math.round(v * 10) / 10;
const pol = (p: P, deg: number, L: number): P => [r1(p[0] + L * Math.cos((deg * Math.PI) / 180)), r1(p[1] + L * Math.sin((deg * Math.PI) / 180))];
interface Pose { h: P; torso: number; head?: number; leg: [number, number]; leg2?: [number, number]; arm: [number, number]; arm2?: [number, number] }
/** Corps de profil construit depuis la hanche. */
function body(o: Pose): Frame {
  const n = pol(o.h, o.torso, 25), hd = pol(n, o.head ?? o.torso + 8, 8.6);
  const s: P = [n[0] + (o.h[0] - n[0]) * 0.1, n[1] + (o.h[1] - n[1]) * 0.1];
  const e = pol(s, o.arm[0], 13.5), k = pol(o.h, o.leg[0], 16.5);
  const f: Frame = { h: o.h, n, hd, e, w: pol(e, o.arm[1], 14.5), k, f: pol(k, o.leg[1], 16.5) };
  if (o.leg2) { f.k2 = pol(o.h, o.leg2[0], 16.5); f.f2 = pol(f.k2, o.leg2[1], 16.5); }
  if (o.arm2) { f.e2 = pol(s, o.arm2[0], 13.5); f.w2 = pol(f.e2, o.arm2[1], 14.5); }
  return f;
}
const two = (a: Pose, b: Partial<Pose>, mus: Muscle[], eq: Eq[] = []): Anim => ({ A: body(a), B: body({ ...a, ...b }), eq, mus });
const FACE = { face: true, hd: [50, 20] as P, n: [50, 28] as P, s: [42, 30] as P, s2: [58, 30] as P, h: [50, 56] as P, k: [46, 72] as P, f: [45, 88] as P, k2: [54, 72] as P, f2: [55, 88] as P };
const bare = (k: string, B?: any): Anim => ({ ...BASE[k], B: B ?? BASE[k].B, eq: [] });

const STAND: Pose = { h: [50, 55], torso: -90, leg: [90, 90], leg2: [92, 92], arm: [95, 80] };
const FOURS: Pose = { h: [36, 69.5], torso: -13, head: -18, leg: [90, 178], arm: [100, 64] };

export const DRILLS: Record<string, Anim> = {
  // ── Échauffement ──
  genoux: two({ ...STAND, leg: [-8, 88], leg2: [90, 90], arm: [125, 60], arm2: [60, -35] }, { leg: [90, 90], leg2: [-8, 88], arm: [60, -35], arm2: [125, 60] }, ['quads', 'glutes', 'abs']),
  jacks: { A: { ...FACE, e: [37, 43], w: [36, 56], e2: [63, 43], w2: [64, 56] } as any, B: { k: [40, 71], f: [33, 87], k2: [60, 71], f2: [67, 87], e: [34, 19], w: [42, 7], e2: [66, 19], w2: [58, 7] }, mus: ['delt', 'calves'] },
  bras: { A: { ...FACE, e: [38, 43], w: [35, 57], e2: [62, 43], w2: [65, 57] } as any, B: { e: [36, 18], w: [39, 4], e2: [64, 18], w2: [61, 4] }, mus: ['delt', 'traps'] },
  bascule: two({ ...STAND, h: [48, 55], arm: [130, 40] }, { h: [38, 55], torso: -12, head: -8, leg: [72, 100], leg2: [74, 102], arm: [150, 80] }, ['ischios', 'glutes', 'lombaires']),
  squatlibre: bare('squat', { ...BASE.squat.B }),
  fentes: bare('lunge'),
  chat: two({ ...FOURS, head: -40 }, { h: [37, 67], torso: -8, head: 52, arm: [96, 78] }, ['lombaires', 'abs']),
  ouverture: two({ ...FOURS, arm2: [100, 64] }, { head: -50, arm2: [-88, -92] }, ['lats', 'traps', 'obliques']),
  superman: two({ h: [44, 83], torso: 0, head: -5, leg: [180, 180], arm: [4, 2] }, { torso: -14, head: -22, leg: [190, 194], arm: [-16, -14] }, ['lombaires', 'glutes', 'traps']),
  chien: { A: { hd: [80, 60], n: [71, 64], h: [45, 71], k: [30, 78], f: [15, 86], e: [72, 76], w: [73, 87] }, B: { hd: [62, 70], n: [58, 62], h: [42, 43], k: [29, 64], f: [18, 86], e: [66, 74], w: [73, 87] }, eq: [], mus: ['delt', 'ischios', 'calves'] },
  pompes: bare('pushup'),
  pont: { A: { hd: [16, 83], n: [25, 84], h: [48, 83], k: [60, 71], f: [64, 87], e: [35, 86], w: [48, 87] }, B: { h: [47, 70], k: [61, 67] }, eq: [], mus: ['glutes', 'ischios'] },
  gainage: BASE.plank,
  flexions: bare('curl'),
  pointes: bare('calf', { ...BASE.calf.B }),
  // ── Étirements ── (A = position installée, B = on respire et on gagne un peu)
  'et-pecs': two({ ...STAND, h: [56, 55], leg: [80, 92], leg2: [105, 100], arm: [184, 184] }, { h: [60, 55], leg: [72, 98], leg2: [112, 106], arm: [190, 188] }, ['pec', 'delt'], [{ t: 'post', a: [27, 12], b: [27, 88] }]),
  'et-delts': { A: { ...FACE, e: [53, 37], w: [66, 34], e2: [65, 43], w2: [55, 38] } as any, B: { e: [55, 35], w: [69, 32], e2: [66, 41], w2: [57, 35] }, mus: ['delt'] },
  'et-triceps': { A: { ...FACE, e: [43, 16], w: [50, 28], e2: [62, 17], w2: [47, 14] } as any, B: { e: [47, 15], w: [53, 29], e2: [64, 18], w2: [51, 13] }, mus: ['triceps'] },
  'et-lats': two({ ...STAND, h: [32, 57], torso: -14, head: -6, leg: [84, 94], leg2: [86, 96], arm: [-10, -8] }, { h: [28, 58], torso: -4, head: 6, leg: [76, 100], leg2: [78, 102], arm: [-14, -12] }, ['lats'], [{ t: 'bar', a: [84, 44], b: [84, 88] }, { t: 'bar', a: [78, 44], b: [92, 44] }]),
  'et-biceps': two({ ...STAND, h: [56, 55], leg: [80, 92], leg2: [105, 100], arm: [160, 160] }, { h: [60, 55], leg: [72, 98], leg2: [112, 106], arm: [168, 166] }, ['biceps', 'forearm'], [{ t: 'post', a: [27, 12], b: [27, 88] }]),
  'et-traps': { A: { ...FACE, e: [38, 43], w: [37, 57], e2: [66, 20], w2: [56, 13] } as any, B: { hd: [56, 22], e2: [70, 24], w2: [60, 15] }, mus: ['traps'] },
  'et-quads': two({ ...STAND, leg: [96, 205], leg2: [90, 90], arm: [128, 100] }, { leg: [102, 222], arm: [132, 112] }, ['quads']),
  'et-ischios': two({ ...STAND, h: [42, 57], torso: -62, leg: [50, 50], leg2: [96, 82], arm: [70, 48] }, { h: [38, 58], torso: -34, head: -28, leg: [48, 48], leg2: [92, 88], arm: [62, 44] }, ['ischios']),
  'et-glutes': { A: { hd: [16, 82], n: [25, 83], h: [48, 82], k: [55, 67], f: [70, 72], k2: [58, 69], f2: [45, 60], e: [36, 76], w: [50, 70] }, B: { k: [48, 65], f: [62, 62], k2: [52, 68], f2: [38, 58], e: [34, 74], w: [45, 66] }, eq: [], mus: ['glutes'] },
  'et-mollets': two({ ...STAND, h: [44, 57], torso: -66, leg: [40, 104], leg2: [122, 122], arm: [-12, -20] }, { h: [48, 58], leg: [30, 108], leg2: [126, 128], arm: [10, -45] }, ['calves'], [{ t: 'post', a: [82, 12], b: [82, 88] }]),
  'et-lombaires': { A: { hd: [20, 82], n: [29, 83], h: [52, 81], k: [55, 65], f: [70, 70], e: [40, 74], w: [53, 67] }, B: { h: [51, 79], k: [45, 65], f: [60, 60], e: [36, 72], w: [47, 63] }, eq: [], mus: ['lombaires', 'glutes'] },
  'et-abdos': { A: { hd: [68, 71], n: [62, 77], h: [40, 84], k: [25, 86], f: [10, 87], e: [55, 86], w: [69, 87] }, B: { hd: [62, 54], n: [58, 62], h: [40, 83], e: [62, 74], w: [66, 87] }, eq: [], mus: ['abs'] },
  respiration: { A: { hd: [16, 83], n: [25, 84], h: [48, 83], k: [58, 69], f: [64, 87], e: [34, 87], w: [43, 79] }, B: { e: [34, 86.5], w: [43, 77.5] }, eq: [], mus: ['abs'] },
};
