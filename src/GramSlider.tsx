import React, { useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { gramStep } from './lib/nutrition';
import { hTick } from './haptics';
import { T, c } from './ui';

/** Curseur de grammes : pas proportionnel à la portion de départ (200 g -> 10 g, 50 g -> 2 g), retour haptique à chaque cran. */
export function GramSlider({ value, base, onChange }: { value: number; base: number; onChange: (g: number) => void }) {
  const step = gramStep(base), max = Math.max(base * 3, 100);
  const [w, setW] = useState(1);
  const set = (x: number) => {
    const g = Math.max(step, Math.min(max, Math.round(((x / w) * max) / step) * step));
    if (g !== value) { hTick(); onChange(g); }
  };
  const pan = Gesture.Pan().minDistance(0).onBegin((e) => runOnJS(set)(e.x)).onUpdate((e) => runOnJS(set)(e.x));
  const pct = Math.min(1, value / max);
  return (
    <View>
      <GestureDetector gesture={pan}>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 34, justifyContent: 'center' }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)' }}>
            <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: c.accent, shadowColor: c.accent, shadowOpacity: 0.9, shadowRadius: 8 }} />
          </View>
          <View style={{ position: 'absolute', left: `${pct * 100}%`, marginLeft: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', shadowColor: c.accent, shadowOpacity: 1, shadowRadius: 8 }} />
        </View>
      </GestureDetector>
      <T mute size={12}>pas de {step} g</T>
    </View>
  );
}
