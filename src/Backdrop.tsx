import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { BlurMask, Canvas, Circle, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
import { c } from './ui';

/**
 * Décor de fond premium : nuit profonde + halos colorés très diffus (violet, indigo, touche de cyan et de rose).
 * Statique : aucun coût d'animation.
 */
export function Backdrop({ intensity = 1 }: { intensity?: number }) {
  const { width: W, height: H } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><Canvas style={StyleSheet.absoluteFill}>
      <Rect x={0} y={0} width={W} height={H}>
        <LinearGradient start={vec(0, 0)} end={vec(0, H)} colors={['#120A26', c.bg, '#05040A']} positions={[0, 0.5, 1]} />
      </Rect>
      <Circle cx={W * 0.15} cy={H * 0.04} r={W * 0.55} color="#7C3AED" opacity={0.32 * intensity}><BlurMask blur={90} style="normal" /></Circle>
      <Circle cx={W * 0.95} cy={H * 0.12} r={W * 0.42} color="#4F46E5" opacity={0.22 * intensity}><BlurMask blur={90} style="normal" /></Circle>
      <Circle cx={W * 0.7} cy={H * 0.02} r={W * 0.2} color="#22D3EE" opacity={0.1 * intensity}><BlurMask blur={60} style="normal" /></Circle>
      <Circle cx={W * 0.05} cy={H * 0.92} r={W * 0.45} color="#A21CAF" opacity={0.12 * intensity}><BlurMask blur={100} style="normal" /></Circle>
    </Canvas></View>
  );
}
