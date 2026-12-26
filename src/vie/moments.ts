import { E, Icone, Play, RGB, TAU, Vie, lerp } from './moteur';

/** Moments d'Olos liés à ta vraie journée. Textes et chiffres arrivent de `lib/olosMoments.ts` ; ici, seulement la mise en scène. */
export type Grand = 'record' | 'serie' | 'retour' | 'souvenir' | 'noel' | 'anniversaire' | 'mois' | 'soir' | 'seance' | 'mot';
export type Petit = 'lever' | 'matin' | 'midi' | 'pause' | 'determine' | 'fatigue' | 'nuit' | 'fier' | 'inquiet' | 'detendu' | 'complice' | 'plat' | 'boude' | 'derniere';
export type Moment = Grand | Petit;
export const MOMENTS_GRANDS: Grand[] = ['record', 'serie', 'retour', 'souvenir', 'noel', 'anniversaire', 'mois', 'soir', 'seance', 'mot'];
export const MOMENTS_PETITS: Petit[] = ['lever', 'matin', 'midi', 'pause', 'determine', 'fatigue', 'nuit', 'fier', 'inquiet', 'detendu', 'complice', 'plat', 'boude', 'derniere'];
export interface Args {
  text?: string; kg?: number; was?: number; name?: string; icone?: Icone; couleurs?: RGB[]; lignes?: string[];
  /** Question sur la séance : charge et phrase selon la réponse (facile, juste bien, trop dure). */
  suites?: { kg: number | null; text: string }[];
}
const kgText = (v: number) => `${String(Math.round(v * 4) / 4).replace('.', ',')} kg`;

/** Repères de la grande scène : milieu, échelle, et hauteurs du prototype (780 de haut). */
const cadre = (o: Vie) => { const { W, H } = o.lieu; return { W, H, cx: W / 2, k: Math.min(W / 390, H / 780), Y: (v: number) => (v / 780) * H }; };
/** Il quitte sa place et vient au centre, sur un fond assombri. */
function* entrer(o: Vie, y: number, r: number, veil = 0.9): Play { o.large = true; o.set({ veil }); yield* o.flyTo(o.lieu.W / 2, y, 0.65, 60, r); o.kick('sq', 6); o.look(0, 0); }
/** Le mot choisi arrive jusqu'à lui. */
function* recevoir(o: Vie, y: number): Play { o.look(0, 0.9); o.set({ open: 1.2 }); o.deco.grains = [0, 1, 2, 3, 4].map((i) => ({ x: o.lieu.W / 2 + (o.answer - 1) * 105 + o.range(-14, 14), y, at: o.T + i * 0.05, b: o.range(-30, 30) })); yield* o.wait(1.1); o.deco.grains = undefined; o.kick('sq', 6); o.ring(o.v('x'), o.v('y'), 130, 0.6, 2); o.look(0, 0); yield* o.wait(0.25); }

function* record(o: Vie, a: Args): Play {
  const { cx, k, Y } = cadre(o), kg = a.kg ?? 80, was = a.was ?? kg - 2.5, bas = Y(650), haut = Y(330);
  yield* entrer(o, Y(545), 46 * k); const b = (o.deco.barre = { x: cx, y: bas + 60, bend: 0, glow: 0, prise: 0 }); yield* o.tw(0.5, (q) => { b.y = lerp(bas + 160, bas, q); }, E.out);
  o.lookAt(cx, bas + 40); o.set({ pitch: 0.4 }); yield* o.wait(0.5); o.look(0, 0); o.set({ pitch: 0, band: 1, lidA: 0.7, lidH: 0.1 }); o.kick('sq', 4); yield* o.wait(0.6);
  o.set({ puff: 1.3 }); yield* o.wait(0.6); o.set({ puff: 0.4, sq: 0.25 }); yield* o.tw(0.35, (q) => { b.prise = q; }); yield* o.wait(0.15);
  const mi = Y(455); o.tint('effort', 1.6); o.set({ trem: 0.5, flame: 1.25 }); yield* o.tw(0.75, (q) => { b.y = lerp(bas, mi, q); b.bend = Math.sin(q * Math.PI) * 10 + 5; }, E.out);
  o.look(0, -1); o.set({ trem: 1.5, open: 0.45, lidH: 0, low: 0.5, lidA: 1, sq: 0.3 }); // il bloque à mi-course
  yield* o.tw(1.5, (q) => { b.y = mi - q * 22 + Math.sin(o.T * 38) * 1.6; b.x = cx + Math.sin(o.T * 9) * 3; b.bend = 12 + Math.sin(o.T * 30) * 2; o.ch.shake.v = 1.6; }, E.lin);
  o.set({ sq: 0, flame: 1.8 }); o.kick('sq', -9); yield* o.tw(0.32, (q) => { b.y = lerp(mi - 22, haut, q); b.bend = lerp(12, -9, q); b.x = cx; }, E.out);
  o.flash = 1; o.kick('shake', 170); o.onKnock(); o.ring(cx, haut, 420 * k, 1.1, 5); o.ring(cx, haut, 260 * k, 0.8, 2); o.burst(40, 330, { r: 3 }); o.tint('fier', 8); b.glow = 1; o.set({ trem: 0, open: 1.3, low: 0, lidA: 0, flame: 1.35, puff: 0.6 }); o.look(0, -0.7);
  let shown = NaN; o.fork(o.tw(0.9, (q) => { const v = q >= 1 ? kg : Math.round(lerp(was, kg, q) * 2) / 2; if (v !== shown) { shown = v; o.show({ big: kgText(v), small: `${a.name ?? 'Développé couché'}, record personnel`, y: Y(150) }); } }, E.out));
  yield* o.tw(0.5, (q) => { b.bend = -9 * Math.cos(q * 9) * (1 - q); }); o.set({ smile: 1 }); yield* o.wait(1.1); o.set({ smile: 0 }); o.fork(o.tw(0.3, (q) => { b.prise = 1 - q; })); o.lookAt(cx, bas + 40);
  yield* o.tw(0.48, (q) => { b.y = lerp(haut, bas, q); }, E.in); o.kick('shake', 200); o.onKnock(); o.kick('sq', 6); b.glow = 0.3; o.ring(cx, bas + 16, 260 * k, 0.6, 3, { fy: 0.18 }); o.fork(o.tw(0.6, (q) => { b.y = bas - Math.abs(Math.sin(q * 9)) * 26 * (1 - q); }));
  yield* o.wait(0.4); for (let i = 0; i < 3; i++) { o.set({ puff: 0.7 }); yield* o.wait(0.24); o.set({ puff: -0.2 }); yield* o.wait(0.24); }
  o.look(0, 0); o.set({ puff: 0.5, smile: 1, flame: 1.15 }); o.say(a.text ?? 'Celle-là, on s\'en souviendra.', cx, Y(400)); yield* o.wait(1.4); o.set({ smile: 0, winkL: 1, roll: -0.15 }); yield* o.wait(0.7); o.set({ winkL: 0, roll: 0, puff: 0 }); yield* o.toucher(1.6);
}

function* serie(o: Vie, a: Args): Play {
  const { W, cx, k, Y } = cadre(o); o.large = true; o.set({ veil: 0.93 }); const pts = Array.from({ length: 7 }, (_, i) => ({ x: W * (0.14 + i * 0.12), y: Y(560) - Math.sin((i / 6) * Math.PI) * 190 * k, on: false })), l = (o.deco.lueurs = { pts, k: 0, fin: 0, t0: 0 }); yield* o.wait(0.5);
  for (let i = 0; i < 7; i++) { const s = pts[i]; yield* o.hop(s.x, s.y - 30 * k, 46 + i * 5, 0.34 - i * 0.016, { r: (22 + i) * k, pre: 0.09 - i * 0.006, soft: true, hit: 5 }); s.on = true; o.ring(s.x, s.y, 46 + i * 8, 0.6, 2); o.burst(3 + i, 90 + i * 14); o.set({ flame: 1 + i * 0.06 }); if (i === 5) { o.look(1, 0.3); yield* o.wait(0.35); o.look(0, 0); yield* o.wait(0.3); } }
  yield* o.wait(0.2); o.tint('fier', 5); yield* o.hop(cx, Y(330), 130 * k, 0.6, { r: 62 * k, pre: 0.2, soft: true }); o.look(0, 0); o.set({ smile: 1, flame: 1.35 }); l.t0 = o.T; yield* o.tw(0.9, (q) => { l.k = q; }); o.flash = 0.6; o.onKnock(); o.kick('sq', 6); o.ring(cx, Y(330), 320 * k, 1, 4); o.burst(22, 230); yield* o.spin(1, 0.7);
  o.say(a.text ?? 'Sept jours de suite. Je n\'ai rien eu à dire.', cx, Y(520)); yield* o.wait(1.4); o.set({ smile: 0, winkR: 1 }); yield* o.wait(0.6); o.set({ winkR: 0 }); yield* o.toucher(2); yield* o.tw(0.5, (q) => { l.fin = q; }, E.in); o.kick('sq', 5);
}

/** Tu reviens après une pause : il guette derrière les bords, te reconnaît, et accourt. */
function* retour(o: Vie, a: Args): Play {
  const { W, H, cx, k, Y } = cadre(o), x0 = o.v('x'), y0 = o.v('y'); o.large = true; o.set({ veil: 0.7 }); o.look(0, 1); yield* o.path(0.5, (q) => [x0, lerp(y0, H + 80, q)], E.in);
  o.snap({ x: W + 42, y: Y(430), r: 40 * k }); o.look(-1, 0); o.set({ x: W - 4, roll: -0.3 }); yield* o.wait(1); o.look(0.4, 0.3); yield* o.wait(0.3); o.set({ x: W + 55 }); yield* o.wait(0.7);
  o.snap({ x: -50, y: Y(610) }); o.look(1, -0.2); o.set({ x: 6, roll: 0.35 }); yield* o.wait(0.8); o.blink(); o.set({ open: 1.4 }); yield* o.wait(0.5); o.set({ x: -55 }); yield* o.wait(0.55);
  o.snap({ y: H + 45, x: cx, roll: 0 }); o.look(0, -0.4); o.set({ y: H - 6 }); yield* o.wait(0.7); o.blink(); yield* o.wait(0.25); o.blink(); o.set({ open: 1.45, y: H - 20 }); o.kick('flame', 5); yield* o.wait(0.45);
  yield* o.hop(W * 0.28, Y(640), 120 * k, 0.42, { r: 34 * k, pre: 0.14 }); yield* o.hop(W * 0.72, Y(540), 90 * k, 0.36, { pre: 0.05 }); yield* o.hop(cx, Y(390), 110 * k, 0.44, { pre: 0.05, r: 88 * k }); o.look(0, 0); o.kick('sq', 7); o.set({ smile: 1, flame: 1.3, open: 1 }); o.burst(16, 220); o.fork(o.spin(1, 0.6)); yield* o.wait(0.7);
  for (let i = 0; i < 3; i++) { o.set({ roll: i % 2 ? -0.2 : 0.2 }); o.kick('sq', 3); yield* o.wait(0.2); } o.set({ roll: 0 }); o.say(a.text ?? 'J\'ai gardé la lumière allumée. On reprend doucement ?', cx, Y(570)); yield* o.wait(1.8); o.set({ smile: 0 }); yield* o.toucher(2.6);
}

function* souvenir(o: Vie, a: Args): Play {
  const { W, cx, k, Y } = cadre(o), id = a.icone ?? 'haltere', src = { haltere: [cx, 238], bol: [W * 0.15, 530], barre: [cx, 340], lune: [W * 0.85, 60] }[id] as [number, number], sy = Y(src[1]);
  yield* entrer(o, Y(520), 52 * k, 0.88); o.lookAt(src[0], sy); o.set({ open: 1.15 }); o.deco.grains = Array.from({ length: 9 }, (_, n) => ({ x: src[0] + o.range(-46, 46), y: sy + o.range(-26, 26), at: o.T + n * 0.09, b: o.range(-120, 120) }));
  yield* o.wait(1.05); for (let n = 0; n < 5; n++) { o.kick('sq', 1.6); o.set({ puff: 0.15 * n }); yield* o.wait(0.14); }
  o.deco.grains = undefined; o.look(0, -1); o.set({ pitch: -0.35, flame: 1.25, puff: 0.5 }); yield* o.wait(0.25); o.kick('sq', -5); o.ring(cx, Y(300), 90 * k, 0.8, 2); o.set({ puff: 0 });
  const ic = (o.deco.icone = { id, x: cx, y: Y(300), k: 0, fin: 0 }); yield* o.tw(1.1, (q) => { ic.k = q; }); o.set({ flame: 1 }); yield* o.wait(0.25); o.look(0, 0); o.set({ pitch: 0 }); o.say(a.text ?? '', cx, Y(612));
  if (id === 'haltere') { o.set({ trem: 1, open: 1.2, lidA: -0.5 }); yield* o.wait(1.2); o.set({ trem: 0 }); o.look(0.9, 0.1); yield* o.wait(0.8); o.look(0, 0); o.set({ lidA: 0, open: 1 }); }
  if (id === 'bol') { yield* o.wait(0.8); yield* o.nod(2); o.set({ winkR: 1, roll: 0.16 }); yield* o.wait(0.9); o.set({ winkR: 0, roll: 0 }); }
  if (id === 'barre') { o.tint('fier'); o.set({ puff: 0.8, pitch: -0.3, smile: 1, flame: 1.3 }); yield* o.wait(1.4); yield* o.hop(cx, Y(520), 40 * k, 0.4); o.set({ puff: 0, pitch: 0 }); }
  if (id === 'lune') { o.tint('fier'); o.set({ smile: 1, flame: 0.9, lidH: 0.2 }); yield* o.wait(1.2); yield* o.nod(1, 0.5); o.set({ smile: 0, lidH: 0 }); }
  yield* o.toucher(2.8); yield* o.tw(0.6, (q) => { ic.fin = q; }, E.in); o.deco.icone = undefined; o.kick('sq', 5); o.burst(8, 90); o.set({ smile: 0 }); yield* o.wait(0.4);
}

function* noel(o: Vie, a: Args): Play {
  const { W, H, cx, k, Y } = cadre(o); yield* entrer(o, Y(400), 58 * k, 0.86); o.tint('givre', 1); o.deco.neige = Array.from({ length: 46 }, () => ({ x: o.range(0, W), y: o.range(-H, 0), s: o.range(40, 85), r: o.range(1, 2.8), p: o.range(0, 6) }));
  o.look(0, -1); o.set({ pitch: -0.4, open: 1.3 }); yield* o.wait(2); yield* o.tw(3, (q) => { o.deco.bonnet = q; }, E.lin); o.set({ pitch: 0, open: 1 }); o.look(0, -1.2); yield* o.wait(0.6); o.look(0, 0); o.blink(); yield* o.wait(0.5); o.set({ trem: 1.8 }); yield* o.wait(0.25);
  o.fork(o.spin(2, 0.7)); for (let i = 0; i < 36; i++) o.spark(cx + o.range(-40, 40) * k, o.v('y') - 46 * k, -Math.PI / 2 + o.range(-1.6, 1.6), o.range(80, 250), { col: [255, 255, 255], g: 160, r: o.range(1, 2.8) });
  o.deco.bonnet = 0; yield* o.wait(0.5); o.set({ trem: 0 }); yield* o.wait(0.4); o.tint('ok', 1.5); o.set({ smile: 1, flame: 1.3 }); o.ring(cx, o.v('y'), 260 * k, 1, 3); o.say(a.text ?? 'Joyeux Noël. Profite, je garde la maison.', cx, Y(530)); yield* o.wait(1.6); o.set({ smile: 0, flame: 1 }); yield* o.toucher(2.6);
}

/** Sa flamme sert de bougie : tu la touches, elle s'éteint, il revient plus brillant. */
function* anniversaire(o: Vie, a: Args): Play {
  const { cx, k, Y } = cadre(o), y = Y(440); yield* entrer(o, Y(300), 40 * k, 0.88); const g = (o.deco.gateau = { x: cx, y: y + 50, k: 0 }); yield* o.tw(0.7, (q) => { g.k = q + Math.sin(q * Math.PI) * 0.12; }, E.out);
  yield* o.hop(cx, y - 40 * k, 60 * k, 0.45, { r: 40 * k, soft: true }); o.set({ smile: 1, flame: 1.4 }); o.say(a.text ?? 'Un an de plus. Fais un vœu et touche ma flamme.', cx, Y(560)); yield* o.wait(1.6); o.set({ smile: 0 }); o.look(0, -0.6); yield* o.toucher(12); o.say('');
  o.set({ roll: 0.35, open: 0.02, flame: 0.42, dim: 0.25, veil: 0.97 }); o.kick('lx', 14); yield* o.wait(0.9); o.set({ roll: 0, open: 1.3 }); for (const [x, yy] of [[-1, 0], [1, 0], [0, -1]]) { o.look(x, yy); yield* o.wait(0.45); }
  o.set({ sq: 0.35, open: 0.1 }); yield* o.wait(0.45); o.set({ sq: 0, dim: 1.2, flame: 1.7, open: 1.2, veil: 0.8 }); o.kick('sq', -9); o.kick('flame', 9); o.flash = 0.9; o.onKnock(); o.tint('fier', 8); o.kick('shake', 80); o.ring(cx, y - 40, 420 * k, 1.1, 5); o.burst(46, 330, { r: 3 }); o.look(0, 0); yield* o.wait(0.4);
  o.set({ smile: 1 }); o.fork(o.spin(1, 0.6)); o.say('Bon anniversaire.', cx, Y(560)); yield* o.wait(1.6); o.set({ flame: 1.1, smile: 0, dim: 1 }); yield* o.toucher(2);
}

function* mois(o: Vie, a: Args): Play {
  const { cx, k, Y } = cadre(o), y = Y(340), R = 128 * k, p = (q: number): [number, number] => { const an = -Math.PI / 2 + q * TAU; return [cx + Math.cos(an) * R, y + Math.sin(an) * R]; }; o.large = true; o.set({ veil: 0.9 }); const m = (o.deco.mois = { x: cx, y, r: R, n: 0 });
  yield* o.flyTo(...p(0), 0.6, 40, 26 * k); yield* o.path(3.4, (q) => { const n = Math.min(30, Math.floor(q * 30) + 1); if (n !== m.n) { m.n = n; o.ring(...p((n - 1) / 30), 16, 0.4, 1.4); } const an = q * TAU; o.look(Math.cos(an), Math.sin(an)); return p(q); }, E.sin);
  yield* o.hop(cx, y, 60 * k, 0.45, { r: 58 * k, soft: true }); o.flash = 0.5; o.onKnock(); o.ring(cx, y, 260 * k, 1, 4); o.burst(24, 240); o.set({ smile: 1, flame: 1.3 }); o.look(0, 0); o.say(a.text ?? 'Un mois ensemble. Tu n\'es plus le même. Moi si, c\'est le contrat.', cx, Y(535)); yield* o.wait(2.2); o.set({ smile: 0, flame: 1 }); yield* o.toucher(2.6);
}

export const SOIR = ['Bien', 'Moyenne', 'Dure'], SEANCE = ['Facile', 'Juste bien', 'Trop dure'];
/** Une question, trois réponses. Après une journée dure, il propose deux respirations. */
function* soir(o: Vie): Play {
  const { cx, k, Y } = cadre(o), y = Y(330), ly = Y(455), by = Y(560); yield* entrer(o, y, 58 * k); o.set({ roll: 0.14 }); o.say('Alors, cette journée ?', cx, ly); yield* o.wait(0.9); o.set({ roll: 0 }); yield* o.demander(SOIR, by); o.say(''); if (o.answer < 0) return; yield* recevoir(o, by);
  if (o.answer === 0) { o.tint('fier'); o.set({ smile: 1, flame: 1.35 }); yield* o.hop(cx - 75 * k, y, 80 * k, 0.4, { pre: 0.1 }); o.fork(o.spin(1, 0.45)); yield* o.hop(cx + 75 * k, y, 120 * k, 0.5, { pre: 0.08 }); yield* o.hop(cx, y, 70 * k, 0.38, { pre: 0.06 }); o.burst(16, 200); yield* o.talkFor('Je la garde de côté, celle-là.', 1.4, cx, ly); }
  if (o.answer === 1) { for (const s of [1, -1]) { o.set({ roll: s * 0.2 }); o.look(s * 0.8, -0.5); yield* o.wait(0.55); } o.set({ roll: 0 }); o.look(0, 0); yield* o.talkFor('Moyenne et terminée, ça compte aussi.', 1.2, cx, ly); yield* o.nod(2, 0.5); }
  if (o.answer === 2) {
    o.tint('inquiet'); o.set({ lidA: -0.7, open: 1, r: 74 * k, veil: 0.95, flame: 0.8 }); yield* o.talkFor('Viens, on souffle deux fois.', 0.8, cx, Y(540)); o.say(''); o.set({ lidA: 0, lidH: 0.3 }); yield* o.wait(0.3); const s = (o.deco.souffle = { x: cx, y, k: 0 });
    for (let n = 0; n < 2; n++) { o.show({ big: 'Inspire', y: Y(560) }); yield* o.tw(3, (q) => { s.k = q; o.set({ puff: lerp(-0.6, 2.4, q), flame: lerp(0.7, 1.15, q) }); }, E.sin); o.show({ big: 'Souffle', y: Y(560) }); yield* o.tw(4, (q) => { s.k = 1 - q; o.set({ puff: lerp(2.4, -0.6, q), flame: lerp(1.15, 0.7, q) }); }, E.sin); }
    o.show(null); o.deco.souffle = undefined; o.tint('ok', 1.5); o.set({ puff: 0, flame: 1, lidH: 0, r: 58 * k }); yield* o.talkFor('Voilà. Demain, je te laisse démarrer tranquille.', 1.4, cx, ly);
  }
  o.say(''); o.set({ smile: 0, lidH: 0.45 }); yield* o.wait(0.5);
}

/** Ton ressenti change vraiment la charge proposée la fois suivante (voir `makeItem`). */
function* seance(o: Vie, a: Args): Play {
  const { cx, k, Y } = cadre(o), y = Y(400), ly = Y(505), by = Y(600), kg0 = a.kg; yield* entrer(o, y, 52 * k); o.set({ band: 1, roll: -0.14 }); o.say(a.text ?? 'Ta séance d\'hier, tu l\'as sentie comment ?', cx, ly); yield* o.wait(1.1); o.set({ roll: 0 }); yield* o.demander(SEANCE, by); o.say(''); if (o.answer < 0) return; yield* recevoir(o, by);
  const s = a.suites?.[o.answer], to = s?.kg ?? null; let shown = NaN; o.look(0, -1); o.set({ pitch: -0.2 });
  if (kg0 && to) { const label = `${a.name}, la prochaine fois`, put = (v: number) => { if (v !== shown) { shown = v; o.show({ big: kgText(v), small: label, y: Y(190) }); } }; put(kg0); yield* o.wait(0.5); yield* o.tw(0.8, (q) => put(q >= 1 ? to : Math.round(lerp(kg0, to, q) * 2) / 2)); }
  if (o.answer === 0) { o.set({ flame: 1.4, lidA: 0.6, lidH: 0.1 }); o.kick('sq', -6); o.burst(12, 180); }
  if (o.answer === 1) { yield* o.nod(2, 0.5); o.set({ smile: 1 }); }
  if (o.answer === 2) { o.tint('inquiet'); o.set({ lidA: -0.6, sq: 0.12 }); yield* o.wait(0.3); o.tint('ok', 2); }
  o.look(0, 0); o.set({ pitch: 0 }); o.say(s?.text ?? 'C\'est noté.', cx, ly); yield* o.wait(1.6); o.set({ smile: 0, lidA: 0, lidH: 0, sq: 0 }); yield* o.toucher(2.4);
}

/** Il t'écrit quelques lignes avec sa lumière, puis signe. */
function* mot(o: Vie, a: Args): Play {
  const { W, cx, k, Y } = cadre(o), L = a.lignes ?? [], x0 = 34, dy = 44, top = Y(170), lw = W - 2 * x0; o.large = true; o.set({ veil: 0.94 }); const done: string[] = [], taille = Math.min(21, lw / (Math.max(1, ...L.map((l) => l.length)) * 0.54)), per = taille * 0.5;
  for (let i = 0; i < L.length; i++) {
    const y = top + i * dy + 16, words = L[i].split(' '), w = Math.min(lw, L[i].length * per); let n = 0; done.push('');
    if (!i) yield* o.flyTo(x0 - 6, y, 0.6, 40, 15); else { const xa = o.v('x'), ya = o.v('y'); yield* o.path(0.3, (q) => [lerp(xa, x0 - 6, q), lerp(ya, y, q) - Math.sin(q * Math.PI) * 14], E.io); }
    o.look(0.9, 0.2); yield* o.path(Math.max(0.35, w / 270), (q) => { const m = Math.min(words.length, Math.ceil(q * words.length)); if (m !== n) { n = m; done[i] = words.slice(0, m).join(' '); o.show({ lignes: [...done], y: top, taille }); } if (o.rnd() < 0.2) o.spark(x0 + w * q, y + 8, o.range(0, TAU), 20, { m: 0.5, r: 1, g: 20 }); return [x0 + w * q + 14, y + Math.sin(q * w * 0.16) * 2.6]; });
  }
  yield* o.hop(cx, Math.min(Y(660), top + L.length * dy + 90), 60 * k, 0.5, { r: 34 * k, soft: true }); o.look(0, -0.8); yield* o.wait(0.5); o.look(0, 0); o.set({ smile: 1 }); o.kick('sq', 4); yield* o.wait(1); o.set({ smile: 0 }); yield* o.toucher(25);
}

// ───────── petites scènes, dans la bande du bas : la page reste utilisable ─────────
const pose = (o: Vie, r = 32) => ({ x: o.lieu.W * 0.36, y: o.lieu.floor - r, r });
function* venir(o: Vie, r = 32, h = 55): Play { const p = pose(o, r); yield* o.hop(p.x, p.y, h, 0.45, { r }); }
/** Une phrase au-dessus de sa flamme, le temps de la lire. */
function* dire(o: Vie, text = '', more = 1.8): Play { if (text) yield* o.talkFor(text, more, o.lieu.W * 0.36, o.lieu.floor - 32 * 4.2); }

const petits: Record<Petit, (o: Vie, a: Args) => Play> = {
  *lever(o, a) {
    yield* venir(o); o.set({ open: 0.02, flame: 0.6, dim: 0.75 }); yield* o.wait(0.4); o.set({ open: 0.4 }); yield* o.wait(0.35); o.set({ open: 0.02 }); yield* o.wait(0.4); o.set({ open: 0.5, lidH: 0.3 }); yield* o.wait(0.3); o.set({ sq: 0.34, open: 0.05 }); yield* o.wait(0.5);
    o.set({ sq: -0.34, puff: 0.6, flame: 1.4, dim: 1, lidH: 0 }); yield* o.wait(0.7); o.set({ sq: 0, puff: 0, open: 1.1, flame: 1 }); o.kick('sq', 5); o.burst(8, 130); o.blink(); yield* o.shakeHead(2, 0.4); yield* dire(o, a.text);
  },
  *matin(o, a) { yield* venir(o); yield* o.nod(2); o.set({ smile: 1 }); o.fork(o.tw(1, (k) => { if (k >= 1) o.set({ smile: 0 }); })); yield* dire(o, a.text); },
  *midi(o, a) { yield* venir(o); o.set({ open: 1.15 }); const p = pose(o); yield* o.hop(p.x, p.y, 46, 0.42); o.look(0, 0.9); yield* o.wait(0.6); o.look(0, 0); o.fork(o.nod(1)); yield* dire(o, a.text); },
  *pause(o, a) { yield* venir(o); o.set({ lidH: 0.22 }); o.say(a.text ?? '', o.lieu.W * 0.36, o.lieu.floor - 134); for (const s of [-1, 1, -1, 1]) { o.set({ roll: s * 0.12 }); yield* o.wait(0.8); } },
  *determine(o, a) {
    yield* venir(o); const p = pose(o); o.set({ band: 1, lidA: 0.9, lidH: 0.14, flame: 1.35, glow: 1.4 }); o.kick('sq', 5); yield* o.wait(0.4); for (let i = 0; i < 4; i++) yield* o.hop(p.x + (i % 2 ? -30 : 30), p.y, 40, 0.3, { pre: 0.06 }); yield* o.hop(p.x, p.y, 40, 0.3, { pre: 0.06, r: 38 });
    o.fork((function* () { for (let i = 0; i < 3; i++) { o.set({ puff: 0.6 }); yield* o.wait(0.2); o.set({ puff: 0 }); yield* o.wait(0.2); } })()); yield* dire(o, a.text); if (!o.bandana) o.set({ band: 0 });
  },
  *fatigue(o, a) { yield* venir(o); o.tint('eteint', 1.6); o.set({ flame: 0.6, dim: 0.75, lidH: 0.5, sq: 0.12 }); yield* o.wait(0.7); o.set({ puff: 1.3, open: 0.12, lidH: 0, pitch: -0.35 }); yield* o.wait(1.2); o.set({ puff: -0.4, pitch: 0.2, open: 1, lidH: 0.55 }); yield* o.wait(0.6); yield* dire(o, a.text, 1.2); o.say(''); o.set({ puff: 0, pitch: 0.7, open: 0.04, roll: 0.22 }); yield* o.wait(1.1); o.set({ pitch: 0, open: 1.2, lidH: 0, roll: 0 }); o.kick('sq', -3); yield* o.wait(0.5); },
  *nuit(o, a) { yield* venir(o); o.tint('eteint', 3); o.set({ open: 0.02, flame: 0.5, dim: 0.6, pitch: 0.6, roll: 0.14 }); for (let i = 0; i < 2; i++) { o.set({ puff: 0.8 }); yield* o.wait(1.4); o.set({ puff: -0.2 }); yield* o.wait(1.4); } o.tint('ok', 6); o.set({ open: 1.4, roll: 0, pitch: 0, dim: 0.9, flame: 1.2, puff: 0 }); o.kick('sq', -6); o.look(0, 0); yield* o.wait(0.6); o.set({ lidH: 0.45, open: 1, flame: 0.8 }); yield* dire(o, a.text); },
  *fier(o, a) { yield* venir(o); o.tint('fier'); o.set({ sq: 0.2 }); yield* o.wait(0.2); o.set({ sq: 0, puff: 1.1, pitch: -0.35, flame: 1.35, glow: 1.4, smile: 1 }); o.look(0, -0.2); o.say(a.text ?? '', o.lieu.W * 0.36, o.lieu.floor - 146); for (const s of [1, -1, 1]) { o.set({ yaw: s * 0.45, roll: s * 0.06 }); yield* o.wait(1.05); o.kick('sq', 3); } },
  *inquiet(o, a) { yield* venir(o); o.tint('inquiet'); o.set({ lidA: -0.8, flame: 0.78, sq: 0.07 }); for (const s of [-1, 1]) { o.look(s * 0.7, 0.4); yield* o.wait(0.6); } o.look(0, 0); o.set({ r: 38, roll: 0.13 }); yield* dire(o, a.text); o.set({ trem: 0.35 }); yield* o.wait(0.4); o.set({ trem: 0 }); },
  *detendu(o, a) { yield* venir(o); const p = pose(o); o.set({ lidH: 0.4, flame: 0.85 }); o.say(a.text ?? '', p.x + 20, o.lieu.floor - 176); yield* o.tw(6.2, (k) => { const q = k * TAU, e = Math.min(1, k * 5, (1 - k) * 5); o.set({ x: p.x + Math.sin(q) * 46, y: p.y - e * (24 + Math.sin(q * 2) * 11), roll: Math.sin(q + 0.6) * 0.2 * e }); o.look(Math.sin(q) * 0.4, -0.2); }, E.lin); },
  *complice(o, a) { yield* venir(o); const p = pose(o); o.tint('doux'); o.set({ roll: 0.24 }); o.look(1, -0.2); yield* o.wait(0.7); o.look(0, 0); o.say(a.text ?? '', p.x, o.lieu.floor - 146); yield* o.wait(0.5); o.set({ winkR: 1, r: 38 }); o.kick('sq', 3); yield* o.wait(0.7); o.set({ winkR: 0, r: 32 }); for (let i = 0; i < 2; i++) { o.set({ x: p.x + 14 }); yield* o.wait(0.12); o.set({ x: p.x }); yield* o.wait(0.18); } yield* o.wait(1.4); },
  *plat(o, a) {
    const cs = a.couleurs?.length ? a.couleurs : ([[224, 82, 63], [242, 160, 61], [95, 178, 106]] as RGB[]), x = o.lieu.W * 0.36, r = 32, y = o.lieu.floor - 92; o.set({ r }); yield* o.hop(x, y, 50, 0.45, { r, soft: true });
    const as = (o.deco.assiette = { x, y: o.lieu.floor - 22, k: 0, mets: cs.map((q, i) => ({ col: q, a: (i / cs.length) * TAU, k: 0 })) }); o.deco.gouts = cs; o.fork(o.tw(0.7, (k) => { as.k = k; }, E.out)); o.look(0, 1); yield* o.wait(0.45); o.set({ open: 1.45, pitch: 0.3 }); o.kick('sq', -5); o.kick('flame', 6); yield* o.wait(0.6); o.look(0, 0); yield* o.wait(0.3); o.look(0, 1); o.set({ trem: 0.5 }); yield* o.wait(0.5); o.set({ trem: 0, open: 1.2 });
    for (const f of as.mets) { yield* o.tw(0.36, (k) => { f.k = k; }, E.in); o.belly = Math.min(1, o.belly + 1 / cs.length); o.kick('sq', 3.4); } o.fork(o.tw(0.3, (k) => { as.k = 1 - k; })); o.set({ pitch: 0, open: 0.02, puff: 1.4 }); o.look(0, 0); yield* o.wait(0.7);
    o.set({ puff: 0.2, smile: 1, flame: 1.4 }); o.kick('sq', 5); for (let i = 0; i < 20; i++) o.spark(x, y - r, -Math.PI / 2 + o.range(-0.9, 0.9), o.range(80, 220), { col: cs[i % cs.length], r: o.range(1.2, 2.6) }); for (const s of [-1, 1, -1]) { o.set({ roll: s * 0.28, x: x + s * 12 }); o.kick('sq', 3); yield* o.wait(0.22); } o.set({ roll: 0, x });
    yield* o.talkFor(a.text ?? 'Voilà une assiette qui me parle.', 1.4, x, y - r * 3.1); const b = o.belly; yield* o.tw(0.6, (k) => { o.belly = b * (1 - k); });
  },
  *boude(o, a) {
    yield* venir(o); const p = pose(o), ly = o.lieu.floor - 134; yield* o.talkFor(a.text ?? 'Petit-déjeuner sauté ?', 0.6, p.x, ly); o.look(0.8, -0.6); yield* o.wait(0.4); o.say(''); o.set({ flame: 0.8, puff: 0.5 }); o.kick('sq', 4); yield* o.tw(0.55, (k) => o.snap({ yaw: k * Math.PI })); o.set({ sq: 0.08 }); yield* o.wait(0.9); // il tourne le dos
    yield* o.talkFor('Je ne boude pas.', 0.5, p.x, ly); o.say(''); o.set({ yaw: Math.PI - 1.75, lidH: 0.3 }); o.look(-1, 0); yield* o.wait(0.7); o.set({ yaw: Math.PI }); yield* o.wait(0.8); o.set({ yaw: 0, puff: 0, sq: 0, lidH: 0, flame: 1 }); o.look(0, 0); yield* o.wait(0.5); o.set({ smile: 1, roll: 0.14 }); yield* o.talkFor('Si tu as juste oublié de le noter, c\'est encore possible.', 1.2, p.x, ly);
  },
  *derniere(o, a) { yield* venir(o); const p = pose(o), ly = o.lieu.floor - 146; o.set({ band: 1 }); yield* o.talkFor(a.text ?? '', 0.8, p.x, ly); o.look(1, 0); o.set({ lidH: 0.35, yaw: 0.5 }); yield* o.wait(0.9); o.look(0, 0); o.set({ yaw: 0, r: 40, winkL: 1, lidH: 0 }); o.kick('sq', 3); yield* o.talkFor('Et c\'était « la dernière » à chaque fois.', 1, p.x, ly); o.set({ winkL: 0, r: 32 }); yield* o.nod(2); if (!o.bandana) o.set({ band: 0 }); },
};
export const moments: Record<Moment, (o: Vie, a: Args) => Play> = { record, serie, retour, souvenir, noel, anniversaire, mois, soir, seance, mot, ...petits };
