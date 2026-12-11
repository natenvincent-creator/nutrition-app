import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia';
import { useDerivedValue, useSharedValue, withRepeat, withSequence, withTiming, Easing } from 'react-native-reanimated';

export type Mood = 'ok' | 'late' | 'angry';
const COLORS: Record<Mood, string> = { ok: '#8B5CF6', late: '#F59E0B', angry: '#EF4444' };

/**
 * Orbe LED globale (le coach IA). Premier jet :
 * - intensité = avancement de l'objectif (0..1) ; apparence constante dans le temps, seule la couleur change avec l'humeur ;
 * - flotte doucement (une seule animation Reanimated, pas de boucle JS -> économe en batterie) ;
 * - `compact` = simple lueur discrète sur les écrans de saisie.
 * TODO : se cacher dans les coins, réagir aux touches, messages du coach.
 */
export function Orb({ progress, mood = 'ok', compact = false }: { progress: number; mood?: Mood; compact?: boolean }) {
  const { width } = useWindowDimensions();
  const size = compact ? 28 : 56;
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withSequence(withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.sin) })), -1);
  }, []);
  const cy = useDerivedValue(() => size + 8 + t.value * 10);
  const intensity = 0.25 + 0.75 * Math.max(0, Math.min(1, progress));
  const col = COLORS[mood];
  return (
    <Canvas style={[s.canvas, { width: size * 2, height: size * 2 + 30, left: width - size * 2 - 8 }]} pointerEvents="none">
      <Circle cx={size} cy={cy} r={size}>
        <RadialGradient c={vec(size, size + 8)} r={size} colors={[col, col + '00']} positions={[0.15 * intensity + 0.1, 1]} />
      </Circle>
      <Circle cx={size} cy={cy} r={size * 0.28} color="#FFFFFF" opacity={0.4 + 0.6 * intensity} />
    </Canvas>
  );
}
const s = StyleSheet.create({ canvas: { position: 'absolute', top: 40 } });
