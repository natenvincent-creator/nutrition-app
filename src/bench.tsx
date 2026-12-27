import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { diag, diagOlos, setDiag } from './perf';
import { noteActivity } from './vie/activite';

/**
 * Test de défilement automatique (Outils développeur) : fait défiler le Journal tout seul, une couche coupée à la fois,
 * et affiche les images par seconde de chaque essai. Un seul appui, une seule capture à envoyer.
 */
export const benchScroll: { to?: (y: number) => void } = {};
let launch: (() => void) | null = null;
export const startBench = () => launch?.();

const NONE = { decor: false, images: false, toiles: false, jars: false };
const RUNS: [string, Partial<typeof NONE> & { olos?: boolean }][] = [
  ['Tout affiché', {}],
  ['Sans images de fond', { images: true }],
  ['Sans halo plein écran', { toiles: true }],
  ['Sans feuillages', { decor: true }],
  ['Sans les bocaux', { jars: true }],
  ['Olos immobile', { olos: true }],
  ['Sans rien de tout ça', { decor: true, images: true, toiles: true, jars: true, olos: true }],
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Bench() {
  const [on, setOn] = useState(false);
  useEffect(() => { launch = () => setOn(true); return () => { launch = null; }; }, []);
  return on ? <Run done={() => setOn(false)} /> : null;
}

function Run({ done }: { done: () => void }) {
  const top = useSafeAreaInsets().top;
  const [label, setLabel] = useState('Préparation…');
  const frames = useSharedValue(0), jank = useSharedValue(0);
  useFrameCallback((f) => { 'worklet'; frames.value += 1; if ((f.timeSincePreviousFrame ?? 0) > 34) jank.value += 1; });
  useEffect(() => {
    let stop = false;
    const before = { decor: diag.decor, images: diag.images, toiles: diag.toiles, jars: diag.jars }, olos = diagOlos.value;
    const restore = () => { setDiag(before); diagOlos.value = olos; };
    (async () => {
      await wait(4000); // la page arrive et finit de se construire
      const out: string[] = [];
      for (let i = 0; i < RUNS.length && !stop; i++) {
        const [name, v] = RUNS[i];
        setLabel(`Test ${i + 1}/${RUNS.length} : ${name}. Ne touche à rien.`);
        setDiag({ ...NONE, ...v }); diagOlos.value = v.olos ? 1 : 0;
        noteActivity(true);
        await wait(1500);
        if (!benchScroll.to) break;
        frames.value = 0; jank.value = 0;
        const t0 = Date.now();
        for (let k = 0; k < 14 && !stop; k++) { benchScroll.to(k % 2 ? 0 : 700); noteActivity(true); await wait(300); }
        out.push(`${name} : ${Math.round((frames.value * 1000) / (Date.now() - t0))} images/s, ${jank.value} à-coups`);
      }
      if (stop) return;
      restore(); benchScroll.to?.(0); done();
      Alert.alert('Test de défilement', out.length ? out.join('\n') : 'Ouvre le Journal (pas la Cuisine), puis relance le test.');
    })();
    return () => { stop = true; restore(); };
  }, []);
  return <View pointerEvents="none" style={[st.wrap, { top: top + 4 }]}><Text style={st.txt}>{label}</Text></View>;
}
const st = StyleSheet.create({
  wrap: { position: 'absolute', alignSelf: 'center', zIndex: 999, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.85)' },
  txt: { color: '#B8F5C8', fontFamily: 'Geist_500Medium', fontSize: 12 },
});
