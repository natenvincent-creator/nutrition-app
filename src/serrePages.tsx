import React, { memo } from 'react';
import { Image, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { c, font, useReveal } from './ui';
import { LinearGradient } from 'expo-linear-gradient';
import { useDaylight } from './serre';
import { perf } from './perf';
import { SvgImage } from './SvgImage';
import { SERRE_JOURNAL_SVG, SERRE_JOURNAL_SWAY } from './scenes/serreJournal';

const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };

/** Décor fixe dessiné une fois (les chaînes SVG viennent de scripts/serre/export.py). */
const Scene = memo(({ xml, w, h }: { xml: string; w: number; h: number }) => <SvgImage xml={xml} width={w} height={h} />);

/** La lumière de l'heure (aube rosée, jour clair, crépuscule ambré, nuit violette) traverse la verrière. */
export function DaylightWash({ height }: { height: number }) {
  const d = useDaylight();
  return <LinearGradient pointerEvents="none" colors={[`${d.light}00`, `${d.light}2A`, `${d.light}12`, `${d.light}00`]} locations={[0, 0.16, 0.45, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, height }} />;
}

type SwayItem = { x: number; y: number; bx: number; by: number; bw: number; bh: number; xml?: string; /** Image déjà dessinée (accueil), à la place du dessin SVG. */ src?: number };

/** Un groupe de plantes qui frémit une fois quand la lumière d'Olos arrive, puis s'immobilise (pas d'effet en boucle). */
function Plant({ it, i, k, y0, t }: { it: SwayItem; i: number; k: number; y0: number; t: SharedValue<number> }) {
  const amp = (i % 2 ? -1 : 1) * (2.4 + (i % 3) * 0.8), ph = 0.6 * i;
  const w = it.bw * k, h = it.bh * k;
  const dx = (it.x - it.bx) * k - w / 2, dy = (it.y - it.by) * k - h / 2;
  const st = useAnimatedStyle(() => {
    const s = t.value * 3.2;
    const a = t.value <= 0 || t.value >= 1 ? 0 : amp * Math.exp(-s * 1.4) * Math.sin(s * 7 + ph) * Math.min(1, s * 4);
    return { transform: [{ translateX: dx }, { translateY: dy }, { rotate: `${a}deg` }, { translateX: -dx }, { translateY: -dy }] };
  });
  return (
    <Animated.View pointerEvents="none" renderToHardwareTextureAndroid shouldRasterizeIOS style={[{ position: 'absolute', left: it.bx * k, top: (it.by - y0) * k, width: w, height: h }, st]}>
      {it.src != null ? <Image source={it.src} fadeDuration={0} resizeMode="stretch" style={{ width: w, height: h }} /> : <Scene xml={it.xml!} w={w} h={h} />}
    </Animated.View>);
}
export function Sway({ items, k, y0, v, at = 0.3 }: { items: SwayItem[]; k: number; W?: number; H?: number; y0: number; v: SharedValue<number>; at?: number }) {
  const t = useSharedValue(0);
  const light = perf.light;
  useAnimatedReaction(() => v.value >= at, (on, was) => { if (on && !was && !light) { t.value = 0; t.value = withTiming(1, { duration: 2600, easing: Easing.linear }); } });
  return <>{items.map((it, i) => <Plant key={i} it={it} i={i} k={k} y0={y0} t={t} />)}</>;
}

/** La serre s'éclaire avec la journée : plus tu as mangé, plus la lumière de l'éclat porte loin. */
export function DayGlow({ cx, cy, pct, v }: { cx: number; cy: number; pct: number; v: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({ opacity: (0.08 + 0.5 * Math.min(1, pct)) * Math.min(1, Math.max(0, (v.value - 0.2) / 0.6)) }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - 260, top: cy - 260, width: 520, height: 520 }, st]}>
      <Svg width={520} height={520}><Defs><RadialGradient id="dglow" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#E6DBFF" stopOpacity={0.55} /><Stop offset="0.35" stopColor="#9B7BFF" stopOpacity={0.22} /><Stop offset="1" stopColor="#9B7BFF" stopOpacity={0} /></RadialGradient></Defs><Circle cx={260} cy={260} r={260} fill="url(#dglow)" /></Svg>
    </Animated.View>);
}

/** Cadre commun : le décor passe en plein écran derrière la page, la bande [y0, y0+band] sert de héros. */
export function Stage({ xml, y0, band, full, rref, sway, v, children }: { xml: string; y0: number; band: number; full: number; rref: any; sway?: SwayItem[]; v?: SharedValue<number>; children: (k: number, Y: (y: number) => number, W: number) => React.ReactNode }) {
  const { width: W } = useWindowDimensions();
  const k = W / 390;
  const Y = (y: number) => (y - y0) * k;
  return (
    <View ref={rref} collapsable={false} style={{ width: W, height: band * k, marginHorizontal: -16, marginBottom: 6 }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: full * k }}><Scene xml={xml} w={W} h={full * k} /></View>
      {sway && v && <Sway items={sway} k={k} W={W} H={full * k} y0={y0} v={v} />}
      <DaylightWash height={band * k * 0.8} />
      {children(k, Y, W)}
    </View>);
}

// ───────────── RECHERCHE / FICHE : l'aliment sous la lampe d'Olos ─────────────
/** Bandeau de la paillasse : l'éclat solaire pend dans sa capsule et éclaire le plan de travail (page de recherche). */
export function SerreBench({ band = 190, children }: { band?: number; children?: React.ReactNode }) {
  const r = useReveal({ color: c.accent, dur: 1500, point: (x, y, w) => ({ x: x + w / 2, y: y + 90 }) });
  return (
    <Stage xml={SERRE_JOURNAL_SVG} y0={70} band={band} full={490} rref={r.ref} sway={SERRE_JOURNAL_SWAY} v={r.v}>
      {() => <>{children}</>}
    </Stage>);
}

/** Fiche produit : la capsule suspendue éclaire l'aliment (photo du produit ou illustration), comme un spécimen sous la lampe. */
export function SerreSpecimen({ children, label, sub }: { children: React.ReactNode; label: string; sub?: string }) {
  const r = useReveal({ color: c.accent, dur: 1700, point: (x, y, w) => ({ x: x + w / 2, y: y + 120 }) });
  const text = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.35) / 0.4) }));
  const halo = useAnimatedStyle(() => ({ opacity: 0.9 * cl((r.v.value - 0.1) / 0.5), transform: [{ scale: 0.85 + 0.15 * cl((r.v.value - 0.1) / 0.5) }] }));
  return (
    <Stage xml={SERRE_JOURNAL_SVG} y0={70} band={300} full={490} rref={r.ref} sway={SERRE_JOURNAL_SWAY} v={r.v}>
      {(k, Y, W) => (<>
        {/* fil de suspension et halo */}
        <View pointerEvents="none" style={{ position: 'absolute', left: W / 2 - 0.5, top: 0, width: 1, height: Y(104), backgroundColor: 'rgba(205,200,225,0.55)' }} />
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: W / 2 - 120 * k, top: Y(190) - 120 * k, width: 240 * k, height: 240 * k, borderRadius: 120 * k, backgroundColor: 'rgba(155,123,255,0.16)', shadowColor: '#9B7BFF', shadowOpacity: 1, shadowRadius: 40, shadowOffset: { width: 0, height: 0 } }, halo]} />
        <View style={{ position: 'absolute', left: W / 2 - 62, top: Y(190) - 62, width: 124, height: 124, borderRadius: 30, backgroundColor: 'rgba(10,12,13,0.92)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.55)', alignItems: 'center', justifyContent: 'center' }}>
          {children}
        </View>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 16, right: 16, top: Y(290), alignItems: 'center' }, text]}>
          <Text numberOfLines={2} style={{ color: c.text, fontFamily: font.display, fontSize: 20, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 8 }}>{label}</Text>
          {!!sub && <Text style={{ color: '#B8B2CC', fontFamily: font.regular, fontSize: 12, marginTop: 2 }}>{sub}</Text>}
        </Animated.View>
      </>)}
    </Stage>);
}
