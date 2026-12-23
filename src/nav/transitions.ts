import { Animated, Easing } from 'react-native';
import type { StackCardInterpolationProps, StackCardInterpolatedStyle, StackNavigationOptions } from '@react-navigation/stack';
type TransitionSpec = NonNullable<StackNavigationOptions['transitionSpec']>['open'];

/**
 * Continuité entre les pages (pile).
 * Une page ouverte depuis une carte NAÎT de cette carte : elle part de son cadre exact et grandit jusqu'au plein écran.
 * Au retour (bouton ou glissement depuis le bord gauche, la page suit le doigt), elle se rétracte dans la même carte.
 * Sans carte d'origine connue, la page part du point touché ; sinon glissement latéral classique.
 */
export type Rect = { x: number; y: number; w: number; h: number };

let pending: { r: Rect; t: number } | null = null;
const touch = { x: 0, y: 0, t: 0 };
const origins = new Map<string, Rect | null>();

/** Le bloc touché (mesuré à l'écran) : origine de la prochaine page. */
export function noteOrigin(r: Rect) { pending = { r, t: Date.now() }; }
/** Dernier point touché (repli quand l'élément ne déclare pas son cadre). */
export function noteTouchPoint(x: number, y: number) { touch.x = x; touch.y = y; touch.t = Date.now(); }

/** Le dernier toucher est-il parti du bord gauche, à l'instant ? (geste de retour d'Android, qui prévient l'appli du toucher avant de le reprendre) */
export const touchedLeftEdge = () => touch.x < 48 && Date.now() - touch.t < 1500;

/** Origine attribuée à une page, fixée à sa première apparition. */
export function originFor(key: string): Rect | null {
  if (origins.has(key)) return origins.get(key)!;
  const now = Date.now();
  let r: Rect | null = null;
  if (pending && now - pending.t < 900) r = pending.r;
  else if (now - touch.t < 900) r = { x: touch.x - 80, y: touch.y - 40, w: 160, h: 80 };
  pending = null;
  origins.set(key, r);
  if (origins.size > 60) origins.delete(origins.keys().next().value as string);
  return r;
}

const EASE = Easing.bezier(0.2, 0.85, 0.15, 1);
export const OPEN: TransitionSpec = { animation: 'timing', config: { duration: 360, easing: EASE } };
export const CLOSE: TransitionSpec = { animation: 'timing', config: { duration: 300, easing: EASE } };

/** La page sous-jacente recule légèrement et s'assombrit pendant qu'une page s'ouvre par-dessus. */
const behind = (next: StackCardInterpolationProps['next']) => next
  ? [{ scale: next.progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94], extrapolate: 'clamp' }) }]
  : [];

/** Transformation de conteneur : du cadre de la carte au plein écran (transform + opacité uniquement : thread natif). */
export function fromRect(r: Rect) {
  return ({ current, next, layouts: { screen } }: StackCardInterpolationProps): StackCardInterpolatedStyle => {
    const W = screen.width, H = screen.height;
    const s0 = Math.max(0.18, Math.min(1, r.w / W));
    // la page réduite a son coin haut-gauche sur celui de la carte
    const tx0 = r.x - W / 2 + (W * s0) / 2, ty0 = r.y - H / 2 + (H * s0) / 2;
    const p = current.progress;
    return {
      cardStyle: {
        opacity: p.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
        transform: [
          { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [tx0, 0], extrapolate: 'clamp' }) },
          { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [ty0, 0], extrapolate: 'clamp' }) },
          { scale: p.interpolate({ inputRange: [0, 1], outputRange: [s0, 1], extrapolate: 'clamp' }) },
          ...behind(next),
        ],
      },
      overlayStyle: { opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55], extrapolate: 'clamp' }) },
    };
  };
}

/** Repli : la page glisse depuis la droite, la précédente recule en parallaxe (suit le doigt au retour). */
export function slide({ current, next, layouts: { screen } }: StackCardInterpolationProps): StackCardInterpolatedStyle {
  const p = current.progress;
  return {
    cardStyle: {
      transform: [
        { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [screen.width, 0], extrapolate: 'clamp' }) },
        ...(next ? [{ translateX: next.progress.interpolate({ inputRange: [0, 1], outputRange: [0, -screen.width * 0.25], extrapolate: 'clamp' }) }] : []),
      ],
    },
    overlayStyle: { opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5], extrapolate: 'clamp' }) },
  };
}

/**
 * Fiche d'exercice : elle arrive de la gauche vers la droite d'un seul mouvement, la liste recule et s'assombrit.
 * Retour par le même chemin (flèche ou geste du téléphone) : le balayage sert à changer d'onglet dans la fiche.
 */
export function fromLeft({ current, next, layouts: { screen } }: StackCardInterpolationProps): StackCardInterpolatedStyle {
  const p = current.progress;
  return {
    cardStyle: {
      opacity: p.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
      transform: [
        { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [-screen.width, 0], extrapolate: 'clamp' }) },
        ...behind(next),
      ],
    },
    overlayStyle: { opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6], extrapolate: 'clamp' }) },
  };
}

/** Fondu simple (bilan de séance). */
export function fade({ current }: StackCardInterpolationProps): StackCardInterpolatedStyle {
  return { cardStyle: { opacity: current.progress } };
}
/** Montée depuis le bas (séance en direct). */
export function fromBottom({ current, layouts: { screen } }: StackCardInterpolationProps): StackCardInterpolatedStyle {
  return { cardStyle: { transform: [{ translateY: current.progress.interpolate({ inputRange: [0, 1], outputRange: [screen.height, 0], extrapolate: 'clamp' }) }] } };
}
export const noAnim = () => ({});
void Animated;
