import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeMutable, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { useStore } from './store';

/**
 * Réglages de fluidité, lus partout sans re-rendu.
 * `light` = animations allégées : les cartes apparaissent par un simple fondu, pas de fluide d'Olos ni de plantes qui bougent.
 */
export const perf = { light: false, /** résultat de la sonde, lu une fois au lancement (hors du store : l'écrire dans les réglages redessinait toutes les pages) */ auto: undefined as boolean | undefined, /** mode économe : mêmes animations, mais plus légères (voir PerfProbe) */ low: false };

/**
 * Diagnostic de fluidité (Profil > Fluidité, avec la mesure affichée) : coupe une couche à la fois pour voir laquelle coûte.
 * `olos` est lu en direct par l'horloge d'Olos ; `decor` et `fx` s'appliquent à la page suivante.
 */
export const diagOlos = makeMutable(0);
export const diag = { decor: false, fx: false, images: false, toiles: false, jars: false };
const watching = new Set<() => void>();
export function setDiag(v: Partial<typeof diag>) { Object.assign(diag, v); watching.forEach((f) => f()); }
/** Redessine le composant quand une couche est coupée ou remise. */
export function useDiag() {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set((x) => x + 1); watching.add(f); return () => { watching.delete(f); }; }, []);
  return diag;
}

/** Synchronise les réglages (appelé une fois, dans les services). */
export function usePerfSettings() {
  const { settings } = useStore();
  perf.light = !!settings.lightFx;
  const { diagOlos: still, diagDecor, diagFx, diagImages, diagToiles } = settings;
  useEffect(() => { diagOlos.value = still ? 1 : 0; setDiag({ decor: !!diagDecor, fx: !!diagFx, images: !!diagImages, toiles: !!diagToiles }); }, [still, diagDecor, diagFx, diagImages, diagToiles]);
  const mode = settings.perfMode ?? 'auto';
  // Auto : mesuré sur ce téléphone (PerfProbe), ou à défaut estimé d'après la version d'Android (10 et avant = téléphone ancien).
  const guess = Platform.OS === 'android' && typeof Platform.Version === 'number' && Platform.Version <= 29;
  perf.low = mode === 'on' || (mode === 'auto' && (perf.auto ?? guess));
}

/**
 * Sonde de fluidité : sur le fil JavaScript, compte pendant 75 s d'usage (à partir de la 15e seconde, après le montage
 * des onglets) la part d'images affichées en plus de 34 ms. Trop d'à-coups : le mode économe s'active seul et reste
 * (réglable dans Profil > Affichage). Un téléphone fluide est marqué une fois pour toutes, la sonde s'arrête.
 */
const AUTO_KEY = 'holmos.perfAutoLow';
AsyncStorage.getItem(AUTO_KEY).then((v) => { if (v != null) { perf.auto = v === '1'; perf.low = perf.low || perf.auto; } }).catch(() => {});
export function PerfProbe() {
  const { ready, settings } = useStore();
  const mode = settings.perfMode ?? 'auto';
  useEffect(() => {
    if (!ready || mode !== 'auto') return;
    let stop = false; let cleanup = () => {};
    AsyncStorage.getItem(AUTO_KEY).then((v) => { if (!stop && v == null) cleanup = probe(); }).catch(() => {});
    return () => { stop = true; cleanup(); };
  }, [ready, mode]);
  return null;
}
function probe() {
  {
    let id = 0, last = 0, n = 0, slow = 0, active = 0;
    const start = Date.now() + 15000;
    const tick = (t: number) => {
      id = requestAnimationFrame(tick);
      const dt = last ? t - last : 0; last = t;
      if (Date.now() < start || AppState.currentState !== 'active' || dt <= 0 || dt > 400) return;
      n += 1; active += dt; if (dt > 34) slow += 1;
      if (active >= 75000 || n >= 2500) {
        cancelAnimationFrame(id);
        const low = n >= 300 && slow / n > 0.1;
        perf.auto = low; if (low) perf.low = true;
        AsyncStorage.setItem(AUTO_KEY, low ? '1' : '0').catch(() => {});
      }
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }
}

/**
 * Mesure de fluidité affichée en haut de l'écran (Profil > Fluidité) :
 * images par seconde du fil d'interface (UI) et du fil JavaScript (JS), et nombre d'à-coups
 * (images de plus de 34 ms, soit au moins une image sautée) sur les 5 dernières secondes.
 */
export function PerfHud() {
  const { settings } = useStore();
  if (!settings.perfHud) return null;
  return <Hud />;
}
function Hud() {
  const bottom = useSafeAreaInsets().bottom;
  const uiFrames = useSharedValue(0), uiJank = useSharedValue(0), last = useSharedValue(0);
  useFrameCallback((f) => {
    'worklet';
    uiFrames.value += 1;
    if (last.value && f.timestamp - last.value > 34) uiJank.value += 1;
    last.value = f.timestamp;
  });
  const js = useRef({ n: 0, jank: 0, t: 0 });
  const [txt, setTxt] = useState('…');
  const hist = useRef<number[]>([]);
  // les valeurs les plus basses des 15 dernières secondes : un défilement saccadé reste lisible une fois le doigt levé
  const low = useRef<{ ui: number; js: number }[]>([]);
  useEffect(() => {
    let id = 0;
    const tick = (t: number) => {
      if (js.current.t && t - js.current.t > 34) js.current.jank += 1;
      js.current.t = t; js.current.n += 1;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    let prev = Date.now();
    const iv = setInterval(() => {
      const now = Date.now(), dt = (now - prev) / 1000; prev = now;
      const ui = Math.round(uiFrames.value / dt), jsf = Math.round(js.current.n / dt);
      hist.current.push(uiJank.value + js.current.jank); if (hist.current.length > 10) hist.current.shift();
      const jank = hist.current.reduce((a, b) => a + b, 0);
      uiFrames.value = 0; uiJank.value = 0; js.current.n = 0; js.current.jank = 0;
      low.current.push({ ui, js: jsf }); if (low.current.length > 30) low.current.shift();
      const minUi = Math.min(...low.current.map((x) => x.ui)), minJs = Math.min(...low.current.map((x) => x.js));
      setTxt(`UI ${ui} · JS ${jsf} · à-coups ${jank} · mini ${minUi}/${minJs}`);
    }, 500);
    return () => { cancelAnimationFrame(id); clearInterval(iv); };
  }, []);
  return (
    <View pointerEvents="none" style={[st.wrap, { bottom: bottom + 2 }]}>
      <Text style={st.txt}>{txt}</Text>
    </View>);
}
const st = StyleSheet.create({
  wrap: { position: 'absolute', alignSelf: 'center', zIndex: 999, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.75)' },
  txt: { color: '#B8F5C8', fontFamily: 'Geist_500Medium', fontSize: 11 },
});
