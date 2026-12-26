import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, SharedValue, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { OlosArt } from '../orb/OlosArt';
import { c, font } from '../ui';

/**
 * Olos qui accompagne un écran : il bondit et s'écrase à chaque `pulse`, envoie un anneau de lumière,
 * et parle dans une bulle dont le texte entre à chaque changement. Uniquement transformations et opacité (GPU).
 */
export function OlosGuide({ size = 60, line, pulse, flash }: { size?: number; line: string; pulse: number; flash?: SharedValue<number> }) {
  const hop = useSharedValue(0), ring = useSharedValue(0);
  useEffect(() => {
    if (!pulse) return;
    hop.value = withSequence(withTiming(1, { duration: 130, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 7, stiffness: 220 }));
    ring.value = 0; ring.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [pulse]);
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: -hop.value * size * 0.28 }, { scaleY: 1 + hop.value * 0.06 - (hop.value < 0.01 ? 0 : 0) }, { scaleX: 1 - hop.value * 0.04 }] }));
  const halo = useAnimatedStyle(() => ({ opacity: (1 - ring.value) * 0.55 * (ring.value > 0 ? 1 : 0), transform: [{ scale: 0.6 + ring.value * 2.6 }] }));
  return (
    <View style={st.row}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View pointerEvents="none" style={[st.ring, { width: size, height: size, borderRadius: size / 2 }, halo]} />
        <Animated.View style={body}><OlosArt size={size} bandana={false} flash={flash} /></Animated.View>
      </View>
      <View style={st.bubbleWrap}>
        <View style={st.tail} />
        <Animated.View key={line} entering={FadeInDown.duration(320)} style={st.bubble}><Text style={st.text}>{line}</Text></Animated.View>
      </View>
    </View>);
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 72 },
  ring: { position: 'absolute', borderWidth: 2, borderColor: 'rgba(201,184,255,0.9)' },
  bubbleWrap: { flex: 1, justifyContent: 'center' },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(214,206,238,0.28)', backgroundColor: 'rgba(16,13,27,0.9)' },
  tail: { position: 'absolute', left: -5, top: '50%', marginTop: -5, width: 10, height: 10, backgroundColor: 'rgba(16,13,27,0.95)', borderLeftWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(214,206,238,0.28)', transform: [{ rotate: '45deg' }] },
  text: { color: c.text, fontFamily: font.regular, fontSize: 14.5, lineHeight: 20 },
});
