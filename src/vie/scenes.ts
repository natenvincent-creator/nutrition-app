import { pointe, tracer } from './doigt';
import { E, Play, TAU, Vie, lerp } from './moteur';
import { Args, MOMENTS_GRANDS, Moment, moments } from './moments';

/** Ses petites occupations, quand tu ne touches pas l'écran. Courtes, et rien ne bloque la page. */
export type Ennui = 'luciole' | 'eternue' | 'equilibre' | 'flamme' | 'reflet';
export const ENNUIS: Ennui[] = ['luciole', 'eternue', 'equilibre', 'flamme', 'reflet'];
export type Scene = Ennui | 'veille' | 'gourmand' | Moment;
/** Celles qui prennent tout l'écran : un toucher hors des boutons les ferme. */
export const GRANDES: ReadonlySet<Scene> = new Set<Scene>(['veille', ...MOMENTS_GRANDS]);

/** Une luciole passe : il la suit, saute, la rate deux fois, puis elle se pose sur lui. */
function* luciole(o: Vie): Play {
  const { W, floor } = o.lieu, r = 27, y = floor - r, f = (o.fly = { x: W + 20, y: floor - 170 });
  const go = (x: number, fy: number, d: number) => { const a = f.x, b = f.y; return o.tw(d, (k) => { f.x = lerp(a, x, k) + Math.sin(k * 14) * 9; f.y = lerp(b, fy, k) + Math.sin(k * 11) * 13; o.lookAt(f.x, f.y); }, E.sin); };
  o.set({ r, y }); yield* go(W * 0.52, floor - 120, 1.3); o.set({ open: 1.2 }); yield* go(W * 0.42, floor - 140, 0.8);
  o.fork(go(W * 0.68, floor - 150, 0.5)); yield* o.hop(W * 0.42, y, 70, 0.42); yield* o.wait(0.3);
  o.fork(go(W * 0.34, floor - 185, 0.6)); yield* o.hop(W * 0.68, y, 95, 0.46); o.set({ lidH: 0.3, lidA: 0.5 }); yield* o.wait(0.5);
  o.set({ x: W * 0.52 }); yield* go(W * 0.52, floor - 160, 0.8); o.set({ lidH: 0, lidA: 0 });
  const a = f.x, b = f.y; yield* o.tw(0.7, (k) => { f.x = lerp(a, o.v('x'), k); f.y = lerp(b, o.v('y') - r * 2.35, k); });
  o.look(0, -1.1); o.set({ pitch: -0.4, open: 1.35 }); yield* o.wait(1.2); o.look(0, 0); o.blink(); yield* o.wait(0.5); o.set({ smile: 1 }); yield* o.wait(0.9); o.set({ smile: 0 });
  o.look(0, -1); o.kick('flame', 6); yield* go(W + 30, floor - 205, 1.2); o.look(1, -0.6); yield* o.wait(0.4); o.fly = null;
}
/** Il se retient, éternue, perd sa flamme et vérifie que personne n'a vu. */
function* eternue(o: Vie): Play {
  const { W, floor } = o.lieu; yield* o.hop(W * 0.42, floor - 28, 50, 0.45, { r: 28 }); o.look(0, 0.5); o.set({ open: 0.8, lidA: -0.4 }); yield* o.wait(0.4);
  for (const p of [0.5, 0.9, 1.4]) { o.set({ puff: p, pitch: -p * 0.35, open: 0.6 - p * 0.3, trem: p * 0.5 }); yield* o.wait(0.38); o.set({ puff: p * 0.7 }); yield* o.wait(0.2); }
  yield* o.wait(0.25); o.set({ puff: -0.6, pitch: 0.5, open: 0.02, trem: 0, sq: 0.35 }); o.ch.flame.v = 0.2; o.ch.dim.v = 0.35;
  for (let i = 0; i < 30; i++) o.spark(o.v('x'), o.v('y') - 8, -Math.PI / 2 + o.range(-1.3, 1.3), o.range(90, 330), { r: o.range(1, 3) });
  o.ring(o.v('x'), o.v('y'), 170, 0.6, 3); yield* o.wait(0.3); o.set({ sq: 0, puff: 0, pitch: 0, lidA: 0, open: 1.3, flame: 0.45 }); yield* o.wait(0.5);
  for (const x of [-0.9, 0.9]) { o.look(x, 0); yield* o.wait(0.45); } o.look(0, -1); yield* o.wait(0.5); o.set({ sq: 0.2 }); yield* o.wait(0.2);
  o.set({ sq: 0, flame: 1.25 }); o.kick('flame', 7); yield* o.wait(0.4); o.look(0, 0); o.set({ open: 1, flame: 1 }); yield* o.talkFor('Personne n\'a vu.');
}
/** Il monte sur le bouton central, perd l'équilibre, tombe sous l'écran et remonte l'air de rien. */
function* equilibre(o: Vie): Play {
  const { W, H, floor, lens } = o.lieu, cx = W / 2, r = 22; yield* o.hop(W * 0.3, floor - r, 40, 0.4, { r }); o.look(1, 0.2); yield* o.wait(0.3);
  yield* o.hop(cx, lens - r, 80, 0.55, { pre: 0.3 }); o.look(0, 1); o.set({ open: 1.3 });
  for (let i = 0; i < 7; i++) { const a = (i % 2 ? -1 : 1) * (0.12 + i * 0.055); o.set({ roll: a, x: cx + a * 26 }); yield* o.wait(0.27); }
  o.set({ roll: 1.1, x: cx + 34 }); yield* o.wait(0.22); o.look(0, -1); const x = o.v('x'), y = o.v('y');
  yield* o.path(0.6, (k) => [x + k * 34, y + k * k * (H - y + 70)]); yield* o.wait(0.8);
  o.snap({ roll: 0, x: cx + 74, y: H + 50 }); o.set({ y: H - 12, r: 27 }); o.look(0, -0.4); yield* o.wait(0.7); o.look(-1, 0); yield* o.wait(0.45); o.look(0, 0); o.blink(); yield* o.wait(0.4);
  yield* o.hop(cx + 82, floor - 27, 60, 0.45); o.set({ open: 1 }); yield* o.talkFor('Volontaire.');
}
/** Il découvre sa flamme, court après, et finit étourdi. */
function* flamme(o: Vie): Play {
  const { W, floor } = o.lieu, y = floor - 28; yield* o.hop(W * 0.42, y, 50, 0.45, { r: 28 }); o.look(0, -1.1); o.set({ pitch: -0.4, open: 1.3 }); yield* o.wait(0.8);
  o.set({ roll: 0.35 }); yield* o.wait(0.4); o.set({ roll: -0.35 }); yield* o.wait(0.4); o.set({ roll: 0, pitch: 0, lidA: 0.6, lidH: 0.1 }); yield* o.wait(0.25);
  yield* o.spin(1, 0.75); yield* o.wait(0.15); yield* o.spin(2, 0.95); const x = o.v('x'); o.fork(o.tw(1.6, (k) => o.set({ x: x + Math.sin(k * TAU * 1.5) * 34 }), E.lin)); yield* o.spin(5, 1.6);
  o.set({ x, open: 1.15, lidA: 0, lidH: 0 }); yield* o.tw(1.7, (k) => { const a = k * TAU * 3, m = 1 - k * 0.7; o.look(Math.cos(a) * 0.8 * m, Math.sin(a) * 0.7 * m); o.set({ roll: Math.sin(a * 0.6) * 0.3 * m }); }, E.lin);
  o.set({ roll: 0, sq: 0.25, open: 0.05 }); yield* o.wait(0.6); o.set({ sq: 0, open: 1 }); o.look(0, 0); yield* o.talkFor('Je l\'ai presque eue.');
}

/** Il se découvre dans la vitre, fait des mimiques à son double, puis comprend. */
function* reflet(o: Vie): Play {
  const { W, floor } = o.lieu, x = W * 0.36; yield* o.hop(x, floor - 30, 60, 0.5, { r: 30 }); o.set({ yaw: 0.4 }); o.look(0.7, 0);
  const g = (o.deco.reflet = { x: W * 0.52, k: 0 }); o.fork(o.tw(0.8, (k) => { g.k = k; })); yield* o.wait(0.9);
  for (const s of [-1, 1, -1]) { o.set({ roll: s * 0.3 }); yield* o.wait(0.36); } o.set({ roll: 0, x: x + 14 }); yield* o.wait(0.5); o.blink(); yield* o.wait(0.4);
  o.set({ puff: 0.9, pitch: -0.3, flame: 1.3 }); yield* o.wait(0.8); o.set({ puff: 0, pitch: 0, flame: 1, winkR: 1 }); yield* o.wait(0.8); o.set({ winkR: 0, yaw: 0 }); o.look(0, 0); yield* o.wait(0.25);
  o.set({ open: 1.4 }); yield* o.wait(0.5); o.set({ open: 1, smile: 1, roll: 0.2 }); yield* o.wait(0.8); yield* o.tw(0.4, (k) => { g.k = 1 - k; }); o.set({ smile: 0, roll: 0 });
}

/** Un plaisir sucré noté : il le savoure avec toi et te taquine. Jamais un reproche. */
function* gourmand(o: Vie, line: string): Play {
  const { W, floor } = o.lieu, r = 34, y = floor - r; o.tint('ok', 8); yield* o.hop(W * 0.36, y, 80, 0.5, { r }); o.set({ open: 1.35 }); o.kick('flame', 5); yield* o.wait(0.35);
  o.tint('doux'); o.fork(o.tw(0.8, (k) => { o.belly = k; })); o.set({ open: 0.02, puff: 1.2 }); yield* o.wait(0.75); o.set({ puff: 0.2, smile: 1, open: 1, flame: 1.25 }); o.kick('sq', 5);
  for (const s of [-1, 1, -1]) { o.set({ roll: s * 0.24, x: W * 0.36 + s * 9 }); o.kick('sq', 2.5); yield* o.wait(0.2); }
  o.set({ roll: 0, x: W * 0.36, smile: 0, lidH: 0.3 }); o.say(line, W * 0.36, y - r * 3.1); o.look(0.9, 0); yield* o.wait(0.8); o.look(0, 0); o.set({ lidH: 0, winkR: 1, roll: 0.16 }); o.kick('sq', 3); yield* o.wait(0.8); o.set({ winkR: 0, roll: 0 });
  yield* o.wait(1.5); yield* o.tw(0.4, (k) => { o.belly = 1 - k; });
}

export const QUESTION = ['Tu es', 'toujours là ?'];
/** Veille : il quitte son coin, saute contre la vitre, toque, souffle de la buée et y écrit sa question. Sans réponse, il s'endort. */
function* veille(o: Vie): Play {
  const { W, H, floor } = o.lieu, k = Math.min(W / 390, H / 780), cx = W / 2, cy = H * 0.56, wy = H * 0.27;
  o.look(0.9, -0.4); yield* o.wait(0.5); o.look(-0.3, -0.7); yield* o.wait(0.45); o.look(0, 0); o.blink(); o.set({ roll: 0.28, open: 1.15 }); yield* o.wait(0.9); o.set({ roll: 0 });
  yield* o.hop(W * 0.38, floor - 24, 80, 0.5, { r: 24, pre: 0.22 }); for (const s of [-1, 1]) { o.look(s, 0.1); o.set({ yaw: s * 0.5 }); yield* o.wait(0.5); } o.look(0, 0); o.set({ yaw: 0, open: 1.2 }); yield* o.wait(0.4);
  o.set({ veil: 0.95, sq: 0.42 }); o.kick('ly', 4); yield* o.wait(0.38); o.set({ sq: 0 });
  const x0 = o.v('x'), y0 = o.v('y'); o.ch.r.k = 60;
  yield* o.tw(0.46, (q) => o.snap({ x: lerp(x0, cx, q), y: lerp(y0, cy, q) - 120 * Math.sin(q * Math.PI), r: lerp(24, 172 * k, q * q * q) }), E.lin);
  o.kick('sq', 8); o.kick('shake', 130); o.flash = 0.7; o.onKnock(); o.ring(cx, cy, 330 * k, 0.9, 4); o.ring(cx, cy, 230 * k, 0.7, 2); o.burst(22, 260, { r: 3 });
  o.ch.r.k = 110; o.set({ open: 1.3, r: 160 * k }); yield* o.wait(0.8); o.blink(); yield* o.wait(0.3); o.set({ open: 1.08 });
  for (const s of [-1, 1]) { o.look(s, 0.15); o.set({ yaw: s * 0.32, roll: s * 0.13, x: cx + s * 16 }); yield* o.wait(0.75); } o.look(0, 0); o.set({ yaw: 0, roll: 0, x: cx }); yield* o.wait(0.4);
  for (let i = 0; i < 2; i++) { o.set({ r: 178 * k }); yield* o.wait(0.1); o.kick('sq', 3.6); o.kick('shake', 60); o.onKnock(); o.ring(cx, cy + 30, 190 * k, 0.6, 3); o.set({ r: 160 * k }); yield* o.wait(0.2); }
  o.set({ roll: 0.16 }); yield* o.wait(0.7); o.set({ roll: 0, r: 146 * k, y: cy + 15, puff: 1 }); o.look(0, -0.5); yield* o.wait(0.7); o.set({ puff: -0.5, low: 0.25 }); o.look(0, 0.1);
  for (const [x, y, r] of [[0, 0, 150], [-0.22, -20, 160], [0.24, 15, 165], [-0.42, 25, 150], [0.44, -20, 150]]) { o.puffs.push({ x: cx + x * W, y: wy + y, r: r * k, a: 0.6, at: o.T }); yield* o.wait(0.2); }
  yield* o.wait(0.3); o.set({ puff: 0, low: 0 }); const encre = tracer(QUESTION, W, wy - 22 * k, o.rnd); o.word = { encre, k: 0, fin: 0 };
  // il suit des yeux la pointe du doigt, lettre après lettre
  yield* o.tw(3.4, (q) => { o.word.k = q; const p = pointe(encre, q); o.lookAt(p.x, p.y); }, E.sin); o.word.fin = o.T;
  o.look(0, 0); o.set({ open: 1.18, roll: -0.12 }); o.blink(); yield* o.wait(0.9); o.set({ roll: 0.1 }); yield* o.wait(1.4); o.set({ roll: 0, open: 1 }); o.look();
  const from = o.T; while (o.T - Math.max(from, o.ptrAt) < 5) yield;
  // personne : il s'ennuie, puis s'endort
  o.look(0.7, -0.9); yield* o.wait(0.9); o.set({ puff: 0.9 }); yield* o.wait(0.8); o.set({ puff: -0.4, roll: 0.06 }); yield* o.wait(0.8); o.look(0, 0.4); o.set({ lidH: 0.35, puff: 0, y: cy + 50 }); yield* o.wait(1);
  o.set({ lidH: 0.55, flame: 0.75, veil: 0.97 }); yield* o.wait(1); o.set({ open: 0.05, lidH: 0, pitch: 0.6, y: cy + 90, r: 128 * k, roll: 0.14 }); yield* o.wait(1);
  o.set({ open: 1.1, pitch: 0, roll: 0 }); o.kick('sq', -3); o.look(0, 0); yield* o.wait(0.7); o.blink(); o.set({ lidH: 0.5 }); yield* o.wait(0.6);
  o.tint('eteint', 1.2); o.set({ lidH: 0, open: 0.02, pitch: 0.7, flame: 0.52, dim: 0.62, y: cy + 120, r: 122 * k, roll: 0.17, fog: 0, veil: 1 }); yield* o.wait(1.2); asleep.add(o);
  while (true) { o.set({ puff: 0.8 }); yield* o.wait(1.9); o.set({ puff: -0.2 }); yield* o.wait(2.1); }
}
const asleep = new WeakSet<Vie>();
/** Il dort : l'écran peut s'éteindre comme d'habitude. */
export const isAsleep = (o: Vie) => asleep.has(o);
/** Assez grand pour être touché (il est contre la vitre). */
export const atGlass = (o: Vie) => o.v('r') > 60;

export const RETOURS = ['Ah, te revoilà.', 'Je savais que tu reviendrais.', 'Je ne dormais pas, je réfléchissais.'];
/** Tu l'as touché : il sursaute s'il dormait, efface la buée, se réjouit et rentre. */
export function* reveil(o: Vie, line: string): Play {
  const { W, H } = o.lieu, k = Math.min(W / 390, H / 780), slept = isAsleep(o); o.tint(o.base, 9); o.set({ fog: 1, dim: 1, veil: 0.9 });
  if (slept) { o.set({ open: 1.45, lidH: 0, pitch: 0, roll: 0, flame: 1.5, puff: 0, y: H * 0.54 }); o.kick('sq', -7); o.kick('shake', 50); o.burst(20, 240, { r: 3 }); o.look(0, 0); yield* o.wait(0.55); o.blink(); yield* o.wait(0.3); }
  o.fork(o.tw(0.6, (q) => { o.clear = q; }, E.out)); o.ring(o.v('x'), o.v('y'), 460 * k, 0.9, 5); o.look(0, 0);
  o.set({ smile: 1, open: 1, r: 140 * k, x: W / 2, y: H * 0.54, flame: 1.25, roll: 0, lidH: 0, low: 0, yaw: 0, puff: 0 }); o.kick('sq', 4); o.say(line, W / 2, H * 0.82); yield* o.wait(0.4);
  yield* o.spin(1, 0.7); o.kick('sq', 4); yield* o.wait(0.6); o.set({ smile: 0 });
}

const JEUX = { luciole, eternue, equilibre, flamme, reflet, veille };
export function* jouer(o: Vie, s: Scene, args: Args = {}): Play {
  o.look(); o.fork(o.tw(0.45, (k) => { o.repos = 1 - k; }));
  // un moment partagé n'est jamais un rappel à l'ordre : il quitte l'orange ou le rouge le temps de la scène
  if (s in moments) o.tint('ok', 3);
  yield* s === 'gourmand' ? gourmand(o, args.text ?? '') : s in JEUX ? JEUX[s as keyof typeof JEUX](o) : moments[s as Moment](o, args); yield* o.goHome();
}
/** Tu touches l'écran : il file chez lui sans te faire attendre. */
export function* filer(o: Vie): Play { yield* o.goHome(true); }
