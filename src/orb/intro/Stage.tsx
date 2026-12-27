import React, { memo, useMemo } from 'react';
import { Image, ImageStyle, StyleSheet, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Canvas, Picture, createPicture } from '@shopify/react-native-skia';
import { DIVE, FX, LETTERS, NEAR, PLANTS, Placed, STEM, Sprite } from './art';
import { BIRTH, BOX, CX, CY, Kit, MELT, OS, SHARP, back, bump, cl, drawOlos, io, mix, out, seg } from './film';

/** Géométrie de l'écran : `top` = place de la cloche mesurée sur l'accueil ; x, y, size = place finale d'Olos. */
export interface Frame { W: number; H: number; top: number; x: number; y: number; size: number }
type Time = SharedValue<number>;

const DEPTH = 1500; // hauteur de jungle traversée
const NAME_Y = 575, AB = 4.95; // ligne du nom ; instant où H et M s'effacent
const PHI = Math.PI / 3 / 16; // une pose de la planche du cristal
const SCENE = { fond: require('../../../assets/intro/intro-jungle.webp'), canopee: require('../../../assets/intro/intro-canopee.webp'), canopeeLit: require('../../../assets/intro/intro-canopee-lit.webp'), socle: require('../../../assets/intro/intro-socle.webp'), verre: require('../../../assets/intro/intro-verre.webp'), verreLit: require('../../../assets/intro/intro-verre-lit.webp'), lianes: require('../../../assets/intro/intro-lianes.webp') };
/** Toutes les images du film : SplashSerre attend qu'elles soient chargées et les pose une fois sous le noir. */
export const IMAGES: number[] = [...Object.values(SCENE), ...[...PLANTS, ...STEM, ...DIVE, ...NEAR, ...Object.values(FX), ...Object.values(LETTERS).flatMap((l) => [l.plain, l.glow])].map((s) => s.src)];

const word = (w: string) => { const a = [...w]; let x = CX - a.reduce((s, ch) => s + LETTERS[ch].adv + 8, -8) / 2; return a.map((ch) => { const c = x + LETTERS[ch].adv / 2; x += LETTERS[ch].adv + 8; return c; }); };
const HX = word('HOLMOS');

// ───────── mouvements (fil d'interface) : chaque valeur ne dépend que de `t` ─────────
/** Ce qu'il reste à descendre. */
const dive = (t: number) => { 'worklet'; return DEPTH * (1 - io(seg(t, 0.1, 2.05))); };
const shard = (t: number, sky: number) => {
  'worklet';
  const lead = bump(t, 0.1, 2.05), u = t - 2;
  return {
    x: CX + (1 - out(seg(t, 0.2, 2))) * 70 * Math.cos(t * 2.1), y: mix(-70 + sky, CY, out(seg(t, 0.15, 0.9))) + 70 * lead, lead,
    tilt: 28 * (1 - io(seg(t, 0.9, 2))) + (u > 0 ? 7.4 * Math.exp(-2.6 * u) * Math.sin(6.5 * u) : 0),
  };
};
const olosAt = (t: number, g: Frame) => {
  'worklet';
  const k = g.W / 390, f = seg(t, 7.65, 8.5), go = io(f);
  let pulse = 0; for (let i = 0; i < 4; i++) pulse += 0.55 * bump(t, 7.02 + i * 0.1, 7.32 + i * 0.1);
  pulse = Math.min(1, pulse);
  return {
    x: mix(CX, (g.x - g.W / 2) / k + CX, go) - 46 * Math.sin(Math.PI * go), pulse, lean: -20 * Math.sin(Math.PI * f),
    y: mix(CY + 4, (g.y - (g.top - 80 * k)) / k, go) - 34 * Math.sin(Math.PI * Math.min(1, go * 1.4)) + 3 * Math.sin(t * 1.8) * seg(t, 6.6, 7) * (1 - go),
    s: (mix(OS, g.size / k, go) * (1 + 0.08 * pulse)) / OS,
  };
};

// ───────── briques ─────────
/** Pose une image par son point d'attache (en 0, 0) : `transform` la déplace ensuite, tourne et grandit autour de ce point. */
const at = (s: Sprite): ImageStyle => ({ position: 'absolute', left: -s.w / 2, top: -s.h / 2, width: s.w, height: s.h });
const pin = (s: Sprite, x: number, y: number, a: number, kx = 1, ky = kx) => { 'worklet'; return [{ translateX: x }, { translateY: y }, { rotate: `${a}deg` }, { scaleX: kx }, { scaleY: ky }, { translateX: s.w / 2 - s.ox }, { translateY: s.h / 2 - s.oy }]; };
// resizeMethod "scale" : l'image garde sa taille d'origine, donc une seule version en mémoire, celle déjà chargée sous le noir
const Pic = ({ src, style }: { src: number; style: any }) => <Animated.Image source={src} fadeDuration={0} resizeMethod="scale" resizeMode="stretch" style={style} />;
const band = (y: number, h: number): ImageStyle => ({ position: 'absolute', left: 0, top: y, width: 390, height: h });
const Still = ({ s }: { s: Placed }) => <Image source={s.src} fadeDuration={0} resizeMethod="scale" resizeMode="stretch" style={[at(s), { transform: pin(s, s.x, s.y, s.a) }]} />;

/** Un rideau de feuilles : un seul déplacement pour tout le groupe. Hors champ dès que la descente est finie. */
function Curtain({ t, items, z }: { t: Time; items: Placed[]; z: number }) {
  const st = useAnimatedStyle(() => ({ opacity: t.value < 2.1 ? 1 : 0, transform: [{ translateY: (dive(t.value) - DEPTH) * z }] }));
  return <Animated.View style={[ss.origin, st]}>{items.map((s) => <Still key={s.src} s={s} />)}</Animated.View>;
}
function Plant({ t, s }: { t: Time; s: Placed }) {
  const st = useAnimatedStyle(() => {
    const v = cl((seg(t.value, 2.15, 3.55) - s.d!) / 0.6), e = back(v);
    return { opacity: cl(v * 5), transform: pin(s, s.x, s.y + (s.y < 390 ? (403 - s.y) * (1 - out(v)) : 0), s.a + s.s! * (1 - e) * 26, Math.max(0.02, e)) };
  });
  return <Pic src={s.src} style={[at(s), st]} />;
}
function Stem({ t, s }: { t: Time; s: (typeof STEM)[number] }) {
  const st = useAnimatedStyle(() => { const e = out(cl((seg(t.value, 2.15, 3.55) - s.d) / 0.5)); return { opacity: e > 0 ? 1 : 0, transform: pin(s, s.x, s.y, 0, Math.max(0.02, e)) }; });
  return <Pic src={s.src} style={[at(s), st]} />;
}
/** La cloche, déposée du bas vers le haut par un anneau de lumière. */
function Glass({ t }: { t: Time }) {
  // la fenêtre monte et son contenu descend d'autant : la cloche reste en place, seule sa partie déjà déposée se voit
  const hide = (v: number) => { 'worklet'; const up = io(seg(v, 2.2, 3.15)); return up < 1 ? mix(328, 17, up) : 0; };
  const win = useAnimatedStyle(() => ({ opacity: t.value > 2.2 ? 1 : 0, transform: [{ translateY: hide(t.value) }] }));
  const inner = useAnimatedStyle(() => ({ transform: [{ translateY: -hide(t.value) }] }));
  const lit = useAnimatedStyle(() => ({ opacity: 0.75 * (1 - seg(t.value, 2.9, 3.6)) }));
  const ring = useAnimatedStyle(() => {
    const up = io(seg(t.value, 2.2, 3.15)), y = mix(408, 97, up), hw = y > 264 ? 1 : Math.sqrt(Math.max(0, 1 - ((264 - y) / 167) ** 2));
    return { opacity: up > 0 && up < 1 ? 0.5 + 0.5 * Math.sin(Math.PI * up) : 0, transform: pin(FX.ring, CX, y, 0, Math.max(0.01, hw)) };
  });
  return (<>
    <Animated.View style={[band(80, 330), { overflow: 'hidden' }, win]}><Animated.View style={[StyleSheet.absoluteFill, inner]}>
      <Image source={SCENE.verre} fadeDuration={0} resizeMethod="scale" resizeMode="stretch" style={band(0, 330)} />
      <Pic src={SCENE.verreLit} style={[band(0, 330), lit]} />
    </Animated.View></Animated.View>
    <Pic src={FX.ring.src} style={[at(FX.ring), ring]} />
  </>);
}
/** L'éclat : un vrai volume qui tourne (planche de 16 poses), sa traînée, puis la chauffe à blanc avant qu'il ne fonde. */
function Crystal({ t, sky }: { t: Time; sky: number }) {
  const box = useAnimatedStyle(() => {
    const v = t.value;
    if (v >= MELT) { const re = seg(v, 7.5, 8.4); return { opacity: cl(re * 3), transform: [{ translateX: CX }, { translateY: CY }, { rotate: '0deg' }, { scale: Math.max(0.01, back(re)) }] }; }
    const p = shard(v, sky), hot = io(seg(v - BIRTH, 0, 0.6));
    return { opacity: 1, transform: [{ translateX: p.x }, { translateY: p.y }, { rotate: `${p.tilt}deg` }, { scale: mix(1.25, 1, io(seg(v, 1, 2))) * (1 + 0.05 * hot) }] };
  });
  const turn = useAnimatedStyle(() => {
    const v = t.value, phi = v >= MELT ? Math.PI * (1 - out(seg(v, 7.5, 8.4))) : Math.PI * 3 * (1 - out(seg(v, 0.2, 3.4)));
    return { transform: [{ translateX: -36 * (Math.round(phi / PHI) % 16) }] };
  });
  const hot = useAnimatedStyle(() => ({ opacity: t.value < MELT ? 0.92 * io(seg(t.value - BIRTH, 0, 0.6)) : 0 }));
  const trail = useAnimatedStyle(() => {
    const v = t.value, a = 0.6 * (1 - seg(v, 1.3, 2.1)); if (a <= 0) return { opacity: 0, transform: pin(FX.trail, 0, 0, 0) };
    const p = shard(v, sky), dx = 1.6 * p.tilt * p.lead, dy = 260 * p.lead + 40;
    return { opacity: a, transform: pin(FX.trail, p.x, p.y, (Math.atan2(dx, dy) * 180) / Math.PI, 1, Math.hypot(dx, dy) / 100) };
  });
  return (<>
    <Pic src={FX.trail.src} style={[at(FX.trail), trail]} />
    <Animated.View style={[{ position: 'absolute', left: -70, top: -70, width: 140, height: 140 }, box]}>
      <Halo src={FX.violet.src} x={70} y={70} r={70} a={0.42} /><Halo src={FX.white.src} x={70} y={70} r={26} a={0.35} />
      <View style={{ position: 'absolute', left: 52, top: 34, width: 36, height: 72, overflow: 'hidden' }}><Pic src={FX.crystal.src} style={[{ position: 'absolute', left: 0, top: 0, width: FX.crystal.w, height: 72 }, turn]} /></View>
      <Pic src={FX.hot.src} style={[{ position: 'absolute', left: 52, top: 34, width: 36, height: 72 }, hot]} />
    </Animated.View>
  </>);
}
const Halo = ({ src, x, y, r, a }: { src: number; x: number; y: number; r: number; a: number }) => <Image source={src} fadeDuration={0} resizeMethod="scale" resizeMode="stretch" style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, opacity: a }} />;
/** Lueurs du décor, autour du point où l'éclat se pose. */
function Lights({ t }: { t: Time }) {
  const ambient = useAnimatedStyle(() => ({ opacity: 0.3 * io(seg(t.value, 1.5, 2.4)) }));
  const flash = useAnimatedStyle(() => {
    const v = t.value;
    if (v < BIRTH) { const q = seg(v, 2, 2.9); return { opacity: v > 2 ? (1 - q) * 0.35 : 0, transform: [{ scale: (50 + 110 * out(q)) / 160 }] }; }
    return { opacity: v < MELT ? 0.5 * io(seg(v - BIRTH, 0, 0.6)) : 0.5 * (1 - seg(seg(v - BIRTH, 0.35, 1.45), 0, 0.45)), transform: [{ scale: 0.5 }] };
  });
  return (<>
    <Pic src={FX.violet.src} style={[{ position: 'absolute', left: CX - 330, top: CY - 330, width: 660, height: 660 }, ambient]} />
    <Pic src={FX.white.src} style={[{ position: 'absolute', left: CX - 160, top: CY - 160, width: 320, height: 320 }, flash]} />
  </>);
}
/** Olos : un petit canevas à sa taille, que la vue déplace et agrandit. Vide tant que le cristal n'a pas fondu. */
function Born({ t, on, kit, k, frame }: { t: Time; on: SharedValue<boolean>; kit: Kit; k: number; frame: SharedValue<Frame> }) {
  const u = OS / 200, w = BOX.w * u, h = BOX.h * u, px = u * k * SHARP, dx = (BOX.x + BOX.w / 2 - 100) * u, dy = (BOX.y + BOX.h / 2 - 122) * u;
  // avant le départ, il est dessiné une fois sous le noir : ses dégradés sont prêts quand il naît
  const picture = useDerivedValue(() => { const v = on.value ? Math.max(MELT, t.value) : 7.4; return createPicture((c) => { 'worklet'; if (v > MELT) drawOlos(c, kit, v, px); }); });
  const st = useAnimatedStyle(() => { const o = olosAt(t.value, frame.value); return { opacity: !on.value || t.value > MELT ? 1 : 0, transform: [{ translateX: o.x }, { translateY: o.y }, { rotate: `${o.lean}deg` }, { scale: o.s / k / SHARP }, { translateX: dx * k * SHARP }, { translateY: dy * k * SHARP }] }; });
  const halo = useAnimatedStyle(() => { const v = t.value; if (v <= MELT) return { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] }; const o = olosAt(v, frame.value); return { opacity: Math.min(1, 0.6 + 0.35 * o.pulse) * cl((v - MELT) / 0.15), transform: [{ translateX: o.x }, { translateY: o.y }, { scale: o.s * ((88 + 4 * Math.sin(v * 2)) / 92) * (1 + 0.25 * o.pulse) }] }; });
  const r = 92 * u, cw = w * k * SHARP, ch = h * k * SHARP;
  return (<>
    <Pic src={FX.violet.src} style={[{ position: 'absolute', left: -r, top: -r, width: 2 * r, height: 2 * r }, halo]} />
    <Animated.View style={[{ position: 'absolute', left: -cw / 2, top: -ch / 2, width: cw, height: ch }, st]}><Canvas style={{ width: cw, height: ch }}><Picture picture={picture} /></Canvas></Animated.View>
  </>);
}
/** Une lettre : gravée par un reflet, tenue ; H et M s'effacent, O-L-O-S montent entourer Olos puis se fondent en lui. */
function Letter({ t, i }: { t: Time; i: number }) {
  const l = LETTERS['HOLMOS'[i]], x = HX[i], keep = i === 0 || i === 3 ? -1 : i < 3 ? i - 1 : i - 2;
  const pose = (v: number) => {
    'worklet';
    const sweep = mix(HX[0] - 60, HX[5] + 90, io(seg(v, 3.2, 4))), q = (sweep - x) / 60, a = cl(q), shine = q > 0 ? 0.8 * Math.exp(-(((q - 0.7) * 1.1) ** 2)) : 0;
    if (keep < 0) { const o = seg(v, AB, AB + 0.6); return { a: a * (1 - o), g: o > 0 ? 0 : a * shine, x, y: NAME_Y - 17 + 8 * o ** 3, r: 0, s: 1 }; }
    const go = io(seg(v, AB + 0.3 + keep * 0.04, AB + 1.25 + keep * 0.04)), an = ((90 + (1.5 - keep) * 20.5) * Math.PI) / 180, j = seg(v, 6.75 + keep * 0.1, 7.12 + keep * 0.1) ** 3, al = a * (1 - seg(j, 0.85, 1));
    return { a: al, g: al * Math.max(shine, 0.75 * seg(v, AB, AB + 0.5)), x: mix(mix(x, CX + Math.cos(an) * 104, go), CX, j), y: mix(mix(NAME_Y - 17, CY - 2 + Math.sin(an) * 104, go) + 6 * Math.sin(Math.PI * go), CY, j), r: (1.5 - keep) * 20.5 * go, s: mix(1, 0.86, go) * (1 - 0.78 * j) };
  };
  // une seule pose par image pour les deux dessins de la lettre (avant : calculée deux fois)
  const now = useDerivedValue(() => pose(t.value));
  const plain = useAnimatedStyle(() => { const p = now.value; return { opacity: p.a, transform: pin(l.plain, p.x, p.y, p.r, p.s) }; });
  const glow = useAnimatedStyle(() => { const p = now.value; return { opacity: p.g, transform: pin(l.glow, p.x, p.y, p.r, p.s) }; });
  return <><Pic src={l.plain.src} style={[at(l.plain), plain]} /><Pic src={l.glow.src} style={[at(l.glow), glow]} /></>;
}
function Tag({ t }: { t: Time }) {
  const st = useAnimatedStyle(() => ({ opacity: seg(t.value, 3.95, 4.4) * (1 - seg(t.value, 4.8, 5.15)) }));
  return <Pic src={FX.tag.src} style={[at(FX.tag), { left: CX - FX.tag.w / 2, top: NAME_Y + 20 - FX.tag.h / 2 }, st]} />;
}

/** Le décor et les acteurs de l'intro. `t` = secondes du film, `on` = le film est parti. */
export const Stage = memo(function Stage({ t, on, kit, W, H, top, frame }: { t: Time; on: SharedValue<boolean>; kit: Kit; W: number; H: number; top: number; frame: SharedValue<Frame> }) {
  const k = W / 390, sy = top - 80 * k, sky = -sy / k; // repère de la cloche : écran = (x·k, y·k + sy)
  const cover = Math.max(W / 390, H / 844), ox = (W - 390 * cover) / 2, oy = (H - 844 * cover) / 2; // même cadrage que le décor de l'accueil
  const pivot = (CY + 30) * k + sy - H / 2, bottom = (H - sy) / k - 844;
  // une horloge par partie du film : arrêtée hors de son passage, elle ne réveille aucun calcul
  const fall = useDerivedValue(() => Math.min(3.7, t.value)), name = useDerivedValue(() => Math.max(3.1, Math.min(7.7, t.value)));
  const curtains = useMemo(() => [[0, 3, 6], [1, 4, 7], [2, 5]].map((a) => a.map((i) => DIVE[i])), []);

  const zoom = useAnimatedStyle(() => { const v = t.value; return { transform: [{ translateY: pivot }, { scale: 1 + 0.05 * (1 - out(seg(v, 1.2, 2.6))) + 0.26 * (io(seg(v, 4.9, 6.1)) - io(seg(v, 7.35, 8.4))) }, { translateY: -pivot }] }; });
  const far = useAnimatedStyle(() => ({ opacity: mix(0.3, 1, io(seg(fall.value, 1.5, 2.4))), transform: [{ translateY: (dive(fall.value) * 0.42 * k) / cover }] }));
  const ground = useAnimatedStyle(() => ({ transform: [{ translateY: dive(fall.value) }] }));
  const canopy = useAnimatedStyle(() => ({ transform: [{ translateY: (dive(fall.value) * k) / cover }] }));
  const canopyLit = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - seg(fall.value, 1.4, 2.8)) }));
  const vines = useAnimatedStyle(() => ({ opacity: fall.value < 2.05 ? 1 : 0 }));
  const shade = useAnimatedStyle(() => { const p = shard(fall.value, sky); return { opacity: 1 - seg(fall.value, 1.1, 1.9), transform: [{ translateX: p.x }, { translateY: p.y }] }; });
  const near = (v: number, i: number) => { 'worklet'; return { opacity: 0.9 * (1 - seg(v, 7.6, 8.3)), transform: [{ translateX: (i ? 40 : -40) * seg(v, 4.9, 8) }, { translateY: bottom + dive(v) * (1.5 + 0.2 * i) }] }; };
  const near0 = useAnimatedStyle(() => near(t.value, 0)), near1 = useAnimatedStyle(() => near(t.value, 1));

  const back0 = [ss.unit, { height: 844, transform: [{ translateX: ox }, { translateY: oy }, { scale: cover }] }], bell = [ss.unit, { height: 844, transform: [{ translateY: sy }, { scale: k }] }];
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, zoom]}>
        <LinearGradient colors={['#0B0A1A', '#0B1018', '#08110F', '#040607']} locations={[0, 0.35, 0.62, 1]} style={StyleSheet.absoluteFill} />
        <View style={back0}><Pic src={SCENE.fond} style={[band(0, 844), far]} /></View>
        <View style={bell}>
          <Lights t={t} />
          <Animated.View style={[ss.unit, { height: 844 }, ground]}>
            <Image source={SCENE.socle} fadeDuration={0} resizeMethod="scale" resizeMode="stretch" style={band(380, 384)} />
            {STEM.map((s) => <Stem key={s.src} t={fall} s={s} />)}
            {PLANTS.map((s) => <Plant key={s.src} t={fall} s={s} />)}
            <Glass t={fall} />
          </Animated.View>
        </View>
        <View style={back0}><Animated.View style={[ss.unit, { height: 844 }, canopy]}>
          <Pic src={SCENE.lianes} style={[band(-1608, 1550), vines]} />
          <Image source={SCENE.canopee} fadeDuration={0} resizeMethod="scale" resizeMode="stretch" style={band(-150, 450)} />
          <Pic src={SCENE.canopeeLit} style={[band(-150, 450), canopyLit]} />
        </Animated.View></View>
        <View style={bell}>
          <Curtain t={fall} items={curtains[0]} z={0.86} /><Curtain t={fall} items={curtains[1]} z={0.97} /><Curtain t={fall} items={curtains[2]} z={1.09} />
          <Pic src={FX.lantern.src} style={[at(FX.lantern), shade]} />
          <Crystal t={t} sky={sky} />
          <Born t={t} on={on} kit={kit} k={k} frame={frame} />
          <Animated.View style={[ss.origin, near0]}><Still s={NEAR[0]} /></Animated.View>
          <Animated.View style={[ss.origin, near1]}><Still s={NEAR[1]} /></Animated.View>
          <Curtain t={fall} items={NEAR.slice(2)} z={1.9} />
        </View>
      </Animated.View>
      <View style={bell}>{HX.map((_, i) => <Letter key={i} t={name} i={i} />)}<Tag t={name} /></View>
    </View>);
});
const ss = StyleSheet.create({
  unit: { position: 'absolute', left: 0, top: 0, width: 390, transformOrigin: '0 0' },
  origin: { position: 'absolute', left: 0, top: 0, width: 390, height: 844 },
});
