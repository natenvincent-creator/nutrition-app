import type { Encre } from './doigt';
/**
 * Olos vivant : le moteur de ses petites scènes (ennui, veille, gourmandise).
 * Aucun dessin ici, seulement le mouvement : ressorts, élan, regard, braises, buée. `peinture.ts` dessine cet état.
 * Il ne tourne que pendant une scène. Les distances sont en points d'écran, le temps en secondes.
 */
export type Play = Generator<unknown, void, number>;
export type RGB = [number, number, number];
export interface Spring { v: number; d: number; t: number; k: number; z: number }
export interface Spark { x: number; y: number; vx: number; vy: number; l: number; m: number; r: number; g: number; dr: number; col?: RGB }
export interface Ring { x: number; y: number; r: number; l: number; m: number; w: number; fy: number; a: number }
export interface Puff { x: number; y: number; r: number; a: number; at: number }
/** Place d'Olos au départ, et géométrie de l'écran. `floor` : le sol, juste au-dessus de la barre d'onglets ; `lens` : dessus du bouton central. */
export interface Lieu { W: number; H: number; safeTop: number; floor: number; lens: number; home: { x: number; y: number; r: number } }

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const TAU = Math.PI * 2;
type Ease = (t: number) => number;
export const E: Record<'io' | 'in' | 'out' | 'lin' | 'sin', Ease> = {
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), in: (t) => t * t * t, out: (t) => 1 - Math.pow(1 - t, 3), lin: (t) => t, sin: (t) => 0.5 - 0.5 * Math.cos(t * Math.PI),
};
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
/** Foncé, principal, clair. Les trois premières sont les humeurs d'OlosArt. */
const PAL = {
  ok: ['#2A0E5C', '#8B5CF6', '#D8B4FE'], late: ['#5A200E', '#F97316', '#FED7AA'], angry: ['#5C1414', '#EF4444', '#FECACA'],
  eteint: ['#150E28', '#4C3C80', '#8F84BE'], doux: ['#4A1A52', '#C070DC', '#FFD3EC'],
  fier: ['#4A2470', '#A274F7', '#FFE9BD'], inquiet: ['#141C5E', '#6A78F0', '#C6CEFF'], effort: ['#5A200E', '#F07A3A', '#FFE0C2'], givre: ['#16305E', '#7FA6F2', '#E8F2FF'],
};
export type Tint = keyof typeof PAL;

/** Ce qui entoure Olos pendant une scène. Chaque élément n'existe que le temps où il sert ; `accessoires.ts` le dessine. */
export interface Deco {
  barre?: { x: number; y: number; bend: number; glow: number; prise: number };
  lueurs?: { pts: { x: number; y: number; on: boolean }[]; k: number; fin: number; t0: number };
  icone?: { id: Icone; x: number; y: number; k: number; fin: number };
  grains?: { x: number; y: number; at: number; b: number }[];
  mois?: { x: number; y: number; r: number; n: number };
  neige?: { x: number; y: number; s: number; r: number; p: number }[]; bonnet?: number; gateau?: { x: number; y: number; k: number };
  souffle?: { x: number; y: number; k: number }; reflet?: { x: number; k: number };
  assiette?: { x: number; y: number; k: number; mets: { col: RGB; a: number; k: number }[] }; gouts?: RGB[];
}
export type Icone = 'haltere' | 'bol' | 'barre' | 'lune';
/** Textes et boutons posés par-dessus la scène (vues natives, pas du dessin). */
export interface Panneau { big?: string; small?: string; y: number; lignes?: string[]; /** taille des lignes, la même du début à la fin */ taille?: number; choix?: string[] }

/** Ressorts : valeur au repos, raideur, amortissement (1 = sans rebond). */
const REST = {
  x: [0, 130, 0.8], y: [0, 130, 0.8], r: [15, 110, 0.72], roll: [0, 90, 0.45], sq: [0, 260, 0.28], puff: [0, 70, 0.6],
  yaw: [0, 70, 0.75], pitch: [0, 70, 0.8], ex: [0, 420, 0.95], ey: [0, 420, 0.95],
  open: [1, 260, 0.7], smile: [0, 200, 0.8], lidA: [0, 160, 0.8], lidH: [0, 160, 0.85], low: [0, 160, 0.85], winkR: [0, 300, 0.8], winkL: [0, 300, 0.8],
  flame: [1, 60, 0.4], lx: [0, 70, 0.22], ly: [0, 90, 0.3], dim: [1, 40, 1], glow: [1, 60, 0.7], veil: [0, 30, 1], shake: [0, 60, 1], band: [0, 120, 0.7], trem: [0, 80, 1], fog: [1, 30, 1],
} as const;
export type Ch = keyof typeof REST;
const FACE = { open: 1, smile: 0, lidA: 0, lidH: 0, low: 0, winkR: 0, winkL: 0, flame: 1, dim: 1, glow: 1, roll: 0, puff: 0, yaw: 0, pitch: 0, trem: 0, sq: 0 };

export class Vie {
  ch = {} as Record<Ch, Spring>;
  T = 0; pal: RGB[]; private palT: RGB[]; private palK = 4;
  sparks: Spark[] = []; rings: Ring[] = []; flash = 0; talk = 0; blinkP = 1; pvx = 0; pvy = 0;
  puffs: Puff[] = []; wipes: { x0: number; y0: number; x1: number; y1: number }[] = []; clear = -1;
  /** Phrase tracée au doigt dans la buée : `k` de 0 à 1, `fin` quand le doigt s'est levé (l'eau commence à couler). */
  word: { encre: Encre | null; k: number; fin: number } = { encre: null, k: 0, fin: 0 };
  /** 1 : la pose de repos exacte de OlosArt (départ et retour) ; 0 : en scène. */
  repos = 1;
  /** Flamme et lumière, baissées pendant le fondu avec l'autre dessin pour ne pas les compter deux fois. */
  halo = 1;
  belly = 0; fly: { x: number; y: number } | null = null;
  deco: Deco = {};
  /** La scène occupe tout l'écran (et non la bande du bas). */
  large = false;
  /** Attend un toucher (`toucher`) ou une réponse (`demander`). */
  waiting = false; tapped = false; answer = -1;
  panneau: Panneau | null = null; onPanneau: (p: Panneau | null) => void = () => {}; onAnswer: (i: number) => void = () => {};
  ptr: { x: number; y: number } | null = null; ptrAt = -99;
  line: { text: string; x: number; y: number } | null = null;
  onLine: (l: Vie['line']) => void = () => {}; onKnock: () => void = () => {};
  private runs: { g: Play; go: boolean }[] = []; private held = false; private last = { x: 0, y: 0 };
  private fix: [number, number] | null = null; private wander: [number, number] = [0, 0]; private wanderAt = 0; private blinkAt = 2; private talkEnd = 0;

  constructor(public lieu: Lieu, public base: 'ok' | 'late' | 'angry', public bandana = false, public rnd: () => number = Math.random) {
    (Object.keys(REST) as Ch[]).forEach((n) => { const [v, k, z] = REST[n]; this.ch[n] = { v, d: 0, t: v, k, z }; });
    this.pal = PAL[base].map(hex); this.palT = PAL[base].map(hex);
    this.snap({ ...lieu.home, band: bandana ? 1 : 0 }); this.last = { x: lieu.home.x, y: lieu.home.y };
  }
  v(n: Ch) { return this.ch[n].v; }
  set(o: Partial<Record<Ch, number>>) { for (const k in o) this.ch[k as Ch].t = o[k as Ch]!; }
  snap(o: Partial<Record<Ch, number>>) { for (const k in o) { const q = this.ch[k as Ch]; q.v = q.t = o[k as Ch]!; q.d = 0; } }
  kick(n: Ch, d: number) { this.ch[n].d += d; }
  face(o: Partial<Record<Ch, number>> = {}) { this.set({ ...FACE, ...o }); }
  tint(t: Tint, k = 4) { this.palT = PAL[t].map(hex); this.palK = k; }
  look(x?: number, y = 0) { this.fix = x === undefined ? null : [x, y]; }
  lookAt(x: number, y: number) { this.fix = [clamp((x - this.v('x')) / 130, -1.3, 1.3), clamp((y - this.v('y')) / 170, -1.2, 1.2)]; }
  blink() { this.blinkP = 0; }
  range(a: number, b: number) { return a + this.rnd() * (b - a); }

  // ───────── effets ─────────
  spark(x: number, y: number, a: number, s: number, o: Partial<Spark> = {}) { if (this.sparks.length < 90) this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 0, m: this.range(0.5, 1.1), r: this.range(0.8, 2.2), g: 60, dr: 1.6, ...o }); }
  burst(n: number, s: number, o: Partial<Spark> = {}) { for (let i = 0; i < n; i++) this.spark(this.v('x') + this.range(-0.5, 0.5) * this.v('r'), this.v('y') - this.v('r') * 0.4, this.range(0, TAU), this.range(0.3, 1) * s, o); }
  ring(x: number, y: number, r: number, m = 0.8, w = 2, o: Partial<Ring> = {}) { this.rings.push({ x, y, r, l: 0, m, w, fy: 1, a: 0.7, ...o }); }
  dust(n = 6) {
    const r = this.v('r'), x = this.v('x'), y = this.v('y') + r; this.ring(x, y, r * 2.6, 0.5, 1.6, { fy: 0.22, a: 0.6 });
    for (let i = 0; i < n; i++) this.spark(x + this.range(-0.7, 0.7) * r, y, i % 2 ? this.range(-0.5, 0) : Math.PI + this.range(0, 0.5), this.range(1.5, 4) * r, { m: 0.45, g: 20, dr: 5 });
  }
  say(text: string, x?: number, y?: number) {
    this.line = text ? { text, x: x ?? this.v('x'), y: y ?? this.v('y') - this.v('r') * 3 } : null;
    this.talkEnd = text ? this.T + Math.min(1.8, text.length / 26) : 0; this.onLine(this.line);
  }

  // ───────── mise en scène : une suite d'actions qui rend la main à chaque image ─────────
  fork(g: Play) { this.runs.push({ g, go: false }); }
  run(g: Play) { this.runs = []; this.held = false; this.fork(g); }
  get busy() { return this.runs.length > 0; }
  *wait(s: number): Play { while (s > 0) s -= yield; }
  *tw(d: number, f: (k: number) => void, e: Ease = E.io): Play { let t = 0; while (t < d) { t = Math.min(d, t + (yield)); f(e(t / d)); } }
  /** Déplacement tenu : x et y suivent la courbe, pas le ressort. */
  *path(d: number, fn: (k: number) => [number, number], e: Ease = E.lin): Play {
    this.held = true; const { x, y } = this.ch;
    yield* this.tw(d, (k) => { const p = fn(k); x.v = x.t = p[0]; y.v = y.t = p[1]; }, e); x.d = y.d = 0; this.held = false;
  }
  /** Saut complet : il se tasse, part, retombe et s'écrase un peu. */
  *hop(x: number, y: number, h = 60, d = 0.45, o: { r?: number; pre?: number; hit?: number; soft?: boolean } = {}): Play {
    const x0 = this.v('x'), y0 = this.v('y'); this.lookAt(x + (x - x0) * 0.6, y);
    this.set({ sq: 0.3 }); yield* this.wait(o.pre ?? 0.16); this.set({ sq: 0 }); this.kick('sq', -5); if (o.r) this.set({ r: o.r });
    yield* this.path(d, (k) => [lerp(x0, x, k), lerp(y0, y, k) - 4 * h * k * (1 - k)]);
    this.kick('sq', o.hit ?? 7); this.kick('ly', 6); this.look(0, 0); if (!o.soft) this.dust();
  }
  *flyTo(x: number, y: number, d = 0.7, bend = 80, r?: number): Play {
    const x0 = this.v('x'), y0 = this.v('y'), dx = x - x0, dy = y - y0, L = Math.hypot(dx, dy) || 1, mx = (x0 + x) / 2 - (dy / L) * bend, my = (y0 + y) / 2 + (dx / L) * bend;
    if (r) this.set({ r });
    yield* this.path(d, (k) => { if (this.rnd() < 0.5) this.spark(this.v('x'), this.v('y'), this.range(0, TAU), this.range(5, 25), { g: -10, m: 0.6 }); const a = (1 - k) * (1 - k), b = 2 * k * (1 - k), e = k * k; return [a * x0 + b * mx + e * x, a * y0 + b * my + e * y]; }, E.io);
  }
  *spin(n = 1, d = 0.6): Play { yield* this.tw(d, (k) => this.snap({ yaw: k * TAU * n })); this.snap({ yaw: 0 }); }
  *talkFor(text: string, more = 1.4, x?: number, y?: number): Play { this.say(text, x, y); yield* this.wait(Math.max(0.9, text.length / 26) + more); }
  *nod(n = 2, a = 0.42): Play { for (let i = 0; i < n; i++) { this.set({ pitch: a }); yield* this.wait(0.15); this.set({ pitch: -a * 0.3 }); yield* this.wait(0.15); } this.set({ pitch: 0 }); }
  *shakeHead(n = 2, a = 0.5): Play { for (let i = 0; i < n * 2; i++) { this.set({ yaw: i % 2 ? -a : a }); yield* this.wait(0.12); } this.set({ yaw: 0 }); }
  show(p: Panneau | null) { this.panneau = p; this.onPanneau(p); }
  /** Attend un toucher, au plus `s` secondes. */
  *toucher(s: number): Play { this.waiting = true; this.tapped = false; const from = this.T; while (!this.tapped && this.T - from < s) yield; this.waiting = false; }
  /** Pose des boutons et attend la réponse. Sans réponse, `answer` reste à -1 et la scène continue. */
  *demander(choix: string[], y: number, s = 25): Play { this.answer = -1; this.show({ choix, y }); const from = this.T; while (this.answer < 0 && this.T - from < s) yield; this.show(null); if (this.answer >= 0) this.onAnswer(this.answer); }
  /** Range tout ce qui l'entoure. */
  ranger() { this.deco = {}; this.fly = null; this.belly = 0; this.puffs = []; this.waiting = false; if (this.panneau) this.show(null); }
  /** Il rentre chez lui ; la scène s'arrête une fois posé. */
  *goHome(quick = false): Play {
    const h = this.lieu.home; this.ranger(); this.large = false; this.say(''); this.look(-0.4, 0.6); this.face(); this.tint(this.base, 8); this.set({ veil: 0, band: this.bandana ? 1 : 0 });
    const d = Math.hypot(h.x - this.v('x'), h.y - this.v('y')), settle = (q: number) => { this.repos = Math.max(this.repos, q); };
    if (quick) this.fork(this.tw(0.45, settle));
    yield* this.flyTo(h.x, h.y, quick ? 0.35 : clamp(d / 700, 0.4, 0.75), -Math.min(70, d * 0.2), h.r);
    this.kick('sq', 5); this.look(0, 0);
    if (quick) yield* this.wait(0.12); else { yield* this.wait(0.2); yield* this.tw(0.75, settle); }
    this.repos = 1;
  }

  // ───────── une image ─────────
  step(dt: number) {
    this.T += dt; const T = this.T, c = this.ch, was = this.runs; this.runs = [];
    const keep = was.filter((q) => { if (!q.go) { q.go = true; q.g.next(); } return !q.g.next(dt).done; });
    this.runs = [...keep, ...this.runs];
    // regard : ton doigt d'abord, sinon ce que la scène demande, sinon il flâne
    let g = this.fix;
    if (this.ptr && T - this.ptrAt < 2.2) g = [clamp((this.ptr.x - c.x.v) / (90 + c.r.v * 0.5), -1.2, 1.2), clamp((this.ptr.y - c.y.v) / (110 + c.r.v * 0.5), -1.1, 1.1)];
    if (!g) { if (T > this.wanderAt) { this.wander = this.rnd() < 0.45 ? [0, 0] : [this.range(-0.8, 0.8), this.range(-0.5, 0.4)]; this.wanderAt = T + this.range(0.7, 2.4); } g = this.wander; }
    if (Math.abs(g[0] - c.ex.t) > 0.55 && this.blinkP >= 1 && this.rnd() < 0.5) this.blink();
    c.ex.t = g[0]; c.ey.t = g[1];
    if (this.blinkP < 1) this.blinkP = Math.min(1, this.blinkP + dt / 0.17); else if (T > this.blinkAt) { this.blinkP = 0; this.blinkAt = T + (this.rnd() < 0.22 ? 0.26 : this.range(2, 5)); }
    this.talk = T < this.talkEnd ? 0.5 + 0.5 * Math.sin(T * 24) : lerp(this.talk, 0, 0.12);
    for (let i = 0; i < 2; i++) (Object.keys(c) as Ch[]).forEach((k) => { if (this.held && (k === 'x' || k === 'y')) return; const q = c[k], e = dt / 2; q.d += ((q.t - q.v) * q.k - q.d * 2 * Math.sqrt(q.k) * q.z) * e; q.v += q.d * e; });
    const r = Math.max(4, c.r.v); this.pvx = lerp(this.pvx, (c.x.v - this.last.x) / dt, 0.45); this.pvy = lerp(this.pvy, (c.y.v - this.last.y) / dt, 0.45); this.last = { x: c.x.v, y: c.y.v };
    c.lx.t = clamp((-this.pvx / r) * 0.11 - c.roll.v * 0.6, -1.7, 1.7); c.ly.t = clamp((this.pvy / r) * 0.07, -0.9, 1.3);
    const pk = 1 - Math.exp(-dt * this.palK); this.pal = this.pal.map((p, i) => p.map((q, j) => lerp(q, this.palT[i][j], pk)) as RGB);
    if (this.repos < 0.5 && c.flame.v > 0.7 && this.rnd() < dt * (1.2 + Math.max(0, c.flame.v - 1) * 14)) this.spark(c.x.v + this.range(-0.35, 0.35) * r, c.y.v - r * 1.5 * c.flame.v, -Math.PI / 2 + this.range(-0.4, 0.4), this.range(0.5, 1.4) * r, { g: -20, r: clamp(r / 26, 0.7, 2.4) });
    this.sparks = this.sparks.filter((p) => { p.l += dt; const f = Math.exp(-p.dr * dt); p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.l < p.m; });
    this.rings = this.rings.filter((q) => (q.l += dt) < q.m); this.flash = Math.max(0, this.flash - dt * 2.6);
    const { W, H } = this.lieu; this.deco.neige?.forEach((q) => { q.y += q.s * dt; q.x += Math.sin(T + q.p) * 9 * dt; if (q.y > H + 10) { q.y = -10; q.x = this.range(0, W); } });
  }
}
