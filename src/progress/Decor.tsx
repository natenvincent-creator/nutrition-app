import React from 'react';
import { Image, View } from 'react-native';
import { DECOR } from './decorMap';

/** Un décor pré-rendu, découpé dans sa planche. `k` est l'échelle de la page (largeur / 390). */
export const Decor = React.memo(function Decor({ name, k }: { name: keyof typeof DECOR; k: number }) {
  const d = DECOR[name];
  return (
    <View pointerEvents="none" style={{ width: d.w * k, height: d.h * k, overflow: 'hidden' }}>
      <Image source={d.src} fadeDuration={0} style={{ position: 'absolute', left: 0, top: -d.y * k, width: 390 * k, height: d.H * k }} />
    </View>);
});
