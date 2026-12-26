/**
 * Olos au repos : jamais figé, jamais agité. Tout se calcule à partir d'une seule horloge `t` (en secondes),
 * donc rien ne peut se dérégler après une pause, et un seul nombre change à chaque image.
 */
const hash = (n: number) => { 'worklet'; const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const smooth = (q: number) => { 'worklet'; const k = Math.max(0, Math.min(1, q)); return k * k * (3 - 2 * k); };

/** Cycle de 0 à 1 en `s` secondes. */
export const cycle = (t: number, s: number) => { 'worklet'; const q = t / s; return q - Math.floor(q); };
/** Va-et-vient doux de 0 à 1 : `s` secondes pour un aller. */
export const wave = (t: number, s: number) => { 'worklet'; return 0.5 - 0.5 * Math.cos((t / s) * Math.PI); };

const SLOT = 2.7;
const aim = (n: number): [number, number] => { 'worklet'; const h = hash(n); if (h < 0.42) return [0, 0]; const a = hash(n + 500); return [(a < 0.5 ? -1 : 1) * (2 + 2.4 * hash(n + 900)), -2.2 + 3.6 * hash(n + 1300)]; };
/** Où il regarde : il revient souvent vers toi, sinon il jette un œil ailleurs. Déplacement bref, puis il fixe. */
export const gaze = (t: number): [number, number] => { 'worklet'; const n = Math.floor(t / SLOT), k = smooth((t - n * SLOT) / 0.24), a = aim(n - 1), b = aim(n); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };

/** Ouverture des yeux (1 = ouverts) : un clignement à intervalle irrégulier, parfois deux de suite. */
export const lids = (t: number) => {
  'worklet';
  const S = 3.4, n = Math.floor(t / S), at = 0.4 + 2.2 * hash(n + 70), u = t - n * S - at, one = (v: number) => (v > 0 && v < 0.2 ? Math.max(0.08, Math.abs(v - 0.1) / 0.1) : 1);
  return Math.min(one(u), hash(n + 210) < 0.25 ? one(u - 0.27) : 1);
};

/** Le corps : il respire, se balance un peu, et fait un petit sautillement de temps en temps. */
export const pose = (t: number) => {
  'worklet';
  const b = Math.sin((t / 1.7) * Math.PI), S = 8.5, n = Math.floor(t / S), u = (t - n * S - 1 - 5.5 * hash(n + 40)) / 0.85;
  let up = 0, sq = 0.024 * b;
  if (u > 0 && u < 1) { // tassé, en l'air, retombé
    if (u < 0.22) sq -= 0.09 * smooth(u / 0.22);
    else if (u < 0.7) { const q = (u - 0.22) / 0.48; up = 9 * 4 * q * (1 - q); sq += -0.09 + 0.15 * smooth(q * 2) - 0.06 * smooth(q * 2 - 1); }
    else { const q = (u - 0.7) / 0.3; sq += -0.08 * Math.sin(q * Math.PI) ; }
  }
  return { up, sy: 1 + sq, sx: 1 - sq * 0.8, rot: 0.035 * Math.sin(t * 0.83) + 0.018 * Math.sin(t * 1.9) };
};

const DEPART = Date.now();
/**
 * L'heure d'Olos, en secondes. La même pour tous ses dessins, sur les deux fils (interface et JavaScript) : quand il part en scène
 * ou en revient (src/vie), le dessin qui prend le relais est exactement dans la même pose.
 */
export const horloge = () => { 'worklet'; return (Date.now() - DEPART) / 1000; };
/** Secondes par tour de flamme, selon l'humeur. */
export const allure = (mood: 'ok' | 'late' | 'angry', bandana: boolean) => (mood === 'angry' ? 1.7 : mood === 'late' ? 2.5 : bandana ? 2 : 3.4);
/** Yeux mi-clos des humeurs « en retard » et « déterminé » (repère 200 × 200). */
const lid = (x1: number, y1: number, x2: number, y2: number) => { const cx = (x1 + x2) / 2; return `M${x1} ${y1} L${x2} ${y2} L${x2} 126 Q${x2} 132 ${cx} 132 Q${x1} 132 ${x1} 126 Z`; };
export const YEUX = { sad: [lid(84.5, 121, 95.5, 117), lid(115.5, 121, 104.5, 117)], firm: [lid(84.5, 117, 95.5, 121.5), lid(115.5, 117, 104.5, 121.5)] };
export const yeux = (mood: 'ok' | 'late' | 'angry', bandana: boolean): 'round' | 'sad' | 'firm' => (bandana || mood === 'angry' ? 'firm' : mood === 'late' ? 'sad' : 'round');
export const MECHES = ['M64 108 C57 96 61 84 68 77 C68 88 74 94 72 104 Z', 'M136 106 C143 95 140 84 133 78 C133 88 128 94 130 102 Z'];
