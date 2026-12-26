import React, { useContext, useEffect, useMemo, useState } from 'react';
import { NavigationContext } from '@react-navigation/native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle as SvgCircle } from 'react-native-svg';
import { SvgImage } from './SvgImage';
import { onEnergy } from './orb/OrbContext';
import { diag, perf, useDiag } from './perf';
import { useOlosAnchor } from './orb/fluid';
import { GYM_SVG } from './sport/gymDecor';
import { KITCHEN_SVG } from './kitchenDecor';
import { LAB_SVG } from './labDecor';
import { TAB_JUNGLE } from './plants';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { BlurMask, Canvas, Circle, Group, LinearGradient, Rect, drawAsImage, vec } from '@shopify/react-native-skia';
import { Daylight, useDaylight } from './serre';
import { useDay } from './lib/day';
import { BigImage } from './nav/near';

/**
 * Fond de la serre : la lumière suit l'heure (aube rosée, jour franc, crépuscule ambré, nuit violette) et
 * s'intensifie à mesure que la journée se remplit. Statique entre deux changements : aucun coût d'animation.
 */
function BackdropArt({ W, H, d, k }: { W: number; H: number; d: Daylight; k: number }) {
  const z = W / 360; // les flous suivent la taille du dessin
  return (
    <Group>
      <Rect x={0} y={0} width={W} height={H}>
        <LinearGradient start={vec(0, 0)} end={vec(0, H)} colors={d.sky} positions={[0, 0.5, 1]} />
      </Rect>
      <Circle cx={W * d.lightX} cy={H * d.lightY} r={W * 0.6} color={d.light} opacity={0.2 * k}><BlurMask blur={100 * z} style="normal" /></Circle>
      <Circle cx={W * (1 - d.lightX)} cy={H * 0.02} r={W * 0.45} color={d.second} opacity={0.2 * k}><BlurMask blur={90 * z} style="normal" /></Circle>
      <Circle cx={W * 0.05} cy={H * 0.95} r={W * 0.5} color="#7C52FF" opacity={0.14 * k}><BlurMask blur={100 * z} style="normal" /></Circle>
      {/* reflets vert profond de la jungle, comme une lumière filtrée par les feuilles */}
      <Circle cx={W * 0.92} cy={H * 0.62} r={W * 0.48} color="#0F5A44" opacity={0.42}><BlurMask blur={110 * z} style="normal" /></Circle>
      <Circle cx={W * 0.1} cy={H * 0.36} r={W * 0.36} color="#0C4A3A" opacity={0.34} ><BlurMask blur={100 * z} style="normal" /></Circle>
      <Circle cx={W * 0.55} cy={H * 1.02} r={W * 0.5} color="#145C49" opacity={0.3}><BlurMask blur={110 * z} style="normal" /></Circle>
      <Circle cx={W * 0.9} cy={H * 0.7} r={W * 0.3} color="#8FD9B6" opacity={0.05 * k}><BlurMask blur={90 * z} style="normal" /></Circle>
    </Group>);
}

/**
 * Le fond n'est fait que de grands halos flous : on le calcule UNE fois (par heure du jour et palier de
 * remplissage) dans une petite image, que le GPU étire sans perte visible. Avant, chaque page ouverte recréait
 * un canevas plein écran avec sept flous géants : c'était le premier coût de chaque changement de page.
 */
const SHRINK = 4;
const cache = new Map<string, string>();
const pending = new Map<string, Promise<string | null>>();
function bakeBackdrop(key: string, W: number, H: number, d: Daylight, k: number) {
  if (cache.has(key)) return Promise.resolve(cache.get(key)!);
  if (!pending.has(key)) {
    const w = Math.max(8, Math.round(W / SHRINK)), h = Math.max(8, Math.round(H / SHRINK));
    pending.set(key, drawAsImage(<BackdropArt W={w} H={h} d={d} k={k} />, { width: w, height: h })
      .then((img) => { const b64 = img?.encodeToBase64(); if (!b64) return null; const uri = `data:image/png;base64,${b64}`; cache.set(key, uri); return uri; })
      .catch(() => null));
  }
  return pending.get(key)!;
}

export function Backdrop({ intensity = 1 }: { intensity?: number }) {
  useDiag();
  const { width: W, height: H } = useWindowDimensions();
  const d = useDaylight();
  const { progress } = useDay();
  const k = Math.round(10 * intensity * (0.7 + 0.5 * Math.min(1, progress))) / 10; // paliers de 0,1 : peu d'images
  const key = `${d.phase}|${k}|${Math.round(W)}x${Math.round(H)}`;
  const [uri, setUri] = useState(() => cache.get(key) ?? null);
  useEffect(() => {
    const hit = cache.get(key);
    if (hit) { setUri(hit); return; }
    let live = true;
    bakeBackdrop(key, W, H, d, k).then((u) => { if (live && u) setUri(u); });
    return () => { live = false; };
  }, [key]);
  if (diag.images) return null;
  if (uri) return <Image pointerEvents="none" source={{ uri }} fadeDuration={0} resizeMode="stretch" style={StyleSheet.absoluteFill} />;
  // premier affichage (une fraction de seconde, une seule fois) : le canevas direct
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}><Canvas style={StyleSheet.absoluteFill}><BackdropArt W={W} H={H} d={d} k={k} /></Canvas></View>;
}

/**
 * Thème « serre solaire » : la jungle du laboratoire Holmos, en silhouette dans les bords. Elle reste dans l'ombre
 * et s'éclaire un instant quand Olos envoie sa lumière (changement d'écran), puis retombe doucement.
 * En mode sport, des anneaux de confinement ambrés entourent Olos (le réacteur).
 */
/** Le grand dessin (lourd à analyser) : n'est refait que si sa taille change. */
const DecorSvg = React.memo(({ xml, W, H }: { xml: string | null; W: number; H: number }) => (xml ? <SvgImage xml={xml} width={W} height={H} slice /> : <BigImage source={require('../assets/intro/decor-serre.webp')} fadeDuration={0} resizeMode="cover" style={{ width: W, height: H }} />));

export function Decor({ route }: { route?: string }) {
  const { width: W, height: H } = useWindowDimensions();
  useDiag();
  const nav = useContext(NavigationContext);
  const a = useOlosAnchor();
  const lit = useSharedValue(0.45);
  useEffect(() => onEnergy(() => {
    if ((nav && !nav.isFocused()) || perf.light) return;
    lit.value = withSequence(withTiming(0.25, { duration: 200 }), withDelay(250, withTiming(0.8, { duration: 900, easing: Easing.out(Easing.quad) })), withTiming(0.45, { duration: 1800 }));
  }), [nav]);
  const st = useAnimatedStyle(() => ({ opacity: lit.value }));
  // les feuilles restent plus présentes que le dessin du lieu, et s'éclairent avec lui
  const leaves = useAnimatedStyle(() => ({ opacity: 0.55 + 0.5 * lit.value }));
  const sport = ['Sport', 'Séance', 'SeanceIA', 'Carnet', 'Cardio'].includes(route ?? '');
  const xml = useMemo(() => (sport ? GYM_SVG : route === 'Journal' ? KITCHEN_SVG : route === 'Progrès' ? LAB_SVG : null), [sport, route]);
  if (diag.decor) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, st]}>
        <DecorSvg xml={xml} W={W} H={H} />
      </Animated.View>
      {TAB_JUNGLE[route ?? ''] != null && <Animated.View style={[StyleSheet.absoluteFill, leaves]}><BigImage source={TAB_JUNGLE[route!]} fadeDuration={0} resizeMode="cover" style={{ width: W, height: H }} /></Animated.View>}
      {sport && (
        <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
          {[70, 104, 142, 186].map((r, i) => (
            <SvgCircle key={r} cx={a.cx} cy={a.cy + 6} r={r} fill="none" stroke="#E9B872" strokeOpacity={0.3 - i * 0.055} strokeWidth={1} strokeDasharray={i % 2 ? '2 6' : '6 10'} />))}
        </Svg>)}
    </View>
  );
}
