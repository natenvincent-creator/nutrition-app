import React, { memo } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';

/**
 * La jungle de la serre, partout dans l'app. Feuillages dessinés par scripts/jungle (node scripts/jungle/render.cjs) et
 * pré-rendus en images : une seule image par fond, rien à calculer à l'écran.
 */
const BACK = {
  canopy: require('../assets/plants/fond-canopee.webp'),
  ferns: require('../assets/plants/fond-fougeres.webp'),
  vines: require('../assets/plants/fond-lianes.webp'),
  palms: require('../assets/plants/fond-palmes.webp'),
};
const FOOT = require('../assets/plants/pied-droite.webp');
const TUFT = { a: require('../assets/plants/touffe-a.webp'), b: require('../assets/plants/touffe-b.webp'), c: require('../assets/plants/touffe-c.webp') };
type Back = keyof typeof BACK;
/** Fond de chaque page : voisines différentes, pour qu'on ne revoie jamais le même coin de serre deux fois de suite. `foot` : plantes en bas, pour les pages courtes. */
const PAGES: Record<string, [Back, ('flip' | '')?, 'foot'?]> = {
  ComptePlan: ['ferns'], ComptePrefs: ['vines'], CompteNotifs: ['palms'], CompteSante: ['canopy', '', 'foot'], CompteSync: ['vines', 'flip', 'foot'], CompteExport: ['ferns', 'flip', 'foot'],
  CompteSuppr: ['palms', 'flip', 'foot'], CompteAide: ['canopy', 'flip', 'foot'], CompteDoc: ['vines'],
  Journee: ['vines'], Portion: ['palms'], Recettes: ['canopy', '', 'foot'], Recette: ['ferns'], Frigo: ['vines', 'flip'], Menu: ['palms', '', 'foot'], Olos: ['canopy'],
  Carnet: ['ferns', '', 'foot'], SeanceIA: ['vines'], Cardio: ['palms', 'flip'], ProteinPrices: ['canopy'],
  ProgPoids: ['palms', 'flip'], ProgResume: ['ferns', 'flip'], ProgSommeil: ['palms'], ProgCorps: ['canopy'], ProgPhotos: ['vines', '', 'foot'], ProgNutrition: ['ferns'], ProgForce: ['vines'], ProgBilan: ['palms'], BilanHebdo: ['ferns', 'flip'],
  Simulateur: ['canopy', 'flip'], NiveauForce: ['vines'], Plante: ['ferns', 'flip'],
  SportProgramme: ['palms'], SportEditeur: ['vines', 'flip'], SportPretes: ['canopy'], SportBiblio: ['ferns'], SportCycle: ['palms', 'flip'], SportCourbe: ['canopy', '', 'foot'], SportMal: ['vines', '', 'foot'], SportComplet: ['ferns', 'flip'], Matin: ['palms'],
  Amis: ['canopy', 'flip', 'foot'], AmisInviter: ['ferns', 'flip'],
  SportCreer: ['palms'], SportMesSeances: ['ferns', 'flip'], SportSemaine: ['canopy'], SportRecup: ['vines', 'flip'], SportRoutine: ['ferns'],
  SportAvant: ['palms'], SportMarche: ['ferns', 'flip'], SportNouvelExo: ['canopy', 'flip', 'foot'], SportMuscle: ['vines', 'flip'],
};
/** Posé derrière la page, il ne défile pas : le contenu passe devant et la serre reste au fond. */
export const JungleBack = memo(function JungleBack({ route }: { route: string }) {
  const { width: W } = useWindowDimensions(), p = PAGES[route];
  if (!p) return null;
  const k = W / 390;
  return (
    <View pointerEvents="none" accessible={false} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
      <Image source={BACK[p[0]]} fadeDuration={0} style={{ position: 'absolute', left: 0, top: 0, width: W, height: 520 * k, transform: [{ scaleX: p[1] === 'flip' ? -1 : 1 }] }} />
      {p[2] && <Image source={FOOT} fadeDuration={0} style={{ position: 'absolute', right: 0, bottom: 0, width: 200 * k, height: 184 * k }} />}
    </View>);
});

/** Feuillage de fond de chaque onglet, derrière tout le contenu. */
export const TAB_JUNGLE: Record<string, number> = {
  Journal: require('../assets/plants/onglet-journal.webp'), Sport: require('../assets/plants/onglet-sport.webp'), Progrès: require('../assets/plants/onglet-progres.webp'),
};
/** Massifs plantés sur l'étagère de chaque onglet (scripts/jungle/onglets.cjs) ; ils frémissent une fois quand la lumière d'Olos arrive. */
const ground = (src: number, right: boolean, w: number, h: number, floor: number) => ({ x: right ? 390 : 0, y: floor, bx: right ? 390 - w : 0, by: floor + 6 - h, bw: w, bh: h, src });
export const GROUND = {
  journal: [ground(require('../assets/plants/sol-journal-g.webp'), false, 130, 190, 414), ground(require('../assets/plants/sol-journal-d.webp'), true, 130, 200, 414)],
  sport: [ground(require('../assets/plants/sol-sport-g.webp'), false, 130, 190, 438), ground(require('../assets/plants/sol-sport-d.webp'), true, 130, 180, 438)],
  progres: [ground(require('../assets/plants/sol-progres-g.webp'), false, 110, 170, 420), ground(require('../assets/plants/sol-progres-d.webp'), true, 120, 210, 420)],
};

/** Touffe éclairée, posée au sol : `cx` est son centre, `h` sa hauteur. Elle se déploie une fois avec `v`, puis ne bouge plus. */
export function Tuft({ kind = 'a', cx, h, bottom = 0, flip, o = 1, v }: { kind?: keyof typeof TUFT; cx: number; h: number; bottom?: number; flip?: boolean; o?: number; v?: SharedValue<number> }) {
  const w = (h * 150) / 130, sx = flip ? -1 : 1;
  const a = useAnimatedStyle(() => { const t = v ? Math.min(1, Math.max(0, v.value / 0.6)) : 1, g = 0.55 + 0.45 * t * (2 - t); return { opacity: o * Math.min(1, 0.25 + t), transform: [{ scaleX: sx * g }, { scaleY: g }] }; });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - w / 2, bottom, width: w, height: h, transformOrigin: '50% 100%' } as any, a]}><Image source={TUFT[kind]} fadeDuration={0} style={{ width: '100%', height: '100%' }} /></Animated.View>;
}
