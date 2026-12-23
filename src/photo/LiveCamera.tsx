import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { CameraView } from 'expo-camera';
import { Button } from '../kit';
import { T } from '../ui';

const CODES = { barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] as any };
/** Temps laissé à l'ancienne vue pour disparaître, et délai au-delà duquel la caméra est jugée muette. */
const SETTLE = 320, SILENT = 3500, RETRIES = 2;

/**
 * Caméra qui se relance proprement à chaque arrivée sur la page.
 * Sur Android, une vue caméra détruite coupe TOUTES les caméras de l'appli : si la nouvelle est déjà lancée, son image reste noire.
 * Ici l'ancienne vue disparaît d'abord, la nouvelle n'arrive qu'ensuite, et une caméra muette est relancée toute seule.
 */
export const LiveCamera = forwardRef<any, { onReady?: (ok: boolean) => void; onCode?: (code: string) => void; torch?: boolean }>(function LiveCamera({ onReady, onCode, torch }, ref) {
  const [run, setRun] = useState(0); // 0 = éteinte ; sinon numéro du démarrage
  const [failed, setFailed] = useState(false);
  const seq = useRef(0), tries = useRef(0), ready = useRef(false), alive = useRef(false);
  const start = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), watch = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const told = useRef(onReady); told.current = onReady;

  const launch = useCallback((delay = SETTLE) => {
    clearTimeout(start.current); clearTimeout(watch.current);
    ready.current = false; told.current?.(false); setRun(0);
    start.current = setTimeout(() => {
      if (!alive.current) return;
      seq.current += 1; setRun(seq.current);
      watch.current = setTimeout(again, SILENT);
    }, delay);
  }, []);
  const again = useCallback(() => {
    if (!alive.current || ready.current) return;
    if (tries.current >= RETRIES) { clearTimeout(watch.current); setRun(0); setFailed(true); return; }
    tries.current += 1; launch(SETTLE * 2);
  }, [launch]);

  useFocusEffect(useCallback(() => {
    alive.current = true; tries.current = 0; setFailed(false); launch();
    return () => { alive.current = false; clearTimeout(start.current); clearTimeout(watch.current); ready.current = false; told.current?.(false); setRun(0); };
  }, [launch]));
  useEffect(() => () => { clearTimeout(start.current); clearTimeout(watch.current); }, []);

  if (failed) return (
    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 }]}>
      <T bold>La caméra ne répond pas</T>
      <T mute>Une autre application l'utilise peut-être encore.</T>
      <Button title="Relancer la caméra" variant="secondary" style={{ paddingHorizontal: 24 }} onPress={() => { tries.current = 0; setFailed(false); launch(); }} />
    </View>);
  if (!run) return null;
  return (
    <CameraView key={run} ref={ref} style={StyleSheet.absoluteFill} facing="back" enableTorch={torch}
      onCameraReady={() => { if (ready.current) return; ready.current = true; clearTimeout(watch.current); told.current?.(true); }}
      onMountError={again}
      barcodeScannerSettings={CODES} onBarcodeScanned={onCode ? (r) => onCode(r.data) : undefined} />);
});
