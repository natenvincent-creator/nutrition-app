import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { INPUT_ROUTES, useOrb } from './OrbContext';
import { OlosArt } from './OlosArt';
import { tapLine } from '../services/coach';
import { hTap, hWarn } from '../haptics';
import { c, font } from '../ui';

export const OLOS_SIZE = 88;
const COACH_ROUTES = ['Sport', 'Séance', 'Cardio'];

/** Position fixe d'Olos : coin bas gauche, juste au-dessus de la barre d'onglets. Partagée avec l'intro. */
export function useOlosAnchor() {
  const { height: H } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const bottom = 62 + Math.max(ins.bottom, 8);
  return { left: 2, top: H - bottom - OLOS_SIZE, size: OLOS_SIZE, cx: 2 + OLOS_SIZE / 2, cy: H - bottom - OLOS_SIZE / 2 };
}

/**
 * Olos : coach IA et source d'énergie de l'appli.
 * Fixé en bas à gauche (on ne peut pas le déplacer). Toucher = il parle ; il parle aussi de lui-même.
 * À chaque changement d'écran il s'illumine : c'est lui qui rallume la page (voir EnergyFX et Card).
 */
export function Olos() {
  const { mood, route, message, say, px, py, energy } = useOrb();
  const a = useOlosAnchor();
  const compact = INPUT_ROUTES.includes(route) || route === 'Profil';
  const coach = COACH_ROUTES.includes(route);
  const flash = useSharedValue(0);
  const pop = useSharedValue(1);
  const wasCoach = useRef(false);

  useEffect(() => { px.value = a.cx; py.value = a.cy; }, [a.cx, a.cy]);
  // Changement d'onglet : bref éclat, il « envoie » l'énergie.
  useEffect(() => {
    if (!energy) return;
    flash.value = withSequence(withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 650, easing: Easing.inOut(Easing.quad) }));
    pop.value = withSequence(withTiming(1.12, { duration: 140 }), withTiming(1, { duration: 450, easing: Easing.out(Easing.back(2)) }));
  }, [energy]);
  // Il met son bandana en arrivant dans la partie sport.
  useEffect(() => {
    if (coach && !wasCoach.current && route === 'Sport') say('Bandana serré. On va chercher la séance.', 'ok');
    wasCoach.current = coach;
  }, [coach, route]);

  const tap = () => {
    hTap(); if (mood !== 'ok') hWarn();
    flash.value = withSequence(withTiming(0.8, { duration: 120 }), withTiming(0, { duration: 700 }));
    pop.value = withSequence(withTiming(0.92, { duration: 90 }), withTiming(1, { duration: 400, easing: Easing.out(Easing.back(3)) }));
    say(tapLine(mood), mood === 'ok' ? 'tap' : 'warn');
  };
  const st = useAnimatedStyle(() => ({ transform: [{ scale: pop.value * (compact ? 0.72 : 1) }] }));

  return (
    <View pointerEvents="box-none" style={[st0.wrap, { left: a.left, top: a.top, width: a.size, height: a.size }]}>
      <Animated.View style={[{ width: a.size, height: a.size, opacity: compact ? 0.8 : 1, transformOrigin: 'left bottom' } as any, st]}>
        <OlosArt size={a.size} mood={mood} bandana={coach} flash={flash} dim={compact} />
      </Animated.View>
      <Pressable onPress={tap} accessibilityLabel="Parler à Olos" style={st0.hit} />
      {message && !compact && (
        <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(200)} pointerEvents="none" style={st0.bubble}>
          <Text style={st0.bubbleText}>{message}</Text>
        </Animated.View>)}
    </View>
  );
}
const st0 = StyleSheet.create({
  wrap: { position: 'absolute', zIndex: 40 },
  hit: { position: 'absolute', left: 18, top: 22, width: 56, height: 60, borderRadius: 28 },
  bubble: { position: 'absolute', left: OLOS_SIZE - 14, bottom: OLOS_SIZE * 0.5, width: 230, backgroundColor: 'rgba(22,16,40,0.94)', borderRadius: 18, borderBottomLeftRadius: 4, paddingVertical: 11, paddingHorizontal: 13, borderWidth: 1, borderColor: 'rgba(167,139,250,0.45)', shadowColor: c.accent, shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
  bubbleText: { color: c.text, fontFamily: font.medium, fontSize: 13.5, lineHeight: 19 },
});
