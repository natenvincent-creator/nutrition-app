import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { Canvas, Picture, createPicture, useImage } from '@shopify/react-native-skia';
import { useStore } from '../store';
import { hSuccess } from '../haptics';
import { homeAnchor } from '../serreHome';
import { play } from './sounds';
import { useOlosAnchor } from './fluid';
import { useOrbActions } from './OrbContext';
import { getPerch } from './perch';
import { endIntro, welcomeOlos } from './intro/gate';
import { END, FADE, FilmImages, Frame, Kit, REVEAL, SHORT_FROM, drawFrame, makeKit, warmUp } from './intro/film';

/** Au plus long, on attend l'accueil ce temps-là avant de lancer le film quand même. */
const MAX_WAIT = 2500;
/** Garde-fou : quoi qu'il arrive (image illisible, dessin refusé par le téléphone), l'appli s'ouvre au bout de ce temps. */
const GIVE_UP = 16000;
/** Taille d'Olos à côté de sa phrase, sur l'accueil (OlosLine). */
const PERCH_SIZE = 100;

/**
 * Intro de Holmos (dessin : intro/film.ts). Trois règles pour qu'elle ne saccade pas :
 * - elle ne part qu'une fois les images chargées et l'accueil construit derrière ;
 * - tout est peint dans un seul canevas, sur le fil d'interface ;
 * - son horloge n'avance jamais de plus d'une image à la fois : un à-coup la ralentit, il ne fait pas sauter une scène.
 * Un toucher la passe. « Intro rapide » (Préférences) ne joue que la fin.
 */
export function SplashSerre({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const { ready, settings } = useStore();
  const jungle = useImage(require('../../assets/intro/intro-jungle.webp')), canopee = useImage(require('../../assets/intro/intro-canopee.webp')), canopeeLit = useImage(require('../../assets/intro/intro-canopee-lit.webp'));
  const socle = useImage(require('../../assets/intro/intro-socle.webp')), verre = useImage(require('../../assets/intro/intro-verre.webp')), details = useImage(require('../../assets/intro/intro-details.webp'));
  const feuillage = useImage(require('../../assets/intro/intro-feuillage.webp')), flou = useImage(require('../../assets/intro/intro-flou.webp'));
  const kit = useMemo(() => (jungle && canopee && canopeeLit && socle && verre && details && feuillage && flou ? makeKit({ jungle, canopee, canopeeLit, socle, verre, details, feuillage, flou } as FilmImages) : null), [jungle, canopee, canopeeLit, socle, verre, details, feuillage, flou]);
  const over = useRef(false);
  const finish = () => { if (over.current) return; over.current = true; onReveal(); endIntro(); onDone(); };
  useEffect(() => { const id = setTimeout(finish, GIVE_UP); return () => clearTimeout(id); }, []);
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 100 }]}>
      {ready && kit ? <Film kit={kit} short={!!settings.quickIntro} onReveal={onReveal} onDone={finish} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: '#020203' }]} />}
      <Pressable accessibilityLabel="Passer l'intro" onPress={finish} style={StyleSheet.absoluteFill} />
    </View>);
}

function Film({ kit, short, onReveal, onDone }: { kit: Kit; short: boolean; onReveal: () => void; onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const corner = useOlosAnchor();
  const { energize } = useOrbActions();
  const start = short ? SHORT_FROM : 0;
  const t = useSharedValue(start), on = useSharedValue(false), broken = useSharedValue(false);
  // la cloche du film est posée là où l'accueil la montre ; Olos finit là où l'accueil l'attend
  const place = (): Frame => { const p = getPerch(); return { W, H, top: homeAnchor.y ?? H * 0.13, ...(p ? { x: p.cx, y: p.cy - 8 + PERCH_SIZE * 0.11, size: PERCH_SIZE } : { x: corner.cx, y: corner.cy + corner.size * 0.11, size: corner.size }) }; };
  const frame = useSharedValue<Frame>(place());

  // départ : l'accueil est mesuré, et le fil JavaScript a rendu deux images à l'heure de suite (il a fini de construire)
  useEffect(() => {
    let id = 0, calm = 0, last = performance.now(); const from = last;
    const wait = (now: number) => {
      calm = now - last < 40 ? calm + 1 : 0; last = now;
      if ((homeAnchor.y != null && calm >= 3) || now - from > MAX_WAIT) { frame.value = place(); on.value = true; return; }
      id = requestAnimationFrame(wait);
    };
    id = requestAnimationFrame(wait);
    return () => cancelAnimationFrame(id);
  }, []);
  useFrameCallback((f) => {
    'worklet';
    if (!on.value || t.value >= END) return;
    t.value = Math.min(END, t.value + Math.min(34, f.timeSincePreviousFrame ?? 16) / 1000);
  });
  // Olos a pu se percher pendant le film ; au premier lancement, il va sur la page de bienvenue
  const settle = () => { frame.value = place(); welcomeOlos.measure?.((x, y, w) => { frame.value = { ...place(), x: x + w / 2, y: y + w * 0.61, size: w }; }); };
  const reveal = () => { endIntro(); energize(); onReveal(); };
  const done = () => { hSuccess(); onDone(); };
  useAnimatedReaction(() => t.value > 2, (now, was) => { if (now && !was && !short) runOnJS(play)('splash'); });
  useAnimatedReaction(() => t.value > 7.55, (now, was) => { if (now && !was) runOnJS(settle)(); });
  useAnimatedReaction(() => t.value > REVEAL, (now, was) => { if (now && !was) runOnJS(reveal)(); });
  useAnimatedReaction(() => broken.value, (now, was) => { if (now && !was) runOnJS(onDone)(); });
  useAnimatedReaction(() => t.value >= END, (now, was) => { if (now && !was) runOnJS(done)(); });

  const picture = useDerivedValue(() => createPicture((c) => {
    'worklet';
    if (broken.value) return;
    // une erreur de dessin ne doit jamais empêcher l'appli de s'ouvrir : on passe l'intro
    try { if (on.value) drawFrame(c, kit, t.value, frame.value, start); else warmUp(c, kit, frame.value); } catch (e) { broken.value = true; }
  }));
  const root = useAnimatedStyle(() => ({ opacity: 1 - Math.max(0, Math.min(1, (t.value - FADE) / (END - FADE))) }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, root]}><Canvas style={StyleSheet.absoluteFill}><Picture picture={picture} /></Canvas></Animated.View>;
}
