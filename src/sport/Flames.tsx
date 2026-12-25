import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const D = 'M6 1C7 4 10.500 6 10.500 10A4.500 4.500 0 0 1 1.500 10C1.500 8 2.500 7 3.500 6C3.700 7.200 4.300 7.800 5 8C5 5.500 5 3 6 1Z';
/** Niveau d'un exercice en petites flammes blanches (le lien avec Olos) : 1 débutant, 2 intermédiaire, 3 avancé. */
export const Flames = React.memo(function Flames({ level, size = 13 }: { level: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessible accessibilityLabel={['Débutant', 'Intermédiaire', 'Avancé'][level - 1]}>
      {[1, 2, 3].map((i) => (
        <Svg key={i} width={size * 0.75} height={size} viewBox="0 0 12 16">
          <Path d={D} fill={i <= level ? '#FFFFFF' : 'none'} stroke="#FFFFFF" strokeOpacity={i <= level ? 1 : 0.28} strokeWidth={1} />
        </Svg>))}
    </View>);
});
