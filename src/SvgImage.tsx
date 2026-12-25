import React, { memo } from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { RASTER } from './rasterMap';
import { BigImage } from './nav/near';

/**
 * Grand dessin fixe (décor, scène, plante). Il est pré-rendu en image (scripts/raster-svg.mjs) : le GPU l'affiche
 * en une seule passe, au lieu de centaines de vues SVG à analyser et composer à chaque changement de page.
 * `slice` = remplit la zone en recadrant (comme preserveAspectRatio="xMidYMid slice").
 */
export const SvgImage = memo(({ xml, width, height, slice, style }: { xml: string; width?: number; height?: number; slice?: boolean; style?: StyleProp<ImageStyle> }) => {
  const src = RASTER.get(xml);
  if (src != null) return <BigImage source={src} fadeDuration={0} resizeMode={slice ? 'cover' : 'stretch'} style={[width != null ? { width, height } : { width: '100%', height: '100%' }, style]} />;
  return <SvgXml xml={xml} width={width ?? '100%'} height={height ?? '100%'} preserveAspectRatio={slice ? 'xMidYMid slice' : undefined} />;
});
