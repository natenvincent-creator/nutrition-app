import { Anim, Eq, Frame, Muscle, P } from './engine';

/**
 * Une animation par exercice. BASE = les 29 mouvements types (repris de l'ancien Figure.tsx) ;
 * ANIMS = un geste propre à chaque exercice de la bibliothèque (position, matériel, trajectoire,
 * muscle principal). Les exercices créés par Olos utilisent BASE.
 */
export const BASE: Record<string, Anim> = {
  bench: { A: {hd: [80,57],n: [71,60],h: [43,61],k: [29,58],f: [26,88],e: [70,47],w: [71,35]}, B: {e: [58,57],w: [67,50]}, eq: [{t: 'bench',a: [22,65],b: [80,65]},{t: 'plate',p: [71,32]}], mus: ['pec','triceps','delt'] , peak: 'A' },
  incline: { A: {hd: [69,39],n: [63,46],h: [41,64],k: [27,62],f: [25,88],e: [64,34],w: [65,22]}, B: {e: [52,52],w: [56,41]}, eq: [{t: 'bench',a: [38,70],b: [70,42]},{t: 'db',p: [65,21]}], mus: ['pec','delt'] },
  dips: { A: {hd: [52,22],n: [50,31],h: [49,58],k: [51,73],f: [43,82],e: [42,41],w: [49,50]}, B: {hd: [56,37],n: [54,46],h: [52,72],k: [50,84],f: [38,86],e: [42,43]}, eq: [{t: 'bar',a: [30,50],b: [72,50]},{t: 'bar',a: [64,50],b: [64,88]}], mus: ['pec','triceps'] },
  fly: { A: {hd: [80,57],n: [71,60],h: [43,61],k: [29,58],f: [26,88],e: [78,49],w: [82,39],e2: [64,49],w2: [60,39]}, B: {e: [72,56],w: [76,49],e2: [58,56],w2: [56,49]}, eq: [{t: 'bench',a: [22,65],b: [80,65]},{t: 'db',p: [82,38]},{t: 'db',p: [60,38]}], mus: ['pec'] },
  pushup: { A: {hd: [70.1,52.4],n: [63.6,58],h: [41.7,70.1],k: [26.9,78.4],f: [12,86.6],e: [60.5,72.5],w: [61.4,85.7]}, B: {hd: [78.5,75.4],n: [70.4,78.4],h: [45.7,81.9],k: [28.8,84.2],e: [56,81]}, eq: [], mus: ['pec','triceps','delt'], peak: 'A' },
  deadlift: { A: {hd: [64,33],n: [57,39],h: [38,52],k: [49,68],f: [45,88],e: [57,54],w: [57,69]}, B: {hd: [52,18],n: [50,26],h: [47,52],k: [49,69],f: [45,88],e: [50,41],w: [50,53]}, eq: [{t: 'plate',p: [57,72],r: 11}], mus: ['glutes','ischios','lombaires'] },
  pullup: { A: {hd: [52,26],n: [50,33],h: [50,59],k: [53,73],f: [46,83],e: [39,24],w: [47,13]}, B: {hd: [52,33],n: [50,40],e: [48,27],h: [50,66],k: [53,80],f: [46,88]}, eq: [{t: 'bar',a: [26,13],b: [74,13]}], mus: ['lats','biceps'] },
  row: { A: {hd: [71,33],n: [64,38],h: [40,47],k: [49,66],f: [45,88],e: [49,47],w: [57,57]}, B: {e: [63,52],w: [62,66]}, eq: [{t: 'plate',p: [58,60],r: 9}], mus: ['lats','traps','biceps'] , peak: 'B' },
  latpull: { A: {hd: [44,36],n: [46,45],h: [47,67],k: [65,66],f: [65,87],e: [39.4,58.9],w: [55.5,43.5]}, B: {e: [51.8,35],w: [55.5,20.5]}, eq: [{t: 'cable',a: [56,4],b: [55.5,43.5]},{t: 'bar',a: [52.5,43.5],b: [58.5,43.5],hold: 'w'},{t: 'bar',a: [38,69],b: [58,69]},{t: 'bar',a: [66,61],b: [72,61]}], mus: ['lats','biceps'], peak: 'A', ik: ['w'], vertical: true },
  cablerow: { A: {hd: [44,39],n: [42,47],h: [36,72],k: [56,63],f: [72,72],e: [33,58],w: [50,60]}, B: {hd: [47,40],n: [45,48],e: [55,56],w: [67,60]}, eq: [{t: 'cable',a: [88,70],b: [50,60]},{t: 'bar',a: [74,62],b: [74,80]},{t: 'bar',a: [26,76],b: [50,76]}], mus: ['lats','biceps'] },
  ohp: { A: {hd: [51,22],n: [50,31],h: [50,56],k: [51,72],f: [50,88],e: [57,20],w: [52,9]}, B: {e: [59,40],w: [54,28]}, eq: [{t: 'plate',p: [52,8],r: 7}], mus: ['delt','triceps'] },
  lateral: { A: {face: true,hd: [50,20],n: [50,29],s: [42,31],s2: [58,31],h: [50,56],k: [45,72],f: [43,88],k2: [55,72],f2: [57,88],e: [32,32],w: [21,34],e2: [68,32],w2: [79,34]}, B: {e: [38,43],w: [37,55],e2: [62,43],w2: [63,55]}, eq: [{t: 'db',p: [20,34]},{t: 'db',p: [80,34]}], mus: ['delt'] },
  facepull: { A: {hd: [51,23],n: [50,31],h: [49,56],k: [50,72],f: [48,88],e: [42,28],w: [57,24]}, B: {e: [58,32],w: [70,29]}, eq: [{t: 'cable',a: [90,28],b: [57,24]}], mus: ['delt','traps'] },
  shrug: { A: {face: true,hd: [50,19],n: [50,27],s: [42,29],s2: [58,29],h: [50,56],k: [45,72],f: [43,88],k2: [55,72],f2: [57,88],e: [39,44],w: [38,59],e2: [61,44],w2: [62,59]}, B: {hd: [50,22],n: [50,30],s: [42,32],s2: [58,32],e: [39,47],w: [38,62],e2: [61,47],w2: [62,62]}, eq: [{t: 'db',p: [38,60]},{t: 'db',p: [62,60]}], mus: ['traps'] },
  curl: { A: {hd: [51,22],n: [50,31],h: [50,56],k: [51,72],f: [50,88],e: [51,47],w: [63,38]}, B: {w: [53,60]}, eq: [{t: 'db',p: [64,37]}], mus: ['biceps','forearm'] , peak: 'A' },
  triext: { A: {hd: [55,24],n: [52,32],h: [48,56],k: [49,72],f: [47,88],e: [53,47],w: [61,58]}, B: {w: [62,38]}, eq: [{t: 'cable',a: [66,4],b: [61,58]}], mus: ['triceps'] },
  skull: { A: {hd: [80,57],n: [71,60],h: [43,61],k: [29,58],f: [26,88],e: [67,42],w: [79,47]}, B: {w: [68,30]}, eq: [{t: 'bench',a: [22,65],b: [80,65]},{t: 'plate',p: [80,46],r: 6}], mus: ['triceps'] },
  overhead: { A: {hd: [51,23],n: [50,31],h: [50,56],k: [51,72],f: [50,88],e: [54,12],w: [44,22]}, B: {e: [53,14],w: [55,3]}, eq: [{t: 'db',p: [43,23]}], mus: ['triceps'] },
  squat: { A: {hd: [58.5,45.5],n: [54,52.8],h: [38,72],k: [55,72],f: [51,88],e: [40.7,61.5],w: [51.8,50.6]}, B: {hd: [51,21.5],n: [50,30],h: [50,55],k: [52,71.5],f: [51,88],e: [43.3,44.2],w: [46.7,29.8]}, eq: [{t: 'plate',p: [52.7,49.7],r: 7,back: true}], mus: ['quads','glutes'] },
  legpress: { A: {hd: [19,47],n: [24,55],h: [36,74],k: [50,55],f: [64,64],e: [31,67],w: [39,74]}, B: {k: [55,60],f: [69,51],shift: {1: [5,-13]}}, eq: [{t: 'bar',a: [16,50],b: [34,79]},{t: 'bar',a: [60,52],b: [70,77]}], mus: ['quads','glutes'] },
  lunge: { A: {hd: [49,27],n: [48,35],h: [47,61],k: [64,70],f: [64,88],k2: [40,84],f2: [27,87],e: [48,48],w: [49,61]}, B: {hd: [49,21],n: [48,29],h: [47,55],k: [53,72],f: [56,88],k2: [43,72],f2: [36,88],e: [48,42],w: [49,55]}, eq: [{t: 'db',p: [49,62]}], mus: ['quads','glutes'] },
  legext: { A: {hd: [38,28],n: [38,36],h: [40,63],k: [57,62],f: [75,55],e: [43,50],w: [46,62]}, B: {f: [58,80]}, eq: [{t: 'bar',a: [33,66],b: [58,66]},{t: 'bar',a: [33,66],b: [30,34]},{t: 'wheel',p: [76,58]}], mus: ['quads'] },
  legcurl: { A: {hd: [19,52],n: [27,56],h: [53,57],k: [72,56],f: [77,41],e: [22,63],w: [14,62]}, B: {f: [90,56]}, eq: [{t: 'bench',a: [14,61],b: [76,61]},{t: 'wheel',p: [79,43]}], mus: ['ischios'] },
  calf: { A: {hd: [51,19],n: [50,27],h: [50,52],k: [51,68],f: [53,82],e: [51,42],w: [52,55]}, B: {hd: [51,24],n: [50,32],h: [50,57],k: [51,72],f: [52,86],e: [51,47],w: [52,60]}, eq: [{t: 'bar',a: [40,85],b: [64,85]},{t: 'db',p: [52,56]}], mus: ['calves'] },
  hipthrust: { A: {hd: [25,50],n: [32,56],h: [54,53],k: [70,55],f: [72,88],e: [43,50],w: [53,47]}, B: {h: [48,73],k: [66,66],e: [40,63],w: [47,65],shift: {}}, eq: [{t: 'bench',a: [12,62],b: [34,62]},{t: 'plate',p: [54,46],r: 8}], mus: ['glutes','ischios'] },
  crunch: { A: {hd: [27,66],n: [33,72],h: [45,84],k: [57,70],f: [69,86],e: [37,64],w: [30,61]}, B: {hd: [19,80],n: [28,82],e: [29,74],w: [22,72]}, eq: [], mus: ['abs'] },
  plank: { A: {hd: [79,66],n: [70,70],h: [45,74],k: [30,79],f: [14,86],e: [70,86],w: [81,86]}, B: {hd: [79,65],h: [45,72]}, eq: [], mus: ['abs'] },
  legraise: { A: {hd: [54,22],n: [50,28],h: [50,52],k: [65,51],f: [79,52],e: [50,18],w: [50,12]}, B: {k: [51,66],f: [53,80]}, eq: [{t: 'bar',a: [30,12],b: [70,12]}], mus: ['abs'] },
  abwheel: { A: {hd: [71,61],n: [63,66],h: [38,72],k: [24,86],f: [11,86],e: [72,74],w: [80,81]}, B: {hd: [53,61],n: [46,66],h: [38,68],e: [52,74],w: [56,82]}, eq: [{t: 'wheel',p: [80,82]}], mus: ['abs','lats'] },
} as any;

// ─── Outils de construction ───
const r1 = (v: number) => Math.round(v * 10) / 10;
const pol = (p: P, deg: number, L: number): P => [r1(p[0] + L * Math.cos(deg * Math.PI / 180)), r1(p[1] + L * Math.sin(deg * Math.PI / 180))];
const mid = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const off = (p: P, d: P): P => [r1(p[0] + d[0]), r1(p[1] + d[1])];
const L1 = 13.5, L2 = 15, LT = 17, LS = 17;
type Body = Omit<Frame, 'e' | 'w'> & { torso?: 1 | -1; face?: boolean };
/** Épaule (profil) d'un corps. */
const shoulder = (b: { n: P; h: P }) => mid(b.n, b.h, 0.1);
/** Bras : angle du bras et de l'avant-bras en A puis en B (degrés, 0 = droite, 90 = bas). */
function arms(body: Body, ua: number, fa: number, ua2 = ua, fa2 = fa, bodyB?: Partial<Body>) {
  const S = shoulder(body), SB = bodyB?.n || bodyB?.h ? shoulder({ n: bodyB.n ?? body.n, h: bodyB.h ?? body.h }) : S;
  const eA = pol(S, ua, L1), eB = pol(SB, ua2, L1);
  return { A: { ...body, e: eA, w: pol(eA, fa, L2) } as Frame & { torso?: 1 | -1 }, B: { ...(bodyB || {}), e: eB, w: pol(eB, fa2, L2) } as Partial<Frame> };
}
/** Jambe depuis la hanche : angle cuisse puis tibia. */
const leg = (h: P, th: number, sh: number) => { const k = pol(h, th, LT); return { k, f: pol(k, sh, LS) }; };
const mk = (o: { A: any; B?: any; eq?: Eq[]; mus: Muscle[] }): Anim => o as Anim;
const v = (base: string, o: Partial<{ A: any; B: any; eq: Eq[]; mus: Muscle[] }>): Anim => {
  const b = BASE[base];
  return { A: { ...b.A, ...(o.A || {}) }, B: { ...(b.B || {}), ...(o.B || {}) }, eq: o.eq ?? b.eq, mus: o.mus ?? b.mus } as Anim;
};
const STAND: Body = { hd: [51, 22], n: [50, 31], h: [50, 56], k: [51, 72], f: [50, 88] };
/** Décale tout un corps (et ses points optionnels). */
const shift = <T extends Record<string, any>>(b: T, dx: number, dy = 0): T => { const o: any = { ...b }; for (const k of Object.keys(o)) if (Array.isArray(o[k]) && o[k].length === 2 && typeof o[k][0] === 'number') o[k] = [o[k][0] + dx, o[k][1] + dy]; return o; };
/** Allongé sur un banc plat (tête à droite). */
const LIE: Body = { hd: [80, 57], n: [71, 60], h: [43, 61], k: [29, 58], f: [26, 88] };
/** Assis sur un siège de machine, dos droit. */
const SEAT: Body = { hd: [44, 32], n: [42, 41], h: [40, 66], k: [56, 66], f: [58, 88] };
/** Debout, pieds décalés (fente légère). */
const STAGGER: Body = { hd: [51, 22], n: [50, 31], h: [49, 56], k: [53, 72], f: [52, 88], k2: [44, 72], f2: [40, 88] };
export { pol, mid, off, arms, leg, mk, v, STAND, shoulder, shift, LIE, SEAT, STAGGER };
export type { Body };
