import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { FIGURE_PNG } from './figureMap';
import { info } from '../data/liftInfo';
import { useMannequinPrefs } from './mannequinPrefs';
import { Anim, animOf, animOfPose } from './mannequin';
import { MannequinView } from './mannequin/MannequinView';
import { PENDING_ANIM } from '../data/libraryPlan';
import { PlumeView, RepClock } from './PlumeView';
import { PLUME } from './plumeMap';
import { BodyMap } from './BodyMap';
import { BACK_KEYS, liftMuscles } from './muscles';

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

/** Le nouveau mannequin à la plume existe-t-il pour cet exercice et ce corps ? */
export const hasPlume = (id: string, sex: 'h' | 'f') => `${id}|${sex}` in PLUME;
/** Taille à partir de laquelle le mannequin à la plume s'anime (fiche, séance, carte mise en avant). */
const PLUME_MIN = 130;

/**
 * Mannequin d'un exercice. Fixe : deux images pré-rendues (corps + halo du muscle teinté).
 * Animé : dessin Skia interpolé sur le thread UI. Corps, couleur et animation suivent les réglages.
 */
export const Mannequin = React.memo(function Mannequin({ id, pose, size, animate, sex: forced, speed, paused, bare, clock }: { id?: string; pose?: string; size: number; animate?: boolean; sex?: 'h' | 'f'; speed?: number; paused?: boolean; bare?: boolean; clock?: RepClock }) {
  const prefs = useMannequinPrefs();
  const sex = forced ?? prefs.sex;
  // nouveau mannequin à la plume, quand il existe pour ce corps ; en petite taille il reste fixe (plusieurs vignettes à la fois)
  const plume = id && !bare ? PLUME[`${id}|${sex}`] : undefined;
  if (plume) {
    if (animate && prefs.anim && size >= PLUME_MIN) return <PlumeView anim={plume} size={size} speed={speed} paused={paused} clock={clock} />;
    return <Image source={plume.still} fadeDuration={0} style={{ width: size, height: size }} />;
  }
  // exercice ajouté, animation pas encore faite : on montre le muscle travaillé sur le corps, jamais un dessin d'un autre exercice
  if (id && PENDING_ANIM.has(id)) return <Neutral id={id} size={size} color={prefs.color} />;
  const src = (id && FIGURE_PNG[`${id}|${sex}`]) || FIGURE_PNG[`pose-${pose ?? (id ? info(id).pose : 'bench')}|${sex}`] || FIGURE_PNG['pose-bench|h'];
  const still = (
    <>
      <Image source={src[0]} fadeDuration={0} style={{ position: 'absolute', width: size, height: size }} />
      <Image source={src[1]} fadeDuration={0} style={{ position: 'absolute', width: size, height: size, tintColor: prefs.color, opacity: 0.55 }} />
    </>);
  if ((animate && prefs.anim) || bare) {
    const a0 = id ? animOf(id) : animOfPose(pose ?? 'bench'), anim = bare ? bareOf(a0) : a0;
    // l'image fixe reste affichée le temps que le dessin animé se prépare, et il ne bouge qu'ensuite : ni case vide, ni double image
    return <Live size={size} still={bare ? null : still}>{(ready) => <MannequinView anim={anim} sex={sex} size={size} accent={prefs.color} speed={speed} paused={paused || !ready || !(animate && prefs.anim)} />}</Live>;
  }
  return <View style={{ width: size, height: size }}>{still}</View>;
});

function Live({ size, still, children }: { size: number; still: React.ReactNode; children: (ready: boolean) => React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const a = setTimeout(() => setReady(true), 450); return () => clearTimeout(a); }, []);
  return (
    <View style={{ width: size, height: size }}>
      {!ready && still}
      {children(ready)}
    </View>);
}

function Neutral({ id, size, color }: { id: string; size: number; color: string }) {
  const m = liftMuscles(id), side = BACK_KEYS.includes(m.primary) && !['pecs', 'biceps', 'abs', 'obliques', 'quads', 'adductors'].includes(m.primary) ? 'dos' : 'face';
  const state = { ...Object.fromEntries(m.secondary.map((k) => [k, `${color}66`])), [m.primary]: color };
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><BodyMap side={side} state={state} width={size * 0.5} /></View>;
}
