import React, { createContext, useContext, useLayoutEffect } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Le cadre de page (StackFrame) prête sa bande du bas, celle d'Olos, au bouton principal de la page. */
export const FooterSlot = createContext<(taken: boolean) => void>(() => {});
/**
 * La page défile jusqu'au bas de l'écran, sous Olos : `h` est la hauteur de sa bande (0 : rien à réserver), `take` prévient
 * le cadre que la page s'en charge. KScroll le fait tout seul, en ajoutant cette hauteur sous le dernier élément.
 */
export const DockSlot = createContext<{ h: number; take: (under: boolean) => void }>({ h: 0, take: () => {} });
export const NO_SLOT = { h: 0, take: () => {} };
/** Pour la liste principale d'une page : la fait descendre jusqu'au bas de l'écran et rend la hauteur à ajouter sous son dernier élément. */
export function useDockEnd(on = true) {
  const { h, take } = useContext(DockSlot);
  useLayoutEffect(() => { if (!on) return; take(true); return () => take(false); }, [take, on]);
  return on ? h : 0;
}
/** Hauteur de la bande du bas où Olos se pose. */
export const dockHeight = (insetBottom: number) => Math.max(insetBottom, 8) + 74;

/** Marge sous le dernier élément d'une page qui a un <Footer> : juste la hauteur du bouton (sans lui, prendre PAGE_END). */
export const useFooterEnd = () => dockHeight(useSafeAreaInsets().bottom) + 12;

/**
 * Bouton principal d'une page, posé dans la bande du bas à côté d'Olos (qui reste à gauche).
 * Tant qu'il est affiché, la page défile jusque sous la bande et s'y fond : il ne recouvre plus le contenu.
 */
export function Footer({ children }: { children: React.ReactNode }) {
  const take = useContext(FooterSlot), bottom = useSafeAreaInsets().bottom, h = dockHeight(bottom);
  useLayoutEffect(() => { take(true); return () => take(false); }, [take]);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h + 30 }}>
      <LinearGradient pointerEvents="none" colors={['rgba(9,8,12,0)', 'rgba(9,8,12,0.97)']} locations={[0, 0.3]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ position: 'absolute', left: 96, right: 16, bottom: Math.max(bottom, 10) + 14 }}>{children}</View>
    </View>);
}
