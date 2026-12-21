import React, { useContext, useEffect, useRef, useState } from 'react';
import { NavigationContext, NavigationRouteContext } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, SharedValue, interpolate, runOnJS, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { hTap } from './haptics';
import { perf } from './perf';
import { morphFrom } from './morph';
import { INPUT_ROUTES, energyGen, onEnergy, useFluidColor } from './orb/OrbContext';
import { FLUID, arrivalMs, fluidPoint, fluidTargets, newFluidId, useOlosAnchor } from './orb/fluid';

export const c = {
  // Palette « serre » : nuit de serre, verre, lueur d'Olos, ambre solaire, sève, rosée, braise. Plus aucune couleur de kit.
  bg: '#09080C', card: 'rgba(12,14,14,0.88)', border: 'rgba(255,255,255,0.08)', text: '#F2F0F7', mute: '#948FA6',
  accent: '#9B7BFF', accentSoft: '#C9B8FF', p: '#C9B8FF', g: '#E9B872', l: '#8FD9B6', ok: '#8FD9B6', warn: '#E9B872', bad: '#F08A6C',
  cyan: '#BCD9F5', mint: '#8FD9B6', amber: '#E9B872', coral: '#F08A6C', orange: '#E9A35E', indigo: '#B9A3FF',
  /** Texte sur fond clair (bouton principal). */
  ink: '#150F22', light: '#EFE8FF',
};
/** Geist pour les textes courants ; police maison Holmos pour les titres et les chiffres (dessinée pour l'app, scripts/gen-font.py). */
export const font = {
  regular: 'Geist_400Regular', medium: 'Geist_500Medium', semi: 'Geist_600SemiBold', bold: 'HolmosDisplay-Medium',
  display: 'HolmosDisplay-Medium', displayLight: 'HolmosDisplay-Light', num: 'HolmosLumen-Light', numMedium: 'HolmosLumen-Medium',
};

/**
 * Fluide d'Olos : à chaque « énergie » (changement d'onglet, fin de l'intro), l'élément s'inscrit comme cible,
 * Olos lui envoie un filet de fluide (EnergyFX) et il se remplit à l'instant où le fluide arrive.
 * `v` va de 0 à 1 pendant le remplissage. Les écrans non affichés ne bougent pas.
 */
const TAB_PAGES = ['Accueil', 'Journal', 'Sport', 'Progrès'];

export function useReveal(opts?: { color?: string; hint?: string; fkey?: string; dur?: number; point?: (x: number, y: number, w: number, h: number) => { x: number; y: number } }) {
  const nav = useContext(NavigationContext);
  const nroute = useContext(NavigationRouteContext);
  // pages secondaires et de saisie : apparition rapide et légère ; la construction par Olos reste sur les 4 onglets
  const quick = !!nroute && (INPUT_ROUTES.includes(nroute.name) || !TAB_PAGES.includes(nroute.name));
  const a = useOlosAnchor();
  const aRef = useRef(a); aRef.current = a;
  const ref = useRef<any>(null);
  const id = useRef(0); if (!id.current) id.current = newFluidId();
  const v = useSharedValue(0);
  const o = useRef(opts); o.current = opts;
  // L'énergie est un signal (pas un état React) : on lance l'animation sans redessiner le composant.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let last = 0;
    const run = (g: number) => {
      if (nav && !nav.isFocused()) { if (v.value === 0) v.value = 1; return; }
      if (perf.light) { v.value = 0.6; v.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) }); return; } // allégé : simple fondu
      const now = Date.now(); if (now - last < 150) return; last = now; // montage + signal du même changement : une seule fois
      v.value = 0;
      const go = (d: number) => { v.value = withDelay(d, withTiming(1, { duration: o.current?.dur ?? FLUID.fill, easing: Easing.out(Easing.cubic) })); };
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        const node = ref.current, A = aRef.current;
        if (!node?.measureInWindow) return go(200);
        node.measureInWindow((x: number, y: number, w: number, h: number) => {
          if (!w || y > A.H - 40 || y + h < 0) return go(140);
          const p = (o.current?.point ?? fluidPoint)(x, y, w, h);
          const delay = arrivalMs(A.cx, A.cy, p.x, p.y);
          fluidTargets.set(id.current, { id: id.current, gen: g, at: Date.now(), x, y, w, h, px: p.x, py: p.y, delay, color: o.current?.color, hint: o.current?.hint, key: o.current?.fkey, node });
          go(delay);
        });
      }, 40);
    };
    if (quick) { v.value = 0; v.value = withDelay(40, withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) })); return; } // pages de saisie : apparition très rapide, sans attendre le fluide d'Olos
    const g = energyGen();
    if (!g) timer = setTimeout(() => { v.value = withTiming(1, { duration: 400 }); }, 4500);
    else run(g);
    const off = onEnergy(run);
    return () => { off(); if (timer) clearTimeout(timer); };
  }, []);
  useEffect(() => { const t = fluidTargets.get(id.current); if (t) { t.hint = opts?.hint; t.color = opts?.color; } }, [opts?.hint, opts?.color]);
  useEffect(() => () => { fluidTargets.delete(id.current); }, []);
  const style = useAnimatedStyle(() => ({ opacity: interpolate(v.value, [0, 0.35, 1], [0.1, 0.55, 1]), transform: [{ translateY: interpolate(v.value, [0, 1], [6, 0]) }] }));
  const flash = useAnimatedStyle(() => ({ opacity: Math.sin(Math.PI * Math.min(1, v.value)) * 0.9 }));
  // Le liquide monte dans l'élément puis s'efface en laissant le contenu allumé (transformation, pas de recalcul de mise en page).
  const liquid = useAnimatedStyle(() => ({ transform: [{ translateY: `${100 - Math.min(100, v.value * 135)}%` }], opacity: interpolate(v.value, [0, 0.05, 0.7, 1], [0, 1, 0.85, 0]) }));
  return { ref, style, flash, liquid, v, onLayout: () => {} };
}

/** Les chiffres défilent jusqu'à leur valeur pendant qu'Olos remplit l'élément (de `from` à `to` de v). */
export function useCountUp(value: number, v: SharedValue<number>, from = 0.45, to = 1) {
  const [shown, setShown] = useState(0);
  useAnimatedReaction(() => {
    // paliers de 1/16 : au plus ~16 redessins du chiffre (avant : un par image, via le fil JavaScript)
    const t = Math.round(16 * Math.max(0, Math.min(1, (v.value - from) / (to - from)))) / 16;
    return Math.round(value * (1 - Math.pow(1 - t, 3)));
  }, (x, prev) => { if (x !== prev) runOnJS(setShown)(x); }, [value]);
  return shown;
}

/** Chiffre qui défile : seul ce petit composant se redessine pendant le décompte, pas toute la page. */
export function Counted({ value, v, from = 0.45, to = 1, children }: { value: number; v: SharedValue<number>; from?: number; to?: number; children: (shown: number) => React.ReactNode }) {
  const shown = useCountUp(value, v, from, to);
  return <>{children(shown)}</>;
}

/** Retour tactile commun : léger enfoncement ressort + vibration discrète. */
export const PressScale = ({ children, onPress, style, scale = 0.975, morph, outer }: { children: React.ReactNode; onPress: () => void; style?: ViewStyle; scale?: number; morph?: string; outer?: ViewStyle }) => {
  const sc = useSharedValue(1);
  const ref = useRef<any>(null);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Pressable style={outer} onPress={() => { hTap(); if (morph) morphFrom(ref.current, morph, onPress); else onPress(); }} onPressIn={() => (sc.value = withSpring(scale, { damping: 18, stiffness: 420 }))} onPressOut={() => (sc.value = withSpring(1, { damping: 14, stiffness: 300 }))}>
      <Animated.View ref={ref} collapsable={false} style={[style, st]}>{children}</Animated.View>
    </Pressable>);
};

/** Le liquide d'Olos qui remplit un élément de bas en haut (surface lumineuse + corps translucide). */
export const Liquid = ({ style, color, radius = 22 }: { style: any; color: string; radius?: number }) => (
  <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient colors={[`${color}AA`, `${color}40`, `${color}14`]} locations={[0, 0.12, 1]} style={StyleSheet.absoluteFill} />
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, backgroundColor: '#EDE7FF', opacity: 0.85, shadowColor: color, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }} />
    </Animated.View>
  </View>);

const APath = Animated.createAnimatedComponent(Path);
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };

/**
 * Une ligne écrite par Olos : un point de lumière passe de gauche à droite et dépose la ligne derrière lui.
 * `at` = moment (0 → 1) où la ligne commence à s'écrire dans la construction de la carte.
 */
export const Writ = ({ v, at, span = 0.24, color, children }: { v: SharedValue<number>; at: number; span?: number; color: string; children: React.ReactNode }) => {
  const [w, setW] = useState(0);
  // Rideau par transformations seulement (avant : la largeur était animée = mise en page recalculée à chaque image,
  // pour chaque ligne de chaque carte). La fenêtre glisse vers la droite, le contenu glisse en sens inverse : il reste en place.
  const clip = useAnimatedStyle(() => { const t = v.value >= 0.999 ? 1 : cl((v.value - at) / span); return { transform: [{ translateX: -w * Math.pow(1 - t, 2) }] }; });
  const unclip = useAnimatedStyle(() => { const t = v.value >= 0.999 ? 1 : cl((v.value - at) / span); return { transform: [{ translateX: w * Math.pow(1 - t, 2) }] }; });
  // la tête : un éclat à facettes qui file, suivi d'une traînée chaude
  const head = useAnimatedStyle(() => {
    const t = v.value >= 0.999 ? 1 : cl((v.value - at) / span), e = 1 - Math.pow(1 - t, 2);
    return { opacity: t > 0 && t < 1 ? Math.min(1, (1 - t) / 0.12) : 0, transform: [{ translateX: w * e - 4 }, { rotate: `${45 + 360 * t}deg` }, { scale: 0.8 + 0.5 * Math.sin(Math.PI * t) }] };
  });
  const trail = useAnimatedStyle(() => {
    const t = v.value >= 0.999 ? 1 : cl((v.value - at) / span), e = 1 - Math.pow(1 - t, 2);
    return { opacity: t > 0 && t < 1 ? 0.9 * Math.min(1, (1 - t) / 0.15) : 0, transform: [{ translateX: w * e - 46 }, { scaleX: Math.max(0.001, Math.min(46, w * e) / 46) }] };
  });
  // flash quand l'éclat arrive au bout de la ligne
  const flash = useAnimatedStyle(() => { const f = cl((v.value - at - span * 0.8) / (span * 0.2)); return { opacity: f > 0 && f < 1 && v.value < 0.999 ? 1 - f : 0, transform: [{ scale: 0.4 + 1.6 * f }] }; });
  return (
    <View onLayout={(e) => { const x = e.nativeEvent.layout.width; if (Math.abs(x - w) > 1) setW(x); }}>
      {w === 0 ? <View style={{ opacity: 0 }}>{children}</View> : (
        <>
          <Animated.View style={[{ overflow: 'hidden', width: w }, clip]}><Animated.View style={[{ width: w }, unclip]}>{children}</Animated.View></Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: '50%', marginTop: -1, width: 46, height: 2, borderRadius: 1, transformOrigin: 'right center' } as any, trail]}>
            <LinearGradient colors={[`${color}00`, `${color}AA`, '#FFF4DE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: '50%', marginTop: -4, width: 8, height: 8, borderRadius: 1.5, backgroundColor: '#FFFAF0', shadowColor: '#FFD9A0', shadowOpacity: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }, head]} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: -9, top: '50%', marginTop: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: `${color}55`, borderWidth: 1, borderColor: '#FFF1D6' }, flash]} />
        </>)}
    </View>);
};

/**
 * Carte construite par Olos, élément par élément : son fluide trace d'abord le contour (deux traits qui partent
 * du bord gauche, côté Olos, et se rejoignent à droite), le fond se pose, puis il écrit chaque ligne l'une après
 * l'autre. Sport : le contour s'embrase à la fin ; Progrès : une ligne de balayage suit l'écriture.
 */
type CardProps = Parameters<typeof FullCard>[0];
/** Carte : construite par Olos sur les 4 onglets ; ailleurs, simple apparition (pages secondaires bien plus légères). */
export const Card = (p: CardProps) => {
  const route = useContext(NavigationRouteContext)?.name;
  return route && !TAB_PAGES.includes(route) ? <QuickCard {...p} /> : <FullCard {...p} />;
};
const QuickCard = ({ children, style, glow, accent, hint, fkey, pad = 16, line }: CardProps) => {
  const r = useReveal({ color: accent, hint, fkey });
  if (line) return <Animated.View ref={r.ref} style={[{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', paddingVertical: pad }, style, r.style]}>{children}</Animated.View>;
  return (
    <Animated.View ref={r.ref} style={[s.cardShell, style, r.style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.cardFrame, glow && { borderColor: `${accent ?? c.accent}55`, backgroundColor: `${accent ?? c.accent}12` }]} />
      <View style={{ padding: pad }}>{children}</View>
    </Animated.View>);
};
const FullCard = ({ children, style, glow, accent, hint, fkey, pad = 16, line }: { children: React.ReactNode; style?: ViewStyle; glow?: boolean; accent?: string; hint?: string; fkey?: string; pad?: number; line?: boolean }) => {
  const fluid = useFluidColor() ?? c.accentSoft;
  const items = React.Children.toArray(children);
  const r = useReveal({ color: accent, hint, fkey, dur: 1900 + 200 * Math.min(8, items.length) });
  const [sz, setSz] = useState({ w: 0, h: 0 });
  const R = 20, w = sz.w, h = sz.h, m = h / 2;
  const up = `M0.75 ${m} V${R} Q0.75 0.75 ${R} 0.75 H${w - R} Q${w - 0.75} 0.75 ${w - 0.75} ${R} V${m}`;
  const dn = `M0.75 ${m} V${h - R} Q0.75 ${h - 0.75} ${R} ${h - 0.75} H${w - R} Q${w - 0.75} ${h - 0.75} ${w - 0.75} ${h - R} V${m}`;
  const L = Math.max(1, m - R + (w - 2 * R) + m - R + 2 * 1.6 * R);
  const route = useContext(NavigationRouteContext)?.name ?? '';
  const M = route.startsWith('Sport') || route === 'Carnet' || route === 'Cardio' ? 1 : route === 'Progrès' ? 2 : 3;
  // Contour tracé par le fluide : des traits (vues) qui s'étirent par transformation, plus de SVG animé
  // (chaque image d'un trait SVG passait par un recalcul complet de l'arbre natif).
  const sideL = Math.max(1, m - R), topL = Math.max(1, w - 2 * R), Lt = 2 * sideL + topL;
  const fade = useAnimatedStyle(() => ({ opacity: 1 - cl((r.v.value - 0.8) / 0.2) }));
  const sideIn = useAnimatedStyle(() => ({ transform: [{ scaleY: Math.max(0.001, cl((cl(r.v.value / 0.3) * Lt) / sideL)) }] }));
  const edge = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.001, cl((cl(r.v.value / 0.3) * Lt - sideL) / topL)) }] }));
  const sideOut = useAnimatedStyle(() => ({ transform: [{ scaleY: Math.max(0.001, cl((cl(r.v.value / 0.3) * Lt - sideL - topL) / sideL)) }] }));
  // tête de comète : un éclat qui file devant chaque trait
  const headPos = (sign: 1 | -1) => {
    'worklet';
    const p = cl(r.v.value / 0.3), d = p * Lt;
    let x = 0, y = 0;
    if (d < sideL) { x = 0; y = m - sign * d; } else if (d < sideL + topL) { x = R + (d - sideL); y = sign > 0 ? 0 : h; } else { x = w; y = (sign > 0 ? R : h - R) + sign * (d - sideL - topL); }
    return { opacity: p > 0 && p < 1 ? 1 : 0, transform: [{ translateX: x - 3 }, { translateY: y - 3 }] };
  };
  const headUp = useAnimatedStyle(() => headPos(1));
  const headDn = useAnimatedStyle(() => headPos(-1));
  const burst = useAnimatedStyle(() => { const f = cl((r.v.value - 0.27) / 0.12); return { opacity: f > 0 && f < 1 ? 1 - f : 0, transform: [{ scale: 0.3 + 2.2 * f }] }; });
  const body = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.18) / 0.2) }));
  const ignite = useAnimatedStyle(() => ({ opacity: M === 1 ? 0.85 * Math.sin(Math.PI * cl((r.v.value - 0.7) / 0.3)) : 0 }));
  const scanBar = useAnimatedStyle(() => ({ opacity: M === 2 ? Math.sin(Math.PI * cl((r.v.value - 0.3) / 0.7)) : 0, transform: [{ translateY: h * cl((r.v.value - 0.3) / 0.7) - 1 }] }));
  const n = items.length, span = 0.26;
  // la dernière ligne finit à 92 % de la construction : la fin de l'animation (très lente) ne laisse pas d'éclat traîner
  const at = (i: number) => 0.3 + (0.62 - span) * (n > 1 ? i / (n - 1) : 0);
  const lines = items.map((ch, i) => <Writ key={i} v={r.v} at={at(i)} span={span} color={accent ?? fluid}>{ch}</Writ>);
  const onLayout = (e: any) => { const { width, height } = e.nativeEvent.layout; if (Math.abs(width - w) > 1 || Math.abs(height - h) > 1) setSz({ w: width, h: height }); };
  const lineTrace = useAnimatedStyle(() => ({ opacity: 0.85 * (1 - cl((r.v.value - 0.75) / 0.25)), transform: [{ scaleX: Math.max(0.001, cl(r.v.value / 0.3)) }] }));
  if (line) {
    return (
      <View ref={r.ref} collapsable={false} onLayout={onLayout} style={[{ marginBottom: 0 }, style]}>
        {w > 0 && (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: w, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }}>
            <Animated.View style={[{ width: w, height: 1.2, backgroundColor: fluid, transformOrigin: 'left center' } as any, lineTrace]} />
          </View>)}
        <View style={{ paddingVertical: pad }}>{lines}</View>
      </View>);
  }
  return (
    <View ref={r.ref} collapsable={false} onLayout={onLayout} style={[s.cardShell, style]}>
      {/* fond mat : pas de flou ni de reflet, une matière sobre posée par Olos */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s.cardFrame, glow && { borderColor: `${accent ?? c.accent}55`, backgroundColor: `${accent ?? c.accent}12` }, body]} />
      {M === 1 && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: R, borderWidth: 1.5, borderColor: c.amber, shadowColor: c.amber, shadowOpacity: 1, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } }, ignite]} />}
      {w > 0 && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, fade]}>
          {/* moitié haute : bord gauche (monte), haut, bord droit (descend) ; moitié basse en miroir */}
          <Animated.View style={[{ position: 'absolute', left: 0, top: R, width: 1.5, height: sideL, backgroundColor: accent ?? fluid, transformOrigin: 'center bottom' } as any, sideIn]} />
          <Animated.View style={[{ position: 'absolute', left: 0, top: m, width: 1.5, height: sideL, backgroundColor: accent ?? fluid, transformOrigin: 'center top' } as any, sideIn]} />
          <Animated.View style={[{ position: 'absolute', left: R, top: 0, width: topL, height: 1.5, backgroundColor: accent ?? fluid, transformOrigin: 'left center' } as any, edge]} />
          <Animated.View style={[{ position: 'absolute', left: R, top: h - 1.5, width: topL, height: 1.5, backgroundColor: accent ?? fluid, transformOrigin: 'left center' } as any, edge]} />
          <Animated.View style={[{ position: 'absolute', left: w - 1.5, top: R, width: 1.5, height: sideL, backgroundColor: accent ?? fluid, transformOrigin: 'center top' } as any, sideOut]} />
          <Animated.View style={[{ position: 'absolute', left: w - 1.5, top: m, width: 1.5, height: sideL, backgroundColor: accent ?? fluid, transformOrigin: 'center bottom' } as any, sideOut]} />
          <Animated.View style={[s.comet, headUp]} />
          <Animated.View style={[s.comet, headDn]} />
        </Animated.View>)}
      {/* les deux traits se rejoignent : l'éclat s'allume */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: -14, top: h / 2 - 14, width: 28, height: 28, borderRadius: 14, backgroundColor: `${accent ?? fluid}44`, borderWidth: 1.2, borderColor: '#FFF1D6', shadowColor: '#FFD9A0', shadowOpacity: 1, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } }, burst]} />
      {M === 2 && <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -4, right: -4, top: 0, height: 2, borderRadius: 1, backgroundColor: '#F2EDFF', shadowColor: fluid, shadowOpacity: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }, scanBar]} />}
      <View style={{ padding: pad }}>{lines}</View>
    </View>);
};
export const H = ({ children }: { children: React.ReactNode }) => <Text style={s.h}>{children}</Text>;
/** Sur-titre discret en petites capitales (structure les sections). */
export const Label = ({ children, color }: { children: React.ReactNode; color?: string }) => <Text style={[s.label, color ? { color } : null]}>{children}</Text>;
export const T = ({ children, mute, size, bold, color }: { children: React.ReactNode; mute?: boolean; size?: number; bold?: boolean; color?: string }) => (
  <Text style={{ color: color ?? (mute ? c.mute : c.text), fontFamily: bold ? font.semi : font.regular, fontSize: size ?? 14, lineHeight: (size ?? 14) * 1.4 }}>{children}</Text>);

/** Bouton en dégradé avec reflet, rebond ressort et haptique légère. */
export const Btn = ({ title, onPress, ghost, small }: { title: string; onPress: () => void; ghost?: boolean; small?: boolean }) => {
  const sc = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Pressable onPress={() => { onPress(); hTap(); }} onPressIn={() => (sc.value = withSpring(0.96))} onPressOut={() => (sc.value = withSpring(1))}>
      <Animated.View style={[s.btn, ghost && s.btnGhost, small && { paddingVertical: 9, minHeight: 44 }, st]}>
        <Text style={{ color: ghost ? c.text : c.ink, fontFamily: ghost ? font.medium : font.semi, fontSize: small ? 14 : 15 }}>{title}</Text>
      </Animated.View>
    </Pressable>);
};
export const Chip = ({ label, on, onPress, color }: { label: string; on?: boolean; onPress: () => void; color?: string }) => (
  <PressScale scale={0.94} onPress={onPress} style={[s.chip, on && { backgroundColor: `${color ?? c.accentSoft}26`, borderColor: `${color ?? c.accentSoft}99` }] as any}>
    <Text style={{ color: on ? '#fff' : '#B3AEC3', fontFamily: font.medium, fontSize: 13 }}>{label}</Text>
  </PressScale>);
export const Input = (p: TextInputProps) => {
  const [f, setF] = useState(false);
  return <TextInput placeholderTextColor={c.mute} {...p} onFocus={(e) => { setF(true); p.onFocus?.(e); }} onBlur={(e) => { setF(false); p.onBlur?.(e); }} style={[s.input, f && { borderColor: `${c.accentSoft}88`, backgroundColor: 'rgba(201,184,255,0.06)' }, p.style]} />;
};
/** Jauge lumineuse : se remplit quand Olos donne l'énergie. */
export const Bar = ({ label, value, target, color }: { label: string; value: number; target: number; color: string }) => {
  const r = useReveal({ color });
  const pct = Math.min(1, target ? value / target : 0);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: `${-100 * (1 - r.v.value)}%` }] }));
  return (
    <View ref={r.ref} collapsable={false} style={{ marginVertical: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>{label}</T><T mute>{Math.round(value)} / {target}</T></View>
      <View style={s.track}>
        <Animated.View style={[{ height: 6, width: `${100 * pct}%`, borderRadius: 3, overflow: 'hidden', shadowColor: color, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }, fill]}>
          <LinearGradient colors={[`${color}99`, color]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      </View>
    </View>);
};
/** Petite tuile de statistique colorée (valeur + libellé). */
export const Tile = ({ value, label, color, icon, hint }: { value: string; label: string; color: string; icon?: React.ReactNode; hint?: string }) => {
  const r = useReveal({ color, hint });
  return (
    <Animated.View ref={r.ref} collapsable={false} style={[s.tile, r.style]}>
      <Liquid style={r.liquid} color={color} radius={18} />
      <LinearGradient colors={[`${color}24`, `${color}06`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{icon}<Text numberOfLines={1} style={[s.label, { color: c.mute, marginBottom: 0 }]}>{label}</Text></View>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ color: c.text, fontFamily: font.display, fontSize: 21, marginTop: 6 }}>{value}</Text>
    </Animated.View>);
};
export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent', paddingHorizontal: 16, paddingTop: 8 },
  card: { borderRadius: 24, overflow: 'hidden', marginBottom: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
  cardShell: { borderRadius: 20, marginBottom: 12 },
  rivet: { position: 'absolute', top: 9, width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: 'rgba(207,202,223,0.45)', borderTopWidth: 0.5, borderTopColor: '#F2EEFA' },
  cardFrame: { borderRadius: 20, backgroundColor: 'rgba(12,14,14,0.88)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.075)' },
  topLine: { position: 'absolute', top: 0, left: 18, right: 18, height: 1.5 },
  glow: { shadowColor: c.accent, shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, borderColor: 'rgba(201,184,255,0.3)' },
  h: { color: c.text, fontSize: 20, fontFamily: font.display, marginBottom: 8 },
  label: { color: c.mute, fontSize: 12.5, fontFamily: font.medium, marginBottom: 6 },
  btn: { borderRadius: 14, minHeight: 50, justifyContent: 'center', paddingVertical: 13, paddingHorizontal: 18, alignItems: 'center', marginVertical: 5, overflow: 'hidden', backgroundColor: c.light },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.03)', marginRight: 6, marginBottom: 6 },
  chipOn: { backgroundColor: 'rgba(201,184,255,0.15)', borderColor: 'rgba(201,184,255,0.6)' },
  input: { backgroundColor: 'rgba(255,255,255,0.045)', color: c.text, borderRadius: 14, padding: 13, marginVertical: 4, borderWidth: 1, borderColor: c.border, fontFamily: font.regular },
  comet: { position: 'absolute', left: 0, top: 0, width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFF6E4', shadowColor: '#FFD9A0', shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.07)', marginTop: 5, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  tile: { flex: 1, borderRadius: 18, padding: 12, overflow: 'hidden', borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)' },
});
