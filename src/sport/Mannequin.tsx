import React from 'react';
import { Image, View } from 'react-native';
import { FIGURE_PNG } from './figureMap';
import { info } from '../data/liftInfo';
import { useMannequinPrefs } from './mannequinPrefs';
import { animOf, animOfPose } from './mannequin';
import { MannequinView } from './mannequin/MannequinView';

/**
 * Mannequin d'un exercice. Fixe : deux images pré-rendues (corps + halo du muscle teinté).
 * Animé : dessin Skia interpolé sur le thread UI. Corps, couleur et animation suivent les réglages.
 */
export const Mannequin = React.memo(function Mannequin({ id, pose, size, animate, sex: forced, speed, paused }: { id?: string; pose?: string; size: number; animate?: boolean; sex?: 'h' | 'f'; speed?: number; paused?: boolean }) {
  const prefs = useMannequinPrefs();
  const sex = forced ?? prefs.sex;
  if (animate && prefs.anim) {
    const anim = id ? animOf(id) : animOfPose(pose ?? 'bench');
    return <MannequinView anim={anim} sex={sex} size={size} accent={prefs.color} speed={speed} paused={paused} />;
  }
  const src = (id && FIGURE_PNG[`${id}|${sex}`]) || FIGURE_PNG[`pose-${pose ?? (id ? info(id).pose : 'bench')}|${sex}`] || FIGURE_PNG['pose-bench|h'];
  return (
    <View style={{ width: size, height: size }}>
      <Image source={src[0]} fadeDuration={0} style={{ width: size, height: size }} />
      <Image source={src[1]} fadeDuration={0} style={{ position: 'absolute', width: size, height: size, tintColor: prefs.color, opacity: 0.55 }} />
    </View>
  );
});
