import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { useStore } from './store';

/**
 * Réglages de fluidité, lus partout sans re-rendu.
 * `light` = animations allégées : les cartes apparaissent par un simple fondu, pas de fluide d'Olos ni de plantes qui bougent.
 */
export const perf = { light: false };

/** Synchronise les réglages (appelé une fois, dans les services). */
export function usePerfSettings() {
  const { settings } = useStore();
  perf.light = !!settings.lightFx;
}

/**
 * Mesure de fluidité affichée en haut de l'écran (Profil > Fluidité) :
 * images par seconde du fil d'interface (UI) et du fil JavaScript (JS), et nombre d'à-coups
 * (images de plus de 34 ms, soit au moins une image sautée) sur les 5 dernières secondes.
 */
export function PerfHud() {
  const { settings } = useStore();
  if (!settings.perfHud) return null;
  return <Hud />;
}
function Hud() {
  const bottom = useSafeAreaInsets().bottom;
  const uiFrames = useSharedValue(0), uiJank = useSharedValue(0), last = useSharedValue(0);
  useFrameCallback((f) => {
    'worklet';
    uiFrames.value += 1;
    if (last.value && f.timestamp - last.value > 34) uiJank.value += 1;
    last.value = f.timestamp;
  });
  const js = useRef({ n: 0, jank: 0, t: 0 });
  const [txt, setTxt] = useState('…');
  const hist = useRef<number[]>([]);
  useEffect(() => {
    let id = 0;
    const tick = (t: number) => {
      if (js.current.t && t - js.current.t > 34) js.current.jank += 1;
      js.current.t = t; js.current.n += 1;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    let prev = Date.now();
    const iv = setInterval(() => {
      const now = Date.now(), dt = (now - prev) / 1000; prev = now;
      const ui = Math.round(uiFrames.value / dt), jsf = Math.round(js.current.n / dt);
      hist.current.push(uiJank.value + js.current.jank); if (hist.current.length > 10) hist.current.shift();
      const jank = hist.current.reduce((a, b) => a + b, 0);
      uiFrames.value = 0; uiJank.value = 0; js.current.n = 0; js.current.jank = 0;
      setTxt(`UI ${ui} · JS ${jsf} · à-coups ${jank}`);
    }, 500);
    return () => { cancelAnimationFrame(id); clearInterval(iv); };
  }, []);
  return (
    <View pointerEvents="none" style={[st.wrap, { bottom: bottom + 2 }]}>
      <Text style={st.txt}>{txt}</Text>
    </View>);
}
const st = StyleSheet.create({
  wrap: { position: 'absolute', alignSelf: 'center', zIndex: 999, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.75)' },
  txt: { color: '#B8F5C8', fontFamily: 'Geist_500Medium', fontSize: 11 },
});
