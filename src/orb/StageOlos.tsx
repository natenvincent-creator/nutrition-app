import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OlosArt } from './OlosArt';
import { useOrb } from './OrbContext';
import { leavePerch, setPerch, usePerched } from './perch';
import { useViePlaying } from '../vie/activite';
import { useOlosPlace, usePresence } from '../vie/relais';
import { talk } from './talk';
import { hTap } from '../haptics';

/** Suit la place d'Olos dans une page qui défile. `spot` : son centre dans le contenu ; `scroll` : le défilement. */
export function useStagePerch(route: string) {
  const ins = useSafeAreaInsets(), { height: H } = useWindowDimensions();
  const p = useRef({ x: 0, y: 0, scroll: 0, on: false });
  const place = useCallback(() => {
    const { x, y, scroll, on } = p.current, cy = ins.top + 4 + y - scroll;
    if (on && y > 0 && cy > ins.top + 20 && cy < H - 130) setPerch({ cx: x, cy, route }); else leavePerch(route);
  }, [ins.top, H, route]);
  useFocusEffect(useCallback(() => { p.current.on = true; place(); return () => { p.current.on = false; leavePerch(route); }; }, [place]));
  return {
    spot: useCallback((x: number, y: number) => { p.current.x = x; p.current.y = y; place(); }, [place]),
    scroll: useCallback((y: number) => { p.current.scroll = y; place(); }, [place]),
  };
}

/** Olos dessiné dans le décor d'une page. S'il a un message à dire, il retourne parler dans son coin (`rest` prend sa place). */
export function StageOlos({ route, size, bandana, rest, touch = true }: { route: string; size: number; bandana?: boolean; rest?: React.ReactNode; touch?: boolean }) {
  const { mood, message } = useOrb();
  const acting = useViePlaying(), here = usePerched() === route && !message, box = useRef<any>(null), shown = usePresence();
  useOlosPlace(route, box, size);
  // Olos reste monté une fois la page vue : caché et figé quand il n'est pas là (pas de canevas recréé à chaque arrivée)
  const [seen, setSeen] = useState(here);
  useEffect(() => { if (here) setSeen(true); }, [here]);
  const op = useSharedValue(here ? 1 : 0);
  useEffect(() => { op.value = withTiming(here ? 1 : 0, { duration: here ? 260 : 120 }); }, [here]);
  const fade = useAnimatedStyle(() => ({ opacity: op.value }));
  return (
    <View ref={box} collapsable={false} pointerEvents={touch ? 'box-none' : 'none'} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {!here && rest}
      {seen && (
        <Animated.View pointerEvents={here && touch ? 'auto' : 'none'} style={[{ position: 'absolute' }, fade]}>
          <Pressable disabled={!touch || !here} accessibilityRole="button" accessibilityLabel="Parler à Olos" onPress={() => { hTap(); talk.open(); }}><Animated.View style={shown}><OlosArt size={size} mood={mood} bandana={bandana} paused={!here || acting} /></Animated.View></Pressable>
        </Animated.View>)}
    </View>);
}
