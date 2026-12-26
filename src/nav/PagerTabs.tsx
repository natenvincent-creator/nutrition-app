import { afterIntro } from '../orb/intro/gate';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, FadeOut, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Freeze } from 'react-freeze';
import {
  createNavigatorFactory, DefaultNavigatorOptions, ParamListBase, TabActionHelpers, TabNavigationState, TabRouter, TabRouterOptions, useNavigationBuilder,
} from '@react-navigation/native';
import { hTick } from '../haptics';
import { perf } from '../perf';
import { NearProvider } from './near';

/**
 * Onglets « pellicule » : les 4 pages (Accueil, Journal, Sport, Progrès) sont posées côte à côte et la bande
 * suit le doigt en direct, comme une caméra qui passe d'une pièce de la serre à l'autre. Relâché, la page se cale
 * (selon la distance et la vitesse du geste). Tout le mouvement se fait sur le thread d'interface.
 * Les onglets hors de la bande (Photo, Scan) s'ouvrent par-dessus, en fondu.
 */
type Options = { title?: string; lazy?: boolean };
type Props = DefaultNavigatorOptions<ParamListBase, string | undefined, TabNavigationState<ParamListBase>, Options, {}, any> & TabRouterOptions & {
  pages: string[];
  /** Onglets hors de la bande qui laissent la barre d'onglets visible (Scan). */
  inset?: string[];
  tabBar: (p: { state: TabNavigationState<ParamListBase>; navigation: any; descriptors: any }) => React.ReactNode;
};

/** Dernière page de la bande affichée : c'est là que ramène la croix de la page Photo. */
export const lastPager = { name: 'Accueil' };

const SPRING = { damping: 26, stiffness: 260, mass: 0.9, overshootClamping: true } as const;

function PagerTabsNavigator({ id, initialRouteName, backBehavior, children, screenListeners, screenOptions, screenLayout, pages, inset = [], tabBar }: Props) {
  const { state, navigation, descriptors, NavigationContent } = useNavigationBuilder<TabNavigationState<ParamListBase>, TabRouterOptions, TabActionHelpers<ParamListBase>, Options, any>(TabRouter, {
    id, initialRouteName, backBehavior, children, screenListeners: screenListeners as any, screenOptions, screenLayout,
  } as any);
  const { width: W } = useWindowDimensions();
  const focused = state.routes[state.index];
  const pageIdx = pages.indexOf(focused.name);
  // dernière page de la bande affichée (reste sous l'onglet Photo ouvert par-dessus)
  const lastPage = useRef(Math.max(0, pageIdx));
  if (pageIdx >= 0) lastPage.current = pageIdx;
  const cur = lastPage.current;
  lastPager.name = pages[cur];

  const x = useSharedValue(-cur * W);
  const start = useSharedValue(0);
  const fromGesture = useRef(false);
  useEffect(() => {
    if (fromGesture.current) { fromGesture.current = false; return; }
    x.value = withTiming(-cur * W, { duration: 300, easing: Easing.bezier(0.22, 1, 0.36, 1) });
  }, [cur, W]);

  // pages déjà visitées (montage paresseux, puis gardées)
  const [seen, setSeen] = useState<Record<string, boolean>>({ [pages[cur]]: true });
  useEffect(() => { if (!seen[pages[cur]]) setSeen((s) => ({ ...s, [pages[cur]]: true })); }, [cur]);
  // Les autres onglets se construisent en arrière-plan peu après le lancement, un par un : la première arrivée
  // sur un onglet ne paie plus sa construction complète pendant le glissement.
  useEffect(() => {
    // jamais pendant l'intro : construire une page bloque le fil JavaScript, et c'est ce qui faisait saccader le texte HOLMOS
    const ts: ReturnType<typeof setTimeout>[] = [];
    const off = afterIntro(() => pages.forEach((name, k) => ts.push(setTimeout(() => setSeen((s) => (s[name] ? s : { ...s, [name]: true })), (perf.low ? 3000 + 1800 * k : 900 + 900 * k)))));
    return () => { off(); ts.forEach(clearTimeout); };
  }, []);

  const go = (i: number) => {
    fromGesture.current = true;
    hTick();
    navigation.navigate(pages[i]);
  };
  const n = pages.length;
  const pan = useMemo(() => Gesture.Pan().activeOffsetX([-14, 14]).failOffsetY([-12, 12])
    .onBegin(() => { start.value = x.value; })
    .onUpdate((e) => {
      let v = start.value + e.translationX;
      const min = -(n - 1) * W;
      if (v > 0) v = v * 0.28; else if (v < min) v = min + (v - min) * 0.28; // bord : résistance élastique
      x.value = v;
    })
    .onEnd((e) => {
      const from = Math.round(-start.value / W);
      let to = from;
      const moved = -(x.value - start.value);
      if (moved > W * 0.22 || e.velocityX < -520) to = from + 1;
      else if (moved < -W * 0.22 || e.velocityX > 520) to = from - 1;
      to = Math.max(0, Math.min(n - 1, to));
      x.value = withSpring(-to * W, { ...SPRING, velocity: e.velocityX });
      if (to !== from) runOnJS(go)(to);
    }), [W, n]);

  const row = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const overlay = pageIdx < 0 ? descriptors[focused.key] : null, inside = inset.includes(focused.name);
  const over = overlay && (
    <Animated.View key={focused.key} entering={FadeIn.duration(180)} exiting={FadeOut.duration(140)} style={[StyleSheet.absoluteFill, { backgroundColor: '#09080C' }]}>
      {overlay.render()}
    </Animated.View>);

  return (
    <NavigationContent>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <GestureDetector gesture={pan}>
          <Animated.View style={[{ flex: 1, flexDirection: 'row', width: W * n }, row]}>
            {pages.map((name, i) => {
              const route = state.routes.find((r) => r.name === name)!;
              const d = descriptors[route.key];
              const mount = seen[name] || d.options.lazy === false;
              // pages lointaines gelées (ne se redessinent pas) ; voisines actives pour le glissement
              return (
                <View key={route.key} style={{ width: W, flex: 1 }}>
                  {mount && <Warm>{(warm) => <NearProvider value={!perf.low || Math.abs(i - cur) <= 1}><Freeze freeze={warm && Math.abs(i - cur) > 1}>{d.render()}</Freeze></NearProvider>}</Warm>}
                </View>);
            })}
          </Animated.View>
        </GestureDetector>
        {inside && over}
      </View>
      {tabBar({ state, navigation, descriptors })}
      {/* plein écran, par-dessus la barre d'onglets */}
      {!inside && over}
    </NavigationContent>);
}

export const createPagerTabs = createNavigatorFactory(PagerTabsNavigator) as any;

/** Une page construite en arrière-plan doit d'abord exister une fois (non gelée) avant de pouvoir être gelée. */
function Warm({ children }: { children: (warm: boolean) => React.ReactNode }) {
  const [warm, setWarm] = useState(false);
  useEffect(() => { const t = setTimeout(() => setWarm(true), 1200); return () => clearTimeout(t); }, []);
  return <>{children(warm)}</>;
}
