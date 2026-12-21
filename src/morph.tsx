import { noteOrigin, noteTouchPoint } from './nav/transitions';

/**
 * Continuité entre les pages : la page suivante naît du bloc touché (voir src/nav/transitions.ts,
 * transformation de conteneur animée par la pile, sur le thread natif, et réversible au doigt).
 */

/** Dernier point touché à l'écran : origine de la page quand l'élément touché ne déclare pas son cadre. */
export function noteTouch(x: number, y: number) { noteTouchPoint(x, y); }

/** Conservé pour compatibilité : la profondeur de pile ne pilote plus d'effet. */
export function onNavDepth(_n: number) {}

/** Mesure le bloc touché (il devient l'origine de la page), puis ouvre la page tout de suite. */
export function morphFrom(node: any, _color: string, go: () => void) {
  if (!node?.measureInWindow) return go();
  node.measureInWindow((x: number, y: number, w: number, h: number) => { if (w && h) noteOrigin({ x, y, w, h }); go(); });
}

/** L'ancien calque de morphing n'est plus nécessaire : la page elle-même fait la continuité. */
export function MorphLayer() { return null; }
