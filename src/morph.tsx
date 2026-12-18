import React from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

type Rect = { x: number; y: number; w: number; h: number };
const ctl: { run: null | ((r: Rect, color: string, go: () => void) => void) } = { run: null };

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
    setColor(col);
    x.value = rc.x; y.value = rc.y; w.value = rc.w; h.value = rc.h; r.value = 24; o.value = 1;
    const t = { duration: 380, easing: EASE };
    x.value = withTiming(0, t); y.value = withTiming(0, t); w.value = withTiming(W, t); h.value = withTiming(H, t); r.value = withTiming(0, t);
    o.value = withDelay(330, withTiming(0, { duration: 300, easing: Easing.out(Easing.quad) }));
    setTimeout(go, 150);
  };
  const st = useAnimatedStyle(() => ({ left: x.value, top: y.value, width: w.value, height: h.value, borderRadius: r.value, opacity: o.value }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', overflow: 'hidden', borderWidth: 1, borderColor: `${color}55`, backgroundColor: 'rgba(16,12,26,0.92)' }, st]}>
      <LinearGradient colors={[`${color}30`, 'rgba(255,255,255,0.03)', `${color}10`]} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} style={StyleSheet.absoluteFill} />
    </Animated.View>);
}
