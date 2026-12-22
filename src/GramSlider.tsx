import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { gramStep } from './lib/nutrition';
import { hTick } from './haptics';
import { T, c } from './ui';

/** Curseur de grammes : pas proportionnel à la portion de départ (200 g -> 10 g, 50 g -> 2 g), retour haptique à chaque cran. */
export function GramSlider({ value, base, onChange, marks, unit = 'g' }: { value: number; base: number; onChange: (g: number) => void; marks?: { g: number; label: string }[]; unit?: string }) {
  // La plage est figée à l'ouverture : sinon, quand base = valeur courante, le maximum grandit avec le curseur (effet boule de neige).
  const [ref] = useState(() => base > 0 && isFinite(base) ? base : 100);
  const top = marks?.length ? Math.max(...marks.map((m) => m.g)) : 0;
  const step = gramStep(ref), max = Math.max(ref * 3, top * 1.4, 100);
  const wRef = useRef(1), valRef = useRef(value), cb = useRef(onChange);
  valRef.current = value; cb.current = onChange;
  const [, setW] = useState(1);
  const set = (x: number) => {
    const w = Math.max(1, wRef.current);
    const raw = Math.max(0, Math.min(1, x / w));
    const g = Math.max(step, Math.min(max, Math.round((raw * max) / step) * step));
    if (g !== valRef.current) { hTick(); cb.current(g); }
  };
  const pan = Gesture.Pan().minDistance(0).onBegin((e) => runOnJS(set)(e.x)).onUpdate((e) => runOnJS(set)(e.x));
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <View>
      <GestureDetector gesture={pan}>
        <View onLayout={(e) => { wRef.current = e.nativeEvent.layout.width; setW(wRef.current); }} style={{ height: 34, justifyContent: 'center' }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)' }}>
            <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: c.accent, shadowColor: c.accent, shadowOpacity: 0.9, shadowRadius: 8 }} />
          </View>
          <View style={{ position: 'absolute', left: `${pct * 100}%`, marginLeft: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', shadowColor: c.accent, shadowOpacity: 1, shadowRadius: 8 }} />
        </View>
      </GestureDetector>
      {!!marks?.length && (
        <View style={{ height: 34 }}>
          {marks.map((m) => (
            <View key={m.label + m.g} pointerEvents="none" style={{ position: 'absolute', left: `${Math.min(92, (m.g / max) * 100)}%`, alignItems: 'center', marginLeft: -26, width: 52 }}>
              <View style={{ width: 1, height: 7, backgroundColor: 'rgba(201,184,255,0.6)' }} /><T mute size={10}>{m.label}</T>
            </View>))}
        </View>)}
      <T mute size={12}>pas de {step} {unit}</T>
    </View>
  );
}
