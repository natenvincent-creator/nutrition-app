import { onTabTop } from './lib/tabTop';
import React, { forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AppState, Dimensions, Keyboard, Platform, ScrollView, ScrollViewProps, StyleSheet, TextInput } from 'react-native';
import Animated, { Easing, makeMutable, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { NavigationContext } from '@react-navigation/native';
import { DockSlot, NO_SLOT, useDockEnd } from './nav/footer';

/**
 * Gestion du clavier pour toute l'appli.
 * - `kb` : hauteur du clavier (px), animée sur le fil d'interface (aucun re-rendu React).
 * - KeyboardLift : remonte le contenu d'un écran au-dessus du clavier, en douceur.
 * - KScroll : ScrollView qui fait défiler le champ actif pour qu'il reste visible, et ferme le clavier au glissement.
 *   Dans une page empilée, il descend jusqu'au bas de l'écran et garde la place d'Olos sous le dernier élément.
 * - Olos et la barre d'onglets lisent aussi `kb` pour se replacer (voir Orb.tsx et TabBar.tsx).
 */
export const kb = makeMutable(0);
/** Haut réel du clavier à l'écran (barre d'outils Samsung/Gboard comprise) et sa hauteur annoncée : sert à corriger un écart éventuel. */
let lastTop = 0, lastH = 0;
const topListeners = new Set<() => void>();
let open = false;
const openListeners = new Set<(o: boolean) => void>();

let started = false;
/** Branche les écouteurs clavier une seule fois (appelé depuis l'écran racine). */
export function startKeyboard() {
  if (started) return; started = true;
  const set = (h: number, ms: number) => {
    kb.value = withTiming(h, { duration: ms, easing: Easing.out(Easing.cubic) });
    const o = h > 0;
    if (o !== open) { open = o; openListeners.forEach((f) => f(o)); }
  };
  // aperçu web : pas de vrai clavier, on le simule (utilisé pour les captures d'écran)
  if (Platform.OS === 'web' && typeof window !== 'undefined') (window as any).__setKb = (h: number) => set(h, 0);
  const show = (e: any) => { lastTop = e?.endCoordinates?.screenY ?? 0; lastH = Math.round(e?.endCoordinates?.height ?? 0); topListeners.forEach((f) => f()); showH(e); };
  const showH = (e: any) => set(Math.round(e?.endCoordinates?.height ?? 0), Platform.OS === 'ios' ? Math.min(400, e?.duration || 250) : 230);
  const hide = (e: any) => set(0, Platform.OS === 'ios' ? Math.min(400, e?.duration || 250) : 180);
  // Filet de sécurité : si le clavier est fermé mais que la hauteur est restée bloquée (événement de fermeture perdu),
  // la page garde un grand vide en bas. On remet la hauteur à zéro.
  const heal = () => {
    if (kb.value <= 0 && !open) return;
    // Aucun champ de saisie actif => le clavier est forcément fermé, même si l'événement de fermeture s'est perdu.
    const focused = (TextInput as any).State?.currentlyFocusedInput?.();
    if (!focused || !Keyboard.isVisible()) set(0, 120);
  };
  AppState.addEventListener('change', (st) => { if (st === 'active') setTimeout(heal, 300); });
  setInterval(heal, 1500);
  // « Will » arrive avant l'animation du clavier (iOS, et Android récent), « Did » sert de filet de sécurité.
  Keyboard.addListener('keyboardWillShow', show); Keyboard.addListener('keyboardDidShow', show);
  Keyboard.addListener('keyboardWillHide', hide); Keyboard.addListener('keyboardDidHide', hide);
}

/** true tant que le clavier est affiché (ne re-rend que quand il s'ouvre ou se ferme). */
export function useKeyboardOpen() {
  const [o, setO] = useState(open);
  useEffect(() => { openListeners.add(setO); setO(open); return () => { openListeners.delete(setO); }; }, []);
  return o;
}

/** L'écran est-il celui affiché ? (vrai aussi hors navigateur, ex. l'accueil guidé). */
function useFocused() {
  const nav = useContext(NavigationContext);
  const [f, setF] = useState(nav ? nav.isFocused() : true);
  useEffect(() => {
    if (!nav) return;
    setF(nav.isFocused());
    const a = nav.addListener('focus', () => setF(true)), b = nav.addListener('blur', () => setF(false));
    return () => { a(); b(); };
  }, [nav]);
  return f;
}

/** Remonte le contenu au-dessus du clavier (seul l'écran affiché bouge). */
export function KeyboardLift({ children, bottom = 0 }: { children: React.ReactNode; bottom?: number }) {
  const focused = useFocused();
  const on = useSharedValue(focused ? 1 : 0);
  useEffect(() => { on.value = focused ? 1 : 0; }, [focused]);
  const box = useRef<any>(null);
  // Écart entre le bas de cet écran et le haut réel du clavier : Android annonce parfois une hauteur trop courte
  // (barre d'outils du clavier, zone de navigation), et la barre de saisie restait alors cachée derrière.
  const extra = useSharedValue(0);
  useEffect(() => {
    const measure = () => {
      if (!lastTop || !lastH) return;
      setTimeout(() => box.current?.measureInWindow?.((_x: number, y: number, _w: number, h: number) => {
        if (!h) return;
        const gap = y + h - lastTop - Math.max(0, lastH - bottom);
        extra.value = Math.max(0, Math.min(120, Math.round(gap)));
      }), 80);
    };
    topListeners.add(measure);
    return () => { topListeners.delete(measure); };
  }, [bottom]);
  const st = useAnimatedStyle(() => ({ paddingBottom: on.value && kb.value > 0 ? Math.max(0, kb.value - bottom + extra.value * Math.min(1, kb.value / 80)) : 0 }));
  return <Animated.View ref={box} collapsable={false} style={[{ flex: 1 }, st]}>{children}</Animated.View>;
}

/** ScrollView qui garde le champ en cours de saisie visible au-dessus du clavier. */
export const KScroll = forwardRef<any, ScrollViewProps>(function KScroll(p, ref) {
  const inner = useRef<any>(null);
  const y = useRef(0);
  const nav = useContext(NavigationContext);
  const dock = useDockEnd(!p.horizontal);
  const typing = useKeyboardOpen();
  const content = StyleSheet.flatten(p.contentContainerStyle);
  useImperativeHandle(ref, () => inner.current);
  useEffect(() => {
    if (p.horizontal) return;
    const reveal = () => {
      if (nav && !nav.isFocused()) return;
      const f: any = (TextInput as any).State?.currentlyFocusedInput?.();
      const sv: any = inner.current;
      if (!f?.measureInWindow || !sv?.measureInWindow) return;
      f.measureInWindow((_x: number, fy: number, _w: number, fh: number) => {
        sv.measureInWindow((_sx: number, sy: number, _sw: number, sh: number) => {
          if (!sh || fy + fh < sy || fy > sy + sh + 600) return;      // champ qui n'est pas dans cette liste
          const limit = sy + sh - 72;                                  // bas visible, en laissant la place d'Olos posé au-dessus du clavier
          const over = fy + fh - limit;
          if (over > 0) inner.current?.scrollTo({ y: y.current + over, animated: true });
          else if (fy < sy + 8) inner.current?.scrollTo({ y: Math.max(0, y.current - (sy + 8 - fy)), animated: true });
        });
      });
    };
    const sub = Keyboard.addListener('keyboardDidShow', () => setTimeout(reveal, 60));
    const off = onTabTop(() => { if (nav?.isFocused()) inner.current?.scrollTo({ y: 0, animated: true }); });
    return () => { sub.remove(); off(); };
  }, [p.horizontal, nav]);
  return (
    <DockSlot.Provider value={NO_SLOT}><ScrollView overScrollMode="never" ref={inner} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      scrollEventThrottle={64} {...p} contentContainerStyle={dock || typing ? [content, { paddingBottom: (Number(content?.paddingBottom) || 0) + dock + (typing && !p.horizontal ? 72 : 0) }] : p.contentContainerStyle}
      onScroll={(e) => { y.current = e.nativeEvent.contentOffset.y; p.onScroll?.(e); }} /></DockSlot.Provider>
  );
});
export const screenH = () => Dimensions.get('window').height;
