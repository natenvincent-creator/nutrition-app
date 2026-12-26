import { useDiag } from '../perf';
import React, { createContext, useContext } from 'react';
import { Image, ImageProps, View } from 'react-native';

/**
 * Les 4 onglets restent montés côte à côte. Leurs grandes images de fond (décors, scènes, planches de 5 à 14 Mo une fois
 * décodées) saturent la mémoire d'image d'un téléphone modeste, qui doit alors les évincer et les décoder à nouveau à chaque
 * arrivée. Seuls l'onglet affiché et ses voisins gardent leurs grandes images ; les autres les rendent (cases vides de même taille)
 * et les retrouvent dès qu'ils deviennent voisins, donc avant qu'on y arrive.
 */
const Near = createContext(true);
export const NearProvider = Near.Provider;
export const useNear = () => useContext(Near);

/** Image lourde d'un onglet : absente de la mémoire tant que l'onglet est à plus d'une page de celui qu'on regarde. */
export function BigImage(props: ImageProps) {
  const near = useNear(), diag = useDiag();
  return near && !diag.images ? <Image {...props} /> : <View pointerEvents="none" style={props.style as any} />;
}
