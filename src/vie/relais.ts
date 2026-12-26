import { RefObject, useEffect } from 'react';
import { makeMutable, useAnimatedStyle } from 'react-native-reanimated';

/** Visibilité de son dessin habituel : fondu quand il part en scène et quand il en revient. */
export const presence = makeMutable(1);
export const usePresence = () => useAnimatedStyle(() => ({ opacity: presence.value }));

/** Où chaque page dessine Olos (cadre carré de `size`), pour qu'il parte de là et y revienne au pixel près, même si la page a défilé. */
const places: Record<string, { ref: RefObject<any>; size: number }> = {};
export function useOlosPlace(route: string, ref: RefObject<any>, size: number) {
  useEffect(() => { const p = (places[route] = { ref, size }); return () => { if (places[route] === p) delete places[route]; }; }, [route, size]);
}
export const placeOf = (route: string) => places[route];
