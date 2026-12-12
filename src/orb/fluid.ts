import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Le fluide d'Olos : chaque élément de la page (carte, anneau, jauge, rail) s'inscrit ici quand Olos
 * donne l'énergie. L'effet visuel (EnergyFX) envoie un filet de fluide vers chacun, et l'élément se
 * remplit au moment exact où le fluide arrive (même formule des deux côtés).
 */
export const OLOS_SIZE = 88;

export interface FluidTarget {
  id: number; gen: number; at: number;
  x: number; y: number; w: number; h: number;   // rectangle à l'écran
  px: number; py: number;                       // point d'arrivée du fluide
  delay: number;                                // ms entre l'éclat d'Olos et l'arrivée
  color?: string; hint?: string; key?: string;
  node?: { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void };
}
export const fluidTargets = new Map<number, FluidTarget>();
let nextId = 1;
export const newFluidId = () => nextId++;

export const FLUID = { launch: 280, msPerPx: 1.35, max: 1500, fill: 1000 };
/** Le fluide entre par le côté gauche de l'élément (il remonte le long du rail d'Olos). */
export const fluidPoint = (x: number, y: number, w: number, h: number) => ({ x: x + Math.min(26, w * 0.25), y: y + Math.min(h * 0.6, h - 10) });
export const arrivalMs = (ax: number, ay: number, x: number, y: number) =>
  Math.min(FLUID.max, FLUID.launch + Math.hypot(x - ax, y - ay) * FLUID.msPerPx);

/** Position de repos d'Olos : coin bas gauche, juste au-dessus de la barre d'onglets. */
export function useOlosAnchor() {
  const { width: W, height: H } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const bottom = 46 + Math.max(ins.bottom, 8);
  const top = H - bottom - OLOS_SIZE;
  return { left: 2, top, size: OLOS_SIZE, cx: 2 + OLOS_SIZE / 2, cy: top + OLOS_SIZE / 2, W, H, safeTop: ins.top };
}

/** Cibles inscrites lors de la dernière énergie (donc sur l'écran affiché). */
export const currentTargets = () => {
  let g = 0; fluidTargets.forEach((t) => { g = Math.max(g, t.gen); });
  return [...fluidTargets.values()].filter((t) => t.gen === g);
};
/** Re-mesure une cible (la page a pu défiler) avant qu'Olos s'en approche. */
export const measureTarget = (t: FluidTarget) => new Promise<FluidTarget | null>((res) => {
  if (!t.node?.measureInWindow) return res(t);
  t.node.measureInWindow((x, y, w, h) => res(w ? { ...t, x, y, w, h } : null));
});
