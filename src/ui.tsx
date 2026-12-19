import React, { useContext, useEffect, useRef, useState } from 'react';
import { NavigationContext, NavigationRouteContext } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle, useWindowDimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, SharedValue, interpolate, runOnJS, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { hTap } from './haptics';
import { morphFrom } from './morph';
import { useOrb } from './orb/OrbContext';
import { FLUID, arrivalMs, fluidPoint, fluidTargets, newFluidId, useOlosAnchor } from './orb/fluid';

export const c = {
  // Palette « serre » : nuit de serre, verre, lueur d'Olos, ambre solaire, sève, rosée, braise. Plus aucune couleur de kit.
  bg: '#09080C', card: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.08)', text: '#F2F0F7', mute: '#948FA6',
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
export function useReveal(opts?: { color?: string; hint?: string; fkey?: string; dur?: number; point?: (x: number, y: number, w: number, h: number) => { x: number; y: number } }) {
  const orb = useOrb() as ReturnType<typeof useOrb> | null;
  const energy = orb?.energy ?? 1;
  const nav = useContext(NavigationContext);
  const a = useOlosAnchor();
  const ref = useRef<any>(null);
  const id = useRef(0); if (!id.current) id.current = newFluidId();
  const v = useSharedValue(0);
  const o = useRef(opts); o.current = opts;
  useEffect(() => {
    if (!energy) { const t = setTimeout(() => { v.value = withTiming(1, { duration: 400 }); }, 4500); return () => clearTimeout(t); }
    if (nav && !nav.isFocused()) { if (v.value === 0) v.value = 1; return; }
    v.value = 0;
    const go = (d: number) => { v.value = withDelay(d, withTiming(1, { duration: o.current?.dur ?? FLUID.fill, easing: Easing.out(Easing.cubic) })); };
    const t = setTimeout(() => {
      const node = ref.current;
      if (!node?.measureInWindow) return go(200);
      node.measureInWindow((x: number, y: number, w: number, h: number) => {
        if (!w || y > a.H - 40 || y + h < 0) return go(140);
        const p = (o.current?.point ?? fluidPoint)(x, y, w, h);
        const delay = arrivalMs(a.cx, a.cy, p.x, p.y);
        fluidTargets.set(id.current, { id: id.current, gen: energy, at: Date.now(), x, y, w, h, px: p.x, py: p.y, delay, color: o.current?.color, hint: o.current?.hint, key: o.current?.fkey, node });
        go(delay);
      });
    }, 40);
    return () => clearTimeout(t);
  }, [energy]);
  useEffect(() => { const t = fluidTargets.get(id.current); if (t) { t.hint = opts?.hint; t.color = opts?.color; } }, [opts?.hint, opts?.color]);
  useEffect(() => () => { fluidTargets.delete(id.current); }, []);
  const style = useAnimatedStyle(() => ({ opacity: interpolate(v.value, [0, 0.35, 1], [0.1, 0.55, 1]), transform: [{ translateY: interpolate(v.value, [0, 1], [6, 0]) }] }));
  const flash = useAnimatedStyle(() => ({ opacity: Math.sin(Math.PI * Math.min(1, v.value)) * 0.9 }));
  // Le liquide monte dans l'élément puis s'efface en laissant le contenu allumé.
  const liquid = useAnimatedStyle(() => ({ height: `${Math.min(100, v.value * 135)}%`, opacity: interpolate(v.value, [0, 0.05, 0.7, 1], [0, 1, 0.85, 0]) }));
  return { ref, style, flash, liquid, v, onLayout: () => {} };
}

/** Les chiffres défilent jusqu'à leur valeur pendant qu'Olos remplit l'élément (de `from` à `to` de v). */
export function useCountUp(value: number, v: SharedValue<number>, from = 0.45, to = 1) {
  const [shown, setShown] = useState(0);
  useAnimatedReaction(() => {
    const t = Math.max(0, Math.min(1, (v.value - from) / (to - from)));
    return Math.round(value * (1 - Math.pow(1 - t, 3)));
  }, (x, prev) => { if (x !== prev) runOnJS(setShown)(x); }, [value]);
  return shown;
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
  <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, borderBottomLeftRadius: radius, borderBottomRightRadius: radius, overflow: 'hidden' }, style]}>
    <LinearGradient colors={[`${color}AA`, `${color}40`, `${color}14`]} locations={[0, 0.12, 1]} style={StyleSheet.absoluteFill} />
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, backgroundColor: '#EDE7FF', opacity: 0.85, shadowColor: color, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }} />
  </Animated.View>);

const APath = Animated.createAnimatedComponent(Path);
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };

/**
 * Carte en verre dépoli, construite par Olos : quand son fluide arrive, il trace d'abord le contour de la carte
 * (deux traits qui partent du bord gauche et se rejoignent à droite), puis le verre se remplit, puis le contenu apparaît.
 */
export const Card = ({ children, style, glow, accent, hint, fkey, pad = 16, line }: { children: React.ReactNode; style?: ViewStyle; glow?: boolean; accent?: string; hint?: string; fkey?: string; pad?: number; line?: boolean }) => {
  const orb = useOrb() as ReturnType<typeof useOrb> | null;
  const fluid = orb?.fluidColor ?? c.accentSoft;
  const r = useReveal({ color: accent, hint, fkey });
  const tint = accent ?? c.accentSoft;
  const [sz, setSz] = useState({ w: 0, h: 0 });
  const R = 24, w = sz.w, h = sz.h, m = h / 2;
  const up = `M0.75 ${m} V${R} Q0.75 0.75 ${R} 0.75 H${w - R} Q${w - 0.75} 0.75 ${w - 0.75} ${R} V${m}`;
  const dn = `M0.75 ${m} V${h - R} Q0.75 ${h - 0.75} ${R} ${h - 0.75} H${w - R} Q${w - 0.75} ${h - 0.75} ${w - 0.75} ${h - R} V${m}`;
  const L = Math.max(1, m - R + (w - 2 * R) + m - R + 2 * 1.6 * R);
  const trace = useAnimatedProps(() => ({ strokeDashoffset: L * (1 - cl(r.v.value / 0.55)), strokeOpacity: 1 - cl((r.v.value - 0.85) / 0.15) }));
  // Chaque page a sa façon d'être construite par Olos :
  // accueil = sève qui trace le contour ; Journal = le verre se remplit de liquide ; Sport = allumage du réacteur ;
  // Progrès = balayage de laboratoire de haut en bas.
  const route = useContext(NavigationRouteContext)?.name ?? '';
  const mode: 'trace' | 'liquid' | 'ignite' | 'scan' = route === 'Journal' ? 'liquid' : route.startsWith('Sport') || route === 'Carnet' || route === 'Cardio' ? 'ignite' : route === 'Progrès' ? 'scan' : 'trace';
  const M = mode === 'liquid' ? 0 : mode === 'ignite' ? 1 : mode === 'scan' ? 2 : 3;
  const frame = useAnimatedStyle(() => {
    const v = r.v.value;
    if (M === 0) return { opacity: 0.35 + 0.65 * cl((v - 0.55) / 0.3) };
    if (M === 1) { const t = cl((v - 0.2) / 0.5), e = 1 - Math.pow(1 - t, 3); return { opacity: t, transform: [{ scaleX: 0.9 + 0.1 * e }, { scaleY: 0.96 + 0.04 * e }] }; }
    if (M === 2) return { opacity: 1 };
    return { opacity: cl((v - 0.42) / 0.3) };
  });
  const scanClip = useAnimatedStyle(() => ({ height: M === 2 ? Math.max(0, h * cl(r.v.value / 0.75)) : h }));
  const scanBar = useAnimatedStyle(() => ({ opacity: M === 2 ? Math.sin(Math.PI * cl(r.v.value / 0.8)) : 0, transform: [{ translateY: h * cl(r.v.value / 0.75) - 1 }] }));
  const ignite = useAnimatedStyle(() => ({ opacity: M === 1 ? 0.9 * Math.sin(Math.PI * cl((r.v.value - 0.2) / 0.7)) : 0 }));
  const content = useAnimatedStyle(() => {
    const a = M === 2 ? 0.35 : M === 0 ? 0.62 : 0.55, t = cl((r.v.value - a) / (1 - a));
    return { opacity: t, transform: [{ translateY: (M === 1 ? 0 : 6) * (1 - t) }, { scale: M === 1 ? 0.98 + 0.02 * t : 1 }] };
  });
  const lineTrace = useAnimatedProps(() => ({ strokeDashoffset: Math.max(1, w) * (1 - cl(r.v.value / 0.6)), strokeOpacity: 0.85 * (1 - cl((r.v.value - 0.75) / 0.25)) }));
  if (line) {
    // Variante « filet » : pas de boîte, Olos trace un simple filet au-dessus du contenu, qui reste visible.
    return (
      <View ref={r.ref} collapsable={false} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (Math.abs(width - w) > 1 || Math.abs(height - h) > 1) setSz({ w: width, h: height }); }} style={[{ marginBottom: 0 }, style]}>
        {w > 0 && (
          <Svg pointerEvents="none" width={w} height={2} style={{ position: 'absolute', top: 0, left: 0 }}>
            <Path d={`M0 0.5 H${w}`} stroke="rgba(255,255,255,0.08)" strokeWidth={1} />
            <APath d={`M0 0.5 H${w}`} stroke={fluid} strokeWidth={1.2} strokeDasharray={`${w} ${w}`} animatedProps={lineTrace} />
          </Svg>)}
        <Animated.View style={[{ paddingVertical: pad, paddingHorizontal: 0 }, content]}>{children}</Animated.View>
      </View>);
  }
  return (
    <View ref={r.ref} collapsable={false} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (Math.abs(width - w) > 1 || Math.abs(height - h) > 1) setSz({ w: width, h: height }); }}
      style={[s.cardShell, glow && { shadowColor: accent ?? c.accent, shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } }, style]}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden', borderRadius: 24 }, scanClip]}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: h }, s.cardFrame, glow && { borderColor: `${accent ?? c.accent}66` }, frame]}>
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        {/* Verre teinté : la couleur du bloc colore légèrement la matière, reflet clair en haut, plus sombre en bas. */}
        <LinearGradient colors={accent || glow ? [`${tint}${glow ? '33' : '1F'}`, 'rgba(255,255,255,0.025)', `${tint}0D`] : ['rgba(255,255,255,0.085)', 'rgba(255,255,255,0.025)', 'rgba(255,255,255,0.015)']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* Vitre de la serre : reflet vert de la jungle en bas, cornière d'acier et rivets en haut */}
        <LinearGradient colors={['rgba(15,90,68,0)', 'rgba(15,90,68,0.12)']} start={{ x: 0, y: 0.45 }} end={{ x: 0.3, y: 1 }} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['rgba(207,202,223,0)', 'rgba(207,202,223,0.5)', 'rgba(207,202,223,0.12)', 'rgba(207,202,223,0)']} locations={[0, 0.18, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.topLine} />
        <View style={[s.rivet, { left: 11 }]} /><View style={[s.rivet, { right: 11 }]} />
        {/* Journal : le liquide d'Olos monte dans le verre puis s'efface en laissant le bloc allumé */}
        {M === 0 && <Liquid style={r.liquid} color={fluid} radius={24} />}
      </Animated.View>
      </Animated.View>
      {/* Sport : l'allumage, un liseré incandescent qui s'embrase puis retombe */}
      {M === 1 && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 24, borderWidth: 1.5, borderColor: fluid, shadowColor: fluid, shadowOpacity: 1, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } }, ignite]} />}
      {/* Progrès : la ligne de balayage du labo */}
      {M === 2 && <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -4, right: -4, top: 0, height: 2, borderRadius: 1, backgroundColor: '#F2EDFF', shadowColor: fluid, shadowOpacity: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }, scanBar]} />}
      {M === 3 && w > 0 && (
        <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
          {[up, dn].map((d, i) => <APath key={i} d={d} stroke={fluid} strokeWidth={1.5} strokeLinecap="round" fill="none" strokeDasharray={`${L} ${L}`} animatedProps={trace} />)}
        </Svg>)}
      <Animated.View style={[{ padding: pad }, content]}>{children}</Animated.View>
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
      <Animated.View style={[s.btn, ghost && s.btnGhost, small && { paddingVertical: 9 }, st]}>
        <Text style={{ color: ghost ? c.text : c.ink, fontFamily: font.medium, fontSize: small ? 13.5 : 15.5 }}>{title}</Text>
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
  const fill = useAnimatedStyle(() => ({ width: `${100 * pct * r.v.value}%` }));
  return (
    <View ref={r.ref} collapsable={false} style={{ marginVertical: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>{label}</T><T mute>{Math.round(value)} / {target}</T></View>
      <View style={s.track}>
        <Animated.View style={[{ height: 6, borderRadius: 3, overflow: 'hidden', shadowColor: color, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }, fill]}>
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
  cardShell: { borderRadius: 24, marginBottom: 12 },
  rivet: { position: 'absolute', top: 9, width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: 'rgba(207,202,223,0.45)', borderTopWidth: 0.5, borderTopColor: '#F2EEFA' },
  cardFrame: { borderRadius: 24, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.02)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  topLine: { position: 'absolute', top: 0, left: 18, right: 18, height: 1.5 },
  glow: { shadowColor: c.accent, shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, borderColor: 'rgba(201,184,255,0.3)' },
  h: { color: c.text, fontSize: 20, fontFamily: font.display, marginBottom: 8 },
  label: { color: c.mute, fontSize: 12.5, fontFamily: font.medium, marginBottom: 6 },
  btn: { borderRadius: 16, paddingVertical: 15, paddingHorizontal: 18, alignItems: 'center', marginVertical: 5, overflow: 'hidden', backgroundColor: c.light },
  btnGhost: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.03)', marginRight: 6, marginBottom: 6 },
  chipOn: { backgroundColor: 'rgba(201,184,255,0.15)', borderColor: 'rgba(201,184,255,0.6)' },
  input: { backgroundColor: 'rgba(255,255,255,0.045)', color: c.text, borderRadius: 14, padding: 13, marginVertical: 4, borderWidth: 1, borderColor: c.border, fontFamily: font.regular },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.07)', marginTop: 5, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  tile: { flex: 1, borderRadius: 18, padding: 12, overflow: 'hidden', borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.03)' },
});
