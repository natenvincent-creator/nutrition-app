import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { font } from '../ui';

/** Une échelle de lettres (Nutri-Score) ou de chiffres (NOVA) : la bonne case ressort, les autres s'effacent. `at` -1 : inconnu. */
export function Ladder({ letters, colors, at }: { letters: string[]; colors: string[]; at: number }) {
  const v = useSharedValue(0);
  useEffect(() => { v.value = withDelay(500, withSpring(1, { damping: 14, stiffness: 120 })); }, [at]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.14 * v.value }] }));
  return (
    <View accessible accessibilityLabel={at < 0 ? 'Inconnu' : `${letters[at]} sur ${letters[letters.length - 1]}`} style={{ flexDirection: 'row', gap: 5, marginTop: 9, alignItems: 'center' }}>
      {letters.map((l, i) => {
        const on = i === at;
        const box = <View style={{ height: on ? 38 : 32, borderRadius: 9, backgroundColor: colors[i], opacity: at < 0 ? 0.18 : on ? 1 : 0.28, alignItems: 'center', justifyContent: 'center' }}><Text allowFontScaling={false} style={{ color: '#0C0A12', fontFamily: font.semi, fontSize: on ? 17 : 14 }}>{l}</Text></View>;
        return on ? <Animated.View key={l} style={[{ flex: 1.25 }, pop]}>{box}</Animated.View> : <View key={l} style={{ flex: 1 }}>{box}</View>;
      })}
    </View>);
}
