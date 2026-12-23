import React, { memo, useEffect } from 'react';
import { Image, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { LEAF_DAYS, Plant } from '../lib/plant';

const IMG = { frond: require('../../assets/plante/fronde.png'), flower: require('../../assets/plante/fleur.png'), sprout: require('../../assets/plante/pousse.png'), pot: require('../../assets/plante/pot.png') };
// [angle en degrés, taille] : du cœur vers l'extérieur, de chaque côté, comme une vraie fougère en pot
const FRONDS: [number, number][] = [[10, 0.8], [-14, 0.86], [36, 0.86], [-40, 0.88], [-2, 0.98], [58, 0.84], [-62, 0.86], [24, 0.98], [-28, 0.98]];
const FLOWERS: [number, number][] = [[2, 1.22], [-26, 1.1], [28, 1.12], [-50, 0.98], [51, 0.96], [-12, 0.86]];
const W = 300, H = 270, IW = 140, IH = 170, POT = 124, POTH = 80;
/** Largeur / hauteur du dessin. */
export const PLANT_RATIO = W / H;

/** Une feuille, une fleur ou la pousse : elle grandit depuis le pot. Seule l'échelle est animée. */
const Part = memo(function Part({ src, angle, size, on, k, i, live }: { src: number; angle: number; size: number; on: boolean; k: number; i: number; live: boolean }) {
  const g = useSharedValue(live ? 0 : on ? 1 : 0);
  useEffect(() => {
    if (!live) { g.value = on ? 1 : 0; return; }
    g.value = on ? withDelay(90 * i, withSpring(1, { damping: 13, stiffness: 80 })) : withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) });
  }, [on, live]);
  const flip = angle < 0 ? -1 : 1;
  const a = useAnimatedStyle(() => ({ opacity: Math.min(1, g.value * 3), transform: [{ rotate: `${angle - (1 - g.value) * 16 * flip}deg` }, { scale: Math.max(0.001, g.value * size) }, { scaleX: flip }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: ((W - IW) / 2) * k, top: (H - POTH + 9 - IH + 5) * k, width: IW * k, height: IH * k, transformOrigin: ['50%', `${(165 / 170) * 100}%`, 0] }, a]}><Image source={src} fadeDuration={0} style={{ width: '100%', height: '100%' }} /></Animated.View>;
});

/** La plante à un stade donné. `live` : elle pousse à l'arrivée et à chaque changement ; sinon dessin fixe (petites cartes). */
export const PlantArt = memo(function PlantArt({ p, w, live = false }: { p: Plant; w: number; live?: boolean }) {
  const k = w / W, sprout = p.days > 0 && p.leaves < 2;
  return (
    <View style={{ width: w, height: H * k }}>
      {FRONDS.slice(0, LEAF_DAYS.length).map(([a, z], i) => (live || i < p.leaves) ? <Part key={i} src={IMG.frond} angle={a} size={z} on={i < p.leaves} i={i} k={k} live={live} /> : null)}
      {FLOWERS.map(([a, z], i) => (live || i < p.flowers) ? <Part key={`f${i}`} src={IMG.flower} angle={a} size={z} on={i < p.flowers} i={live ? Math.min(i + 5, 7) : 0} k={k} live={live} /> : null)}
      {live || sprout ? <Part src={IMG.sprout} angle={0} size={1.15} on={sprout} i={0} k={k} live={live} /> : null}
      <Image source={IMG.pot} fadeDuration={0} style={{ position: 'absolute', left: ((W - POT) / 2) * k, bottom: 0, width: POT * k, height: POTH * k }} />
    </View>);
}, (a, b) => a.w === b.w && a.live === b.live && a.p.leaves === b.p.leaves && a.p.flowers === b.p.flowers && (a.p.days > 0) === (b.p.days > 0));
