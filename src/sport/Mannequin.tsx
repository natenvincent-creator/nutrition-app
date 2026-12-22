import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { FIGURE_PNG } from './figureMap';
import { info } from '../data/liftInfo';
import { useMannequinPrefs } from './mannequinPrefs';
import { Anim, animOf, animOfPose } from './mannequin';
import { MannequinView } from './mannequin/MannequinView';

/** Sans charge (routines de récupération) : on garde seulement banc, barre fixe, montants et appuis. */
const bareCache = new Map<Anim, Anim>();
function bareOf(a: Anim): Anim {
  let b = bareCache.get(a);
  if (!b) {
    const keep = (a.eq ?? []).map((e, i) => [e, i] as const).filter(([e]) => ['bench', 'bar', 'post', 'pad'].includes(e.t));
    const sh = a.B?.shift;
    const shift = sh ? Object.fromEntries(keep.map(([, i], j) => [j, sh[i]] as const).filter((x) => x[1])) : undefined;
    b = { ...a, eq: keep.map((x) => x[0]), B: a.B ? { ...a.B, shift } : a.B };
    bareCache.set(a, b);
  }
  return b;
}

/**
 * Mannequin d'un exercice. Fixe : deux images pré-rendues (corps + halo du muscle teinté).
 * Animé : dessin Skia interpolé sur le thread UI. Corps, couleur et animation suivent les réglages.
 */
export const Mannequin = React.memo(function Mannequin({ id, pose, size, animate, sex: forced, speed, paused, bare }: { id?: string; pose?: string; size: number; animate?: boolean; sex?: 'h' | 'f'; speed?: number; paused?: boolean; bare?: boolean }) {
  const prefs = useMannequinPrefs();
  const sex = forced ?? prefs.sex;
  const src = (id && FIGURE_PNG[`${id}|${sex}`]) || FIGURE_PNG[`pose-${pose ?? (id ? info(id).pose : 'bench')}|${sex}`] || FIGURE_PNG['pose-bench|h'];
  const still = (
    <>
      <Image source={src[0]} fadeDuration={0} style={{ position: 'absolute', width: size, height: size }} />
      <Image source={src[1]} fadeDuration={0} style={{ position: 'absolute', width: size, height: size, tintColor: prefs.color, opacity: 0.55 }} />
    </>);
  if ((animate && prefs.anim) || bare) {
    const a0 = id ? animOf(id) : animOfPose(pose ?? 'bench'), anim = bare ? bareOf(a0) : a0;
    // l'image fixe reste affichée le temps que le dessin animé se prépare : plus de case vide en défilant
    return <Live size={size} still={bare ? null : still}><MannequinView anim={anim} sex={sex} size={size} accent={prefs.color} speed={speed} paused={paused || !(animate && prefs.anim)} /></Live>;
  }
  return <View style={{ width: size, height: size }}>{still}</View>;
});

function Live({ size, still, children }: { size: number; still: React.ReactNode; children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { let b = 0; const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setReady(true)); }); return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); }; }, []);
  return (
    <View style={{ width: size, height: size }}>
      {!ready && still}
      {children}
    </View>);
}
