import React from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

type Rect = { x: number; y: number; w: number; h: number };
const ctl: { run: null | ((r: Rect, color: string, go: () => void) => void); back: null | ((r: Rect) => void) } = { run: null, back: null };
const touch = { x: 0, y: 0, t: 0 };
let lastRun = 0, lastRect: Rect | null = null, depth = 1;
const origins: Rect[] = [];

/** Dernier point touché à l'écran : sert d'origine à la continuité quand l'élément touché n'en déclare pas. */
export function noteTouch(x: number, y: number) { touch.x = x; touch.y = y; touch.t = Date.now(); }

/**
 * Continuité partout : appelé à chaque changement de navigation. Une page qui s'ouvre naît de l'élément touché
 * (ou du point touché), une page qu'on quitte se rétracte dans le bloc d'où elle venait.
 */
export function onNavDepth(n: number) {
  const prev = depth; depth = n;
  if (n > prev) {
    const now = Date.now();
    let r = lastRect && now - lastRun < 700 ? lastRect : null;
    if (!r && now - touch.t < 900 && ctl.run) { r = { x: touch.x - 70, y: touch.y - 34, w: 140, h: 68 }; ctl.run(r, '#C9B8FF', () => {}); }
    lastRect = null;
    for (let i = prev; i < n; i++) origins.push(r ?? { x: 0, y: 0, w: 0, h: 0 });
  } else if (n < prev) {
    let r: Rect | undefined;
    for (let i = n; i < prev; i++) r = origins.pop();
    if (r && r.w && ctl.back) ctl.back(r);
  }
}

/**
 * Continuité entre les pages : le bloc touché s'agrandit jusqu'à remplir l'écran et devient la page suivante,
 * au lieu d'un simple glissement de site web.
 */
export function morphFrom(node: any, color: string, go: () => void) {
  if (!ctl.run || !node?.measureInWindow) return go();
  node.measureInWindow((x: number, y: number, w: number, h: number) => (w && h ? ctl.run!({ x, y, w, h }, color, go) : go()));
}

const EASE = Easing.bezier(0.2, 0.85, 0.15, 1);

export function MorphLayer() {
  const { width: W, height: H } = useWindowDimensions();
  const x = useSharedValue(0), y = useSharedValue(0), w = useSharedValue(0), h = useSharedValue(0), o = useSharedValue(0), r = useSharedValue(24);
  const [color, setColor] = React.useState('#C9B8FF');
  ctl.run = (rc, col, go) => {
    lastRun = Date.now(); lastRect = rc;
    setColor(col);
    x.value = rc.x; y.value = rc.y; w.value = rc.w; h.value = rc.h; r.value = 24; o.value = 1;
    const t = { duration: 380, easing: EASE };
    x.value = withTiming(0, t); y.value = withTiming(0, t); w.value = withTiming(W, t); h.value = withTiming(H, t); r.value = withTiming(0, t);
    o.value = withDelay(330, withTiming(0, { duration: 300, easing: Easing.out(Easing.quad) }));
    // la page part presque tout de suite (avant : 150 ms d'attente après le toucher)
    setTimeout(go, 32);
  };
  // retour : la page se rétracte dans son bloc d'origine
  ctl.back = (rc) => {
    const t = { duration: 340, easing: EASE };
    x.value = 0; y.value = 0; w.value = W; h.value = H; r.value = 0; o.value = 0.9;
    x.value = withTiming(rc.x, t); y.value = withTiming(rc.y, t); w.value = withTiming(rc.w, t); h.value = withTiming(rc.h, t); r.value = withTiming(24, t);
    o.value = withDelay(160, withTiming(0, { duration: 260, easing: Easing.out(Easing.quad) }));
  };
  // Uniquement des transformations (GPU) : animer left/top/width/height recalculait la mise en page à chaque image.
  const st = useAnimatedStyle(() => {
    const sx = Math.max(0.001, w.value / W), sy = Math.max(0.001, h.value / H);
    return { opacity: o.value, borderRadius: r.value / Math.min(sx, sy), transform: [{ translateX: x.value }, { translateY: y.value }, { scaleX: sx }, { scaleY: sy }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: 'left top', overflow: 'hidden', borderWidth: 1, borderColor: `${color}55`, backgroundColor: 'rgba(16,12,26,0.92)' } as any, st]}>
      <LinearGradient colors={[`${color}30`, 'rgba(255,255,255,0.03)', `${color}10`]} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} style={StyleSheet.absoluteFill} />
    </Animated.View>);
}
