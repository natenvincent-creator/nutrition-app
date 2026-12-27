import { RefObject, useEffect, useSyncExternalStore } from 'react';
import { makeMutable, useAnimatedStyle, withTiming } from 'react-native-reanimated';

/** Visibilité de son dessin habituel : fondu quand il part en scène et quand il en revient. */
export const presence = makeMutable(1);
export const usePresence = () => useAnimatedStyle(() => ({ opacity: presence.value }));

/** Où chaque page dessine Olos (cadre carré de `size`), pour qu'il parte de là et y revienne au pixel près, même si la page a défilé. */
const places: Record<string, { ref: RefObject<any>; size: number }> = {};
export function useOlosPlace(route: string, ref: RefObject<any>, size: number) {
  useEffect(() => { const p = (places[route] = { ref, size }); return () => { if (places[route] === p) delete places[route]; }; }, [route, size]);
}
export const placeOf = (route: string) => places[route];

/**
 * Où Olos s'est posé ('' : dans son coin, ou en vol). En vol, c'est toujours le dessin du coin qui voyage ; celui de la page
 * n'apparaît qu'à l'arrivée, dans la même pose. La version `makeMutable` sert aux pages gelées, qui ne se redessinent plus.
 */
let landed = '', flying = false;
const landedV = makeMutable(''), subs = new Set<() => void>();
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; }, read = () => landed;
export function setLanded(route: string) { if (route === landed) return; landed = route; landedV.value = route; subs.forEach((f) => f()); }
export const useLanded = () => useSyncExternalStore(sub, read, read);
export const setFlying = (on: boolean) => { flying = on; };
export const isFlying = () => flying;
/** Son dessin dans la page : visible seulement une fois posé. */
export const useLandedStyle = (route: string) => useAnimatedStyle(() => ({ opacity: withTiming(landedV.value === route ? 1 : 0, { duration: 120 }) }), [route]);
